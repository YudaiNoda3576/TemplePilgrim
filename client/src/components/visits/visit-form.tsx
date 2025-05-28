import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { insertVisitSchema, type InsertVisit, type Parishioner, type User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VisitFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  initialData?: Partial<InsertVisit>;
}

const visitTypes = [
  { value: "memorial_service", label: "Memorial Service" },
  { value: "prayer_request", label: "Prayer Request" },
  { value: "monthly_offering", label: "Monthly Offering" },
  { value: "consultation", label: "Consultation" },
  { value: "ceremony", label: "Ceremony" },
  { value: "annual_memorial", label: "Annual Memorial" },
];

export default function VisitForm({ onSuccess, onCancel, initialData }: VisitFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: parishioners } = useQuery<Parishioner[]>({
    queryKey: ["/api/parishioners"],
  });

  const { data: staff } = useQuery<User[]>({
    queryKey: ["/api/staff"],
  });

  const form = useForm<InsertVisit>({
    resolver: zodResolver(insertVisitSchema),
    defaultValues: {
      parishionerId: initialData?.parishionerId || 0,
      staffId: initialData?.staffId || 0,
      visitedAt: initialData?.visitedAt || new Date(),
      visitType: initialData?.visitType || "",
      remarks: initialData?.remarks || "",
    },
  });

  const createVisitMutation = useMutation({
    mutationFn: async (data: InsertVisit) => {
      const res = await apiRequest("POST", "/api/visits", data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "成功",
        description: "お参り記録が正常に作成されました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "お参り記録の作成に失敗しました",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertVisit) => {
    createVisitMutation.mutate(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="parishionerId">檀家</Label>
          <Select
            value={form.watch("parishionerId")?.toString()}
            onValueChange={(value) => form.setValue("parishionerId", parseInt(value))}
          >
            <SelectTrigger>
              <SelectValue placeholder="檀家を選択してください" />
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

        <div>
          <Label htmlFor="staffId">対応寺務員</Label>
          <Select
            value={form.watch("staffId")?.toString()}
            onValueChange={(value) => form.setValue("staffId", parseInt(value))}
          >
            <SelectTrigger>
              <SelectValue placeholder="寺務員を選択してください" />
            </SelectTrigger>
            <SelectContent>
              {staff?.map((member) => (
                <SelectItem key={member.id} value={member.id.toString()}>
                  {member.name} ({member.role})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {form.formState.errors.staffId && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.staffId.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="visitedAt">お参り日時</Label>
          <Input
            id="visitedAt"
            type="datetime-local"
            {...form.register("visitedAt", {
              valueAsDate: true,
            })}
            className="mt-1"
          />
          {form.formState.errors.visitedAt && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.visitedAt.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="visitType">お参りの種類</Label>
          <Select
            value={form.watch("visitType")}
            onValueChange={(value) => form.setValue("visitType", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="種類を選択してください" />
            </SelectTrigger>
            <SelectContent>
              {visitTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {form.formState.errors.visitType && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.visitType.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="remarks">備考（任意）</Label>
        <Textarea
          id="remarks"
          {...form.register("remarks")}
          placeholder="お参りに関する追加情報をご記入ください..."
          className="mt-1"
          rows={4}
        />
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            キャンセル
          </Button>
        )}
        <Button
          type="submit"
          className="bg-temple-blue hover:bg-blue-700"
          disabled={createVisitMutation.isPending}
        >
          {createVisitMutation.isPending ? "保存中..." : "お参り記録を保存"}
        </Button>
      </div>
    </form>
  );
}
