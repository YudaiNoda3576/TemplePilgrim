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
  { value: "central", label: "中央地区" },
  { value: "east", label: "東地区" },
  { value: "west", label: "西地区" },
  { value: "north", label: "北地区" },
  { value: "south", label: "南地区" },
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
        title: "成功",
        description: `檀家を${isEdit ? "更新" : "登録"}しました`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/parishioners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || `檀家の${isEdit ? "更新" : "登録"}に失敗しました`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertParishioner) => {
    createParishionerMutation.mutate(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 lg:space-y-6">
      <div>
        <Label htmlFor="name">氏名</Label>
        <Input
          id="name"
          {...form.register("name")}
          placeholder="氏名を入力してください"
          className="mt-1"
        />
        {form.formState.errors.name && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="address">住所</Label>
        <Input
          id="address"
          {...form.register("address")}
          placeholder="住所を入力してください"
          className="mt-1"
        />
        {form.formState.errors.address && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.address.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="phoneNumber">電話番号</Label>
          <Input
            id="phoneNumber"
            {...form.register("phoneNumber")}
            placeholder="電話番号を入力してください"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="region">地域</Label>
          <Select
            value={form.watch("region") || ""}
            onValueChange={(value) => form.setValue("region", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="地域を選択してください" />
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
        <Label htmlFor="notes">備考（任意）</Label>
        <Textarea
          id="notes"
          {...form.register("notes")}
          placeholder="檀家に関する追加情報をご記入ください..."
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
          className="bg-temple-green hover:bg-green-700 order-1 lg:order-2"
          disabled={createParishionerMutation.isPending}
        >
          {createParishionerMutation.isPending 
            ? (isEdit ? "更新中..." : "登録中...")
            : (isEdit ? "檀家を更新" : "檀家を登録")
          }
        </Button>
      </div>
    </form>
  );
}
