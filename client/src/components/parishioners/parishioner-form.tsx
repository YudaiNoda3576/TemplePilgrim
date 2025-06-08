import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { insertParishionerSchema, insertParishionerAddressSchema, type InsertParishioner, type InsertParishionerAddress } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import { z } from "zod";

// Create a comprehensive form schema that includes addresses
const parishionerWithAddressesSchema = z.object({
  // Parishioner basic info
  familyName: z.string().min(1, "苗字は必須です"),
  familyNameKana: z.string().min(1, "苗字フリガナは必須です"),
  firstName: z.string().min(1, "名は必須です"),
  firstNameKana: z.string().min(1, "名フリガナは必須です"),
  email: z.string().email("正しいメールアドレスを入力してください").optional().or(z.literal("")),
  phone: z.string().optional(),
  cellPhone: z.string().optional(),
  notes: z.string().optional(),
  relationshipType: z.string().min(1, "関係種別は必須です"),
  // Addresses array
  addresses: z.array(z.object({
    postalCode: z.string().optional(),
    prefecture: z.string().optional(),
    city: z.string().optional(),
    address: z.string().optional(),
    isPrimary: z.boolean().default(false),
  })).min(1, "最低1つの住所が必要です"),
});

type ParishionerWithAddressesForm = z.infer<typeof parishionerWithAddressesSchema>;

interface ParishionerFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  initialData?: any;
  isEdit?: boolean;
  parishionerId?: number;
}

const relationshipTypes = [
  { value: "danka", label: "檀家" },
  { value: "danto", label: "檀徒" },
  { value: "shinto", label: "信徒" },
  { value: "tadera", label: "他寺" },
  { value: "other", label: "その他" },
];

