import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertEventSchema, type InsertEvent, type EventWithRelations, type Parishioner } from "@shared/schema";
import { CalendarIcon, Clock, MapPin, Users, Building2, Heart, Wrench, Sparkles } from "lucide-react";

interface EventFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  initialData?: Partial<InsertEvent>;
  isEdit?: boolean;
  eventId?: number;
}

const eventTypes = [
  { value: "ceremony", label: "法要・儀式", icon: Building2, color: "text-purple-600" },
  { value: "meeting", label: "会議・打合せ", icon: Users, color: "text-blue-600" },
  { value: "memorial", label: "供養・法事", icon: Heart, color: "text-red-600" },
  { value: "maintenance", label: "施設管理", icon: Wrench, color: "text-green-600" },
  { value: "other", label: "その他", icon: Sparkles, color: "text-gray-600" }
];

const eventColors = [
  { value: "#3b82f6", label: "青" },
  { value: "#ef4444", label: "赤" },
  { value: "#10b981", label: "緑" },
  { value: "#f59e0b", label: "オレンジ" },
  { value: "#8b5cf6", label: "紫" },
  { value: "#06b6d4", label: "シアン" },
  { value: "#84cc16", label: "ライム" },
  { value: "#f97316", label: "オレンジ" },
];

function EventForm({ 
  onSuccess, 
  onCancel, 
  initialData, 
  isEdit = false, 
  eventId 
}: EventFormProps) {
  const [isAllDay, setIsAllDay] = useState(initialData?.isAllDay || false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 檀家リストを取得
  const { data: parishioners = [] } = useQuery<Parishioner[]>({
    queryKey: ["/api/parishioners"],
  });

  const form = useForm<InsertEvent>({
    resolver: zodResolver(insertEventSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      startTime: initialData?.startTime || new Date(),
      endTime: initialData?.endTime || new Date(Date.now() + 60 * 60 * 1000), // 1時間後
      location: initialData?.location || "",
      eventType: initialData?.eventType || "other",
      parishionerId: initialData?.parishionerId || null,
      isAllDay: initialData?.isAllDay || false,
      recurrence: initialData?.recurrence || null,
      color: initialData?.color || "#3b82f6",
      createdBy: 1, // これは実際の認証ユーザーIDに置き換える必要があります
    },
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: InsertEvent) => {
      const url = isEdit ? `/api/events/${eventId}` : "/api/events";
      const method = isEdit ? "PUT" : "POST";
      return await apiRequest(method, url, data);
    },
    onSuccess: () => {
      toast({
        title: isEdit ? "更新完了" : "作成完了",
        description: isEdit ? "予定を更新しました" : "新しい予定を作成しました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "予定の保存に失敗しました",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const isAllDayValue = form.watch("isAllDay");
    setIsAllDay(isAllDayValue || false);
  }, [form.watch("isAllDay")]);

  const onSubmit = (data: InsertEvent) => {
    // 終日の場合は時間を調整
    if (isAllDay) {
      const startDate = new Date(data.startTime);
      const endDate = new Date(data.endTime);
      
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      
      data.startTime = startDate;
      data.endTime = endDate;
    }
    
    createEventMutation.mutate(data);
  };

  const formatDateTimeLocal = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const formatDateLocal = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      {/* タイトル */}
      <div>
        <Label htmlFor="title">タイトル *</Label>
        <Input
          id="title"
          {...form.register("title")}
          placeholder="予定のタイトルを入力"
          className="mt-1"
        />
        {form.formState.errors.title && (
          <p className="text-sm text-red-600 mt-1">{form.formState.errors.title.message}</p>
        )}
      </div>

      {/* 説明 */}
      <div>
        <Label htmlFor="description">説明</Label>
        <Textarea
          id="description"
          {...form.register("description")}
          placeholder="予定の詳細を入力"
          rows={3}
          className="mt-1"
        />
      </div>

      {/* イベントタイプ */}
      <div>
        <Label>種類 *</Label>
        <Select 
          value={form.watch("eventType")} 
          onValueChange={(value) => form.setValue("eventType", value)}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="イベントの種類を選択" />
          </SelectTrigger>
          <SelectContent>
            {eventTypes.map((type) => {
              const Icon = type.icon;
              return (
                <SelectItem key={type.value} value={type.value}>
                  <div className="flex items-center">
                    <Icon className={`w-4 h-4 mr-2 ${type.color}`} />
                    {type.label}
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {/* 終日チェックボックス */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="isAllDay"
          checked={isAllDay}
          onCheckedChange={(checked) => {
            setIsAllDay(checked as boolean);
            form.setValue("isAllDay", checked as boolean);
          }}
        />
        <Label htmlFor="isAllDay" className="text-sm font-medium">
          終日
        </Label>
      </div>

      {/* 日時 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="startTime">開始{isAllDay ? "日" : "日時"} *</Label>
          <Input
            id="startTime"
            type={isAllDay ? "date" : "datetime-local"}
            {...form.register("startTime", {
              setValueAs: (value) => new Date(value),
            })}
            defaultValue={
              isAllDay 
                ? formatDateLocal(new Date(initialData?.startTime || new Date()))
                : formatDateTimeLocal(new Date(initialData?.startTime || new Date()))
            }
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="endTime">終了{isAllDay ? "日" : "日時"} *</Label>
          <Input
            id="endTime"
            type={isAllDay ? "date" : "datetime-local"}
            {...form.register("endTime", {
              setValueAs: (value) => new Date(value),
            })}
            defaultValue={
              isAllDay 
                ? formatDateLocal(new Date(initialData?.endTime || new Date()))
                : formatDateTimeLocal(new Date(initialData?.endTime || new Date(Date.now() + 60 * 60 * 1000)))
            }
            className="mt-1"
          />
        </div>
      </div>

      {/* 場所 */}
      <div>
        <Label htmlFor="location">場所</Label>
        <Input
          id="location"
          {...form.register("location")}
          placeholder="開催場所を入力"
          className="mt-1"
        />
      </div>

      {/* 檀家選択 */}
      <div>
        <Label>関連檀家</Label>
        <Select 
          value={form.watch("parishionerId")?.toString() || ""} 
          onValueChange={(value) => form.setValue("parishionerId", value ? parseInt(value) : null)}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="関連する檀家を選択（任意）" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">関連なし</SelectItem>
            {parishioners.map((parishioner) => (
              <SelectItem key={parishioner.id} value={parishioner.id.toString()}>
                {parishioner.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* カラー選択 */}
      <div>
        <Label>カラー</Label>
        <div className="flex flex-wrap gap-2 mt-1">
          {eventColors.map((color) => (
            <button
              key={color.value}
              type="button"
              onClick={() => form.setValue("color", color.value)}
              className={`w-8 h-8 rounded-full border-2 ${
                form.watch("color") === color.value ? "border-gray-400" : "border-gray-200"
              }`}
              style={{ backgroundColor: color.value }}
              title={color.label}
            />
          ))}
        </div>
      </div>

      {/* 繰り返し */}
      <div>
        <Label>繰り返し</Label>
        <Select 
          value={form.watch("recurrence") || ""} 
          onValueChange={(value) => form.setValue("recurrence", value || null)}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="繰り返しパターンを選択" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">繰り返しなし</SelectItem>
            <SelectItem value="daily">毎日</SelectItem>
            <SelectItem value="weekly">毎週</SelectItem>
            <SelectItem value="monthly">毎月</SelectItem>
            <SelectItem value="yearly">毎年</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ボタン */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <Button type="button" variant="outline" onClick={onCancel}>
          キャンセル
        </Button>
        <Button
          type="submit"
          className="bg-temple-blue hover:bg-blue-700"
          disabled={createEventMutation.isPending}
        >
          {createEventMutation.isPending 
            ? (isEdit ? "更新中..." : "作成中...") 
            : (isEdit ? "更新" : "作成")
          }
        </Button>
      </div>
    </form>
  );
}