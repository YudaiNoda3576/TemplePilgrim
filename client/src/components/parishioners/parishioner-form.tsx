import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { insertParishionerSchema, type InsertParishioner } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ParishionerFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  initialData?: Partial<InsertParishioner>;
  isEdit?: boolean;
  parishionerId?: number;
}

const regions = [
  { value: "central", label: "Central District" },
  { value: "east", label: "East District" },
  { value: "west", label: "West District" },
  { value: "north", label: "North District" },
  { value: "south", label: "South District" },
];

export default function ParishionerForm({ 
  onSuccess, 
  onCancel, 
  initialData, 
  isEdit = false, 
  parishionerId 
}: ParishionerFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertParishioner>({
    resolver: zodResolver(insertParishionerSchema),
    defaultValues: {
      name: initialData?.name || "",
      address: initialData?.address || "",
      phoneNumber: initialData?.phoneNumber || "",
      region: initialData?.region || "",
      notes: initialData?.notes || "",
    },
  });

  const createParishionerMutation = useMutation({
    mutationFn: async (data: InsertParishioner) => {
      const url = isEdit ? `/api/parishioners/${parishionerId}` : "/api/parishioners";
      const method = isEdit ? "PUT" : "POST";
      const res = await apiRequest(method, url, data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `Parishioner ${isEdit ? "updated" : "created"} successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/parishioners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || `Failed to ${isEdit ? "update" : "create"} parishioner`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertParishioner) => {
    createParishionerMutation.mutate(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <Label htmlFor="name">Full Name</Label>
        <Input
          id="name"
          {...form.register("name")}
          placeholder="Enter full name"
          className="mt-1"
        />
        {form.formState.errors.name && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          {...form.register("address")}
          placeholder="Enter address"
          className="mt-1"
        />
        {form.formState.errors.address && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.address.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="phoneNumber">Phone Number</Label>
          <Input
            id="phoneNumber"
            {...form.register("phoneNumber")}
            placeholder="Enter phone number"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="region">Region</Label>
          <Select
            value={form.watch("region") || ""}
            onValueChange={(value) => form.setValue("region", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select Region" />
            </SelectTrigger>
            <SelectContent>
              {regions.map((region) => (
                <SelectItem key={region.value} value={region.value}>
                  {region.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Notes (Optional)</Label>
        <Textarea
          id="notes"
          {...form.register("notes")}
          placeholder="Additional notes about the parishioner..."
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
          className="bg-temple-green hover:bg-green-700"
          disabled={createParishionerMutation.isPending}
        >
          {createParishionerMutation.isPending 
            ? (isEdit ? "Updating..." : "Creating...")
            : (isEdit ? "Update Parishioner" : "Create Parishioner")
          }
        </Button>
      </div>
    </form>
  );
}