const prefectures = [
  { value: "北海道", label: "北海道" },
  { value: "青森県", label: "青森県" },
  { value: "岩手県", label: "岩手県" },
  { value: "宮城県", label: "宮城県" },
  { value: "秋田県", label: "秋田県" },
  { value: "山形県", label: "山形県" },
  { value: "福島県", label: "福島県" },
  { value: "茨城県", label: "茨城県" },
  { value: "栃木県", label: "栃木県" },
  { value: "群馬県", label: "群馬県" },
  { value: "埼玉県", label: "埼玉県" },
  { value: "千葉県", label: "千葉県" },
  { value: "東京都", label: "東京都" },
  { value: "神奈川県", label: "神奈川県" },
  { value: "新潟県", label: "新潟県" },
  { value: "富山県", label: "富山県" },
  { value: "石川県", label: "石川県" },
  { value: "福井県", label: "福井県" },
  { value: "山梨県", label: "山梨県" },
  { value: "長野県", label: "長野県" },
  { value: "岐阜県", label: "岐阜県" },
  { value: "静岡県", label: "静岡県" },
  { value: "愛知県", label: "愛知県" },
  { value: "三重県", label: "三重県" },
  { value: "滋賀県", label: "滋賀県" },
  { value: "京都府", label: "京都府" },
  { value: "大阪府", label: "大阪府" },
  { value: "兵庫県", label: "兵庫県" },
  { value: "奈良県", label: "奈良県" },
  { value: "和歌山県", label: "和歌山県" },
  { value: "鳥取県", label: "鳥取県" },
  { value: "島根県", label: "島根県" },
  { value: "岡山県", label: "岡山県" },
  { value: "広島県", label: "広島県" },
  { value: "山口県", label: "山口県" },
  { value: "徳島県", label: "徳島県" },
  { value: "香川県", label: "香川県" },
  { value: "愛媛県", label: "愛媛県" },
  { value: "高知県", label: "高知県" },
  { value: "福岡県", label: "福岡県" },
  { value: "佐賀県", label: "佐賀県" },
  { value: "長崎県", label: "長崎県" },
  { value: "熊本県", label: "熊本県" },
  { value: "大分県", label: "大分県" },
  { value: "宮崎県", label: "宮崎県" },
  { value: "鹿児島県", label: "鹿児島県" },
  { value: "沖縄県", label: "沖縄県" },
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
  const [isLoadingPostal, setIsLoadingPostal] = useState(false);

  const form = useForm<ParishionerWithAddressesForm>({
    resolver: zodResolver(parishionerWithAddressesSchema),
    defaultValues: {
      familyName: initialData?.familyName || "",
      familyNameKana: initialData?.familyNameKana || "",
      firstName: initialData?.firstName || "",
      firstNameKana: initialData?.firstNameKana || "",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      cellPhone: initialData?.cellPhone || "",
      notes: initialData?.notes || "",
      relationshipType: initialData?.relationshipType || "",
      addresses: initialData?.addresses || [{ postalCode: "", prefecture: "", city: "", address: "", isPrimary: true }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "addresses",
  });

  // 郵便番号から住所を検索する関数
  const lookupPostalCode = async (postalCode: string, addressIndex: number) => {
    if (!postalCode || postalCode.length < 7) return;
    
    // ハイフンを除去して7桁の数字のみにする
    const cleanPostalCode = postalCode.replace(/[^\d]/g, '');
    if (cleanPostalCode.length !== 7) return;

    setIsLoadingPostal(true);
    try {
      // 日本郵便の郵便番号検索API
      const response = await fetch(`https://api.zipaddress.net/?zipcode=${cleanPostalCode}`);
      const data = await response.json();
      
      if (data.code === 200 && data.data) {
        // 都道府県と市区町村を自動入力
        form.setValue(`addresses.${addressIndex}.prefecture`, data.data.pref);
        form.setValue(`addresses.${addressIndex}.city`, data.data.city + data.data.town);
        
        toast({
          title: "住所自動入力",
          description: "郵便番号から住所を自動入力しました",
        });
      } else {
        toast({
          title: "住所検索",
          description: "該当する住所が見つかりませんでした",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Postal code lookup error:", error);
      toast({
        title: "エラー",
        description: "住所検索中にエラーが発生しました",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPostal(false);
    }
  };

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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="familyName">姓 <span className="text-red-500">*</span></Label>
          <Input
            id="familyName"
            {...form.register("familyName")}
            placeholder="田中"
            className="mt-1"
          />
          {form.formState.errors.familyName && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.familyName.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="firstName">名 <span className="text-red-500">*</span></Label>
          <Input
            id="firstName"
            {...form.register("firstName")}
            placeholder="太郎"
            className="mt-1"
          />
          {form.formState.errors.firstName && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.firstName.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="familyNameKana">セイ <span className="text-red-500">*</span></Label>
          <Input
            id="familyNameKana"
            {...form.register("familyNameKana")}
            placeholder="タナカ"
            className="mt-1"
          />
          {form.formState.errors.familyNameKana && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.familyNameKana.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="firstNameKana">メイ <span className="text-red-500">*</span></Label>
          <Input
            id="firstNameKana"
            {...form.register("firstNameKana")}
            placeholder="タロウ"
            className="mt-1"
          />
          {form.formState.errors.firstNameKana && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.firstNameKana.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="email">メールアドレス</Label>
          <Input
            id="email"
            type="email"
            {...form.register("email")}
            placeholder="example@temple.jp"
            className="mt-1"
          />
          {form.formState.errors.email && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.email.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="phone">電話番号</Label>
          <Input
            id="phone"
            {...form.register("phone")}
            placeholder="03-1234-5678"
            className="mt-1"
          />
          {form.formState.errors.phone && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.phone.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="cellPhone">携帯電話</Label>
          <Input
            id="cellPhone"
            {...form.register("cellPhone")}
            placeholder="090-1234-5678"
            className="mt-1"
          />
          {form.formState.errors.cellPhone && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.cellPhone.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="postalCode">郵便番号</Label>
          <div className="flex gap-2 mt-1">
            <Input
              id="postalCode"
              {...form.register("postalCode")}
              placeholder="123-4567"
              disabled={isLoadingPostal}
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const postalCode = form.watch("postalCode");
                if (postalCode) {
                  lookupPostalCode(postalCode);
                }
              }}
              disabled={isLoadingPostal || !form.watch("postalCode")}
              className="px-3 whitespace-nowrap border-2 border-temple-green shadow-md hover:shadow-lg transition-shadow"
            >
              {isLoadingPostal ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
              ) : (
                "郵便番号から検索"
              )}
            </Button>
          </div>
          {form.formState.errors.postalCode && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.postalCode.message}
            </p>
          )}
          <p className="text-xs text-gray-500 mt-1">
            郵便番号を入力して検索ボタンをクリックすると都道府県・市区町村が自動入力されます
          </p>
        </div>

        <div>
          <Label htmlFor="prefecture">都道府県</Label>
          <div className="mt-1">
            <Select
              value={form.watch("prefecture") || ""}
              onValueChange={(value) => form.setValue("prefecture", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="都道府県を選択" />
              </SelectTrigger>
              <SelectContent>
                {prefectures.map((prefecture) => (
                  <SelectItem key={prefecture.value} value={prefecture.value}>
                    {prefecture.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {form.formState.errors.prefecture && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.prefecture.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="city">市区町村</Label>
          <Input
            id="city"
            {...form.register("city")}
            placeholder="○○市○○区"
            className="mt-1"
          />
          {form.formState.errors.city && (
            <p className="text-sm text-red-600 mt-1">
              {form.formState.errors.city.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="address">詳細住所</Label>
        <Input
          id="address"
          {...form.register("address")}
          placeholder="○○町1-2-3 ○○マンション101号"
          className="mt-1"
        />
        {form.formState.errors.address && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.address.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="relationshipType">関係性 <span className="text-red-500">*</span></Label>
        <div className="mt-1">
          <Select
            value={form.watch("relationshipType") || "danka"}
            onValueChange={(value) => form.setValue("relationshipType", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="関係性を選択してください" />
            </SelectTrigger>
            <SelectContent>
              {relationshipTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {form.formState.errors.relationshipType && (
          <p className="text-sm text-red-600 mt-1">
            {form.formState.errors.relationshipType.message}
          </p>
        )}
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
