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
import { useAuth } from "@/hooks/use-auth";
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
  { value: "#8b5cf6", label: "紫" },
  { value: "#84cc16", label: "ライム" },
  { value: "#f97316", label: "オレンジ" },
];

export default function EventForm({ 
  onSuccess, 
  onCancel, 
  initialData, 
  isEdit = false, 
  eventId 
}: EventFormProps) {
  const [isAllDay, setIsAllDay] = useState(initialData?.isAllDay || false);
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // 檀家一覧を取得
  const { data: parishioners = [] } = useQuery<Parishioner[]>({
    queryKey: ['/api/parishioners'],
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
      parishionerId: initialData?.parishionerId || undefined,
      isAllDay: initialData?.isAllDay || false,
      recurrence: initialData?.recurrence || "none",
      color: initialData?.color || "#3b82f6",
      createdBy: user?.id || 1,
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: InsertEvent) => {
      const url = isEdit && eventId ? `/api/events/${eventId}` : '/api/events';
      const method = isEdit ? 'PUT' : 'POST';
      
      const token = localStorage.getItem('token');
      
      const response = await fetch(url, {
        method,
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', response.status, errorText);
        throw new Error(`Failed to save event: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      toast({
        title: "成功",
        description: `予定が正常に${isEdit ? '更新' : '作成'}されました。`,
      });
      onSuccess?.();
    },
    onError: (error) => {
      console.error('Mutation error:', error);
      toast({
        title: "エラー",
        description: `予定の${isEdit ? '更新' : '作成'}に失敗しました。${error.message}`,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const isAllDayValue = form.watch("isAllDay");
    setIsAllDay(isAllDayValue || false);
  }, [form.watch("isAllDay")]);

  const onSubmit = (data: InsertEvent) => {
    console.log('フォーム送信開始:', data);
    
    // 終日の場合は時間を調整
    if (isAllDay) {
      const startDate = new Date(data.startTime);
      const endDate = new Date(data.endTime);
      
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      
      data.startTime = startDate;
      data.endTime = endDate;
    }

    console.log('処理後のデータ:', data);
    mutation.mutate(data);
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
    <form onSubmit={form.handleSubmit(onSubmit, (errors) => {
      console.log('Form validation errors:', errors);
    })} className="space-y-4">
      <div>
        <Label htmlFor="title">タイトル *</Label>
        <Input
          id="title"
          {...form.register("title")}
          className="mt-1"
          placeholder="予定のタイトルを入力"
        />
        {form.formState.errors.title && (
          <p className="text-sm text-red-600 mt-1">{form.formState.errors.title.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="description">説明</Label>
        <Textarea
          id="description"
          {...form.register("description")}
          className="mt-1"
          placeholder="予定の詳細説明"
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="eventType">予定タイプ</Label>
          <Select
            value={form.watch("eventType")}
            onValueChange={(value) => form.setValue("eventType", value)}
          >
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="予定タイプを選択" />
            </SelectTrigger>
            <SelectContent>
              {eventTypes.map((type) => {
                const IconComponent = type.icon;
                return (
                  <SelectItem key={type.value} value={type.value}>
                    <div className="flex items-center">
                      <IconComponent className={`w-4 h-4 mr-2 ${type.color}`} />
                      {type.label}
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="color">色</Label>
          <Select
            value={form.watch("color") || "#3b82f6"}
            onValueChange={(value) => form.setValue("color", value)}
          >
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="色を選択" />
            </SelectTrigger>
            <SelectContent>
              {eventColors.map((color) => (
                <SelectItem key={color.value} value={color.value}>
                  <div className="flex items-center">
                    <div 
                      className="w-4 h-4 rounded mr-2" 
                      style={{ backgroundColor: color.value }}
                    />
                    {color.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="isAllDay"
          checked={form.watch("isAllDay")}
          onCheckedChange={(checked) => form.setValue("isAllDay", !!checked)}
        />
        <Label htmlFor="isAllDay">終日</Label>
      </div>

      {!isAllDay ? (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="startTime">開始日時 *</Label>
            <Input
              id="startTime"
              type="datetime-local"
              value={formatDateTimeLocal(form.watch("startTime"))}
              onChange={(e) => form.setValue("startTime", new Date(e.target.value))}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="endTime">終了日時 *</Label>
            <Input
              id="endTime"
              type="datetime-local"
              value={formatDateTimeLocal(form.watch("endTime"))}
              onChange={(e) => form.setValue("endTime", new Date(e.target.value))}
              className="mt-1"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="startDate">開始日 *</Label>
            <Input
              id="startDate"
              type="date"
              value={formatDateLocal(form.watch("startTime"))}
              onChange={(e) => {
                const date = new Date(e.target.value);
                date.setHours(0, 0, 0, 0);
                form.setValue("startTime", date);
              }}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="endDate">終了日</Label>
            <Input
              id="endDate"
              type="date"
              value={formatDateLocal(form.watch("endTime"))}
              onChange={(e) => {
                const date = new Date(e.target.value);
                date.setHours(23, 59, 59, 999);
                form.setValue("endTime", date);
              }}
              className="mt-1"
            />
          </div>
        </div>
      )}

      <div>
        <Label htmlFor="location">場所</Label>
        <Input
          id="location"
          {...form.register("location")}
          className="mt-1"
          placeholder="開催場所"
        />
      </div>

      <div>
        <Label htmlFor="parishionerId">関連檀家</Label>
        <Select
          value={form.watch("parishionerId")?.toString() || "0"}
          onValueChange={(value) => form.setValue("parishionerId", value && value !== "0" ? parseInt(value) : undefined)}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="檀家を選択（任意）" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">なし</SelectItem>
            {parishioners.map((parishioner: Parishioner) => (
              <SelectItem key={parishioner.id} value={parishioner.id.toString()}>
                {parishioner.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="recurrence">繰り返し</Label>
        <Select
          value={form.watch("recurrence") || "none"}
          onValueChange={(value) => form.setValue("recurrence", value)}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="繰り返し設定" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">なし</SelectItem>
            <SelectItem value="daily">毎日</SelectItem>
            <SelectItem value="weekly">毎週</SelectItem>
            <SelectItem value="monthly">毎月</SelectItem>
            <SelectItem value="yearly">毎年</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          キャンセル
        </Button>
        <Button 
          type="submit" 
          disabled={mutation.isPending}
          onClick={(e) => {
            console.log('Submit button clicked');
            console.log('Form state:', form.formState);
            console.log('Form values:', form.getValues());
          }}
        >
          {mutation.isPending 
            ? "処理中..." 
            : (isEdit ? "更新" : "作成")
          }
        </Button>
      </div>
    </form>
  );
}