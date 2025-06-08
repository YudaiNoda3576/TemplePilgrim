import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { insertVisitSchema, type InsertVisit, type Parishioner, type User, type VisitWithRelations } from "@shared/schema";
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
  editingVisit?: VisitWithRelations;
}

const visitTypes = [
  { value: "memorial_service", label: "追善法要" },
  { value: "prayer_request", label: "祈祷依頼" },
  { value: "monthly_offering", label: "月参り" },
  { value: "consultation", label: "相談" },
  { value: "ceremony", label: "法要・儀式" },
  { value: "annual_memorial", label: "年忌法要" },
];

export default function VisitForm({ onSuccess, onCancel, initialData, editingVisit }: VisitFormProps) {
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
      parishionerId: editingVisit?.parishionerId || initialData?.parishionerId || 0,
      staffId: editingVisit?.staffId || initialData?.staffId || 0,
      visitedAt: editingVisit?.visitedAt || initialData?.visitedAt || new Date(),
      visitType: editingVisit?.visitType || initialData?.visitType || "",
      remarks: editingVisit?.remarks || initialData?.remarks || "",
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

  const updateVisitMutation = useMutation({
    mutationFn: async (data: InsertVisit) => {
      const res = await apiRequest("PUT", `/api/visits/${editingVisit?.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "成功",
        description: "お参り記録が正常に更新されました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "お参り記録の更新に失敗しました",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertVisit) => {
    if (editingVisit) {
      updateVisitMutation.mutate(data);
    } else {
      createVisitMutation.mutate(data);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 lg:space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="parishionerId">檀家</Label>
          <Select
            value={form.watch("parishionerId")?.toString()}
            onValueChange={(value) => form.setValue("parishionerId", parseInt(value))}
          >
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="檀家を選択してください" />
            </SelectTrigger>
            <SelectContent>
              {parishioners?.map((parishioner) => (
                <SelectItem key={parishioner.id} value={parishioner.id.toString()}>
                  {parishioner.familyName} {parishioner.firstName}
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
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="寺務員を選択してください" />
            </SelectTrigger>
            <SelectContent>
              {staff?.map((member) => (
                <SelectItem key={member.id} value={member.id.toString()}>
                  {member.lastName} {member.firstName}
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
            <SelectTrigger className="mt-1">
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

      <div className="flex flex-col lg:flex-row justify-end space-y-3 lg:space-y-0 lg:space-x-3 pt-4 border-t border-gray-200">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} className="order-2 lg:order-1">
            キャンセル
          </Button>
        )}
        <Button
          type="submit"
          className="bg-temple-blue hover:bg-blue-700 order-1 lg:order-2"
          disabled={createVisitMutation.isPending || updateVisitMutation.isPending}
        >
          {(createVisitMutation.isPending || updateVisitMutation.isPending) 
            ? "保存中..." 
            : editingVisit ? "お参り記録を更新" : "お参り記録を保存"
          }
        </Button>
      </div>
    </form>
  );
}
