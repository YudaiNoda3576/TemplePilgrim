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
      relationship: initialData?.relationship || "",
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
        title: "成功",
        description: `過去帳記録を${isEdit ? "更新" : "登録"}しました`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/memorial-records"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || `過去帳記録の${isEdit ? "更新" : "登録"}に失敗しました`,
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
        <Label htmlFor="parishionerId">施主</Label>
        <Select
          value={form.watch("parishionerId")?.toString()}
          onValueChange={(value) => form.setValue("parishionerId", parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue placeholder="施主を選択してください" />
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="posthumousName">戒名</Label>
          <Input
            id="posthumousName"
            {...form.register("posthumousName")}
            placeholder="戒名を入力してください"
            className="mt-1"
          />
          {form.formState.errors.posthumousName && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.posthumousName.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="secularName">俗名</Label>
          <Input
            id="secularName"
            {...form.register("secularName")}
            placeholder="俗名を入力してください"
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
        <Label htmlFor="deathDate">命日</Label>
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
        <Label htmlFor="relationship">続柄</Label>
        <Select
          value={form.watch("relationship") || ""}
          onValueChange={(value) => form.setValue("relationship", value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="続柄を選択してください" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="父">父</SelectItem>
            <SelectItem value="母">母</SelectItem>
            <SelectItem value="夫">夫</SelectItem>
            <SelectItem value="妻">妻</SelectItem>
            <SelectItem value="息子">息子</SelectItem>
            <SelectItem value="娘">娘</SelectItem>
            <SelectItem value="長男">長男</SelectItem>
            <SelectItem value="次男">次男</SelectItem>
            <SelectItem value="三男">三男</SelectItem>
            <SelectItem value="長女">長女</SelectItem>
            <SelectItem value="次女">次女</SelectItem>
            <SelectItem value="三女">三女</SelectItem>
            <SelectItem value="祖父">祖父</SelectItem>
            <SelectItem value="祖母">祖母</SelectItem>
            <SelectItem value="兄">兄</SelectItem>
            <SelectItem value="弟">弟</SelectItem>
            <SelectItem value="姉">姉</SelectItem>
            <SelectItem value="妹">妹</SelectItem>
            <SelectItem value="その他">その他</SelectItem>
          </SelectContent>
        </Select>
        {form.formState.errors.relationship && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.relationship.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="remarks">備考（任意）</Label>
        <Textarea
          id="remarks"
          {...form.register("remarks")}
          placeholder="過去帳記録に関する追加情報をご記入ください..."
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
          className="bg-temple-purple hover:bg-purple-700"
          disabled={createMemorialMutation.isPending}
        >
          {createMemorialMutation.isPending 
            ? (isEdit ? "更新中..." : "登録中...")
            : (isEdit ? "過去帳を更新" : "過去帳に登録")
          }
        </Button>
      </div>
    </form>
  );
}
