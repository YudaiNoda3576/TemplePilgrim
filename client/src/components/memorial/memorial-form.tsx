import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { insertMemorialRecordSchema, type InsertMemorialRecord, type Parishioner } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface MemorialFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  initialData?: Partial<InsertMemorialRecord>;
  isEdit?: boolean;
  memorialId?: number;
}

export default function MemorialForm({ 
  onSuccess, 
  onCancel, 
  initialData, 
  isEdit = false, 
  memorialId 
}: MemorialFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: parishioners } = useQuery<Parishioner[]>({
    queryKey: ["/api/parishioners"],
  });

  const form = useForm<InsertMemorialRecord>({
    resolver: zodResolver(insertMemorialRecordSchema),
    defaultValues: {
      parishionerId: initialData?.parishionerId || 0,
      posthumousName: initialData?.posthumousName || "",
      secularName: initialData?.secularName || "",
      deathDate: initialData?.deathDate || new Date(),
      remarks: initialData?.remarks || "",
    },
  });

  const createMemorialMutation = useMutation({
    mutationFn: async (data: InsertMemorialRecord) => {
      const url = isEdit ? `/api/memorial-records/${memorialId}` : "/api/memorial-records";
      const method = isEdit ? "PUT" : "POST";
      const res = await apiRequest(method, url, data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `Memorial record ${isEdit ? "updated" : "created"} successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/memorial-records"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || `Failed to ${isEdit ? "update" : "create"} memorial record`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertMemorialRecord) => {
    createMemorialMutation.mutate(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <Label htmlFor="parishionerId">Parishioner</Label>
        <Select
          value={form.watch("parishionerId")?.toString()}
          onValueChange={(value) => form.setValue("parishionerId", parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select Parishioner" />
          </SelectTrigger>
          <SelectContent>
            {parishioners?.map((parishioner) => (
              <SelectItem key={parishioner.id} value={parishioner.id.toString()}>
                {parishioner.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.parishionerId && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.parishionerId.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="posthumousName">Posthumous Name (戒名)</Label>
          <Input
            id="posthumousName"
            {...form.register("posthumousName")}
            placeholder="Enter posthumous name"
            className="mt-1"
          />
          {form.formState.errors.posthumousName && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.posthumousName.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="secularName">Secular Name (俗名)</Label>
          <Input
            id="secularName"
            {...form.register("secularName")}
            placeholder="Enter secular name"
            className="mt-1"
          />
          {form.formState.errors.secularName && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.secularName.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="deathDate">Death Date</Label>
        <Input
          id="deathDate"
          type="date"
          {...form.register("deathDate", {
            valueAsDate: true,
          })}
          className="mt-1"
        />
        {form.formState.errors.deathDate && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.deathDate.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="remarks">Remarks (Optional)</Label>
        <Textarea
          id="remarks"
          {...form.register("remarks")}
          placeholder="Additional notes about the memorial record..."
          className="mt-1"
          rows={4}
        />
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          className="bg-temple-purple hover:bg-purple-700"
          disabled={createMemorialMutation.isPending}
        >
          {createMemorialMutation.isPending 
            ? (isEdit ? "Updating..." : "Creating...")
            : (isEdit ? "Update Memorial Record" : "Create Memorial Record")
          }
        </Button>
      </div>
    </form>
  );
}
