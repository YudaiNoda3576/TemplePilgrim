import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Plus, Trash2, MapPin } from "lucide-react";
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
      addresses: initialData?.addresses?.length ? initialData.addresses : [{ 
        postalCode: "", 
        prefecture: "", 
        city: "", 
        address: "", 
        isPrimary: true 
      }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "addresses",
  });

  // 郵便番号から住所を検索する関数
  const lookupPostalCode = async (postalCode: string, addressIndex: number) => {
    if (!postalCode || postalCode.length < 7) return;
    
    const cleanPostalCode = postalCode.replace(/[^\d]/g, '');
    if (cleanPostalCode.length !== 7) return;

    setIsLoadingPostal(true);
    try {
      const response = await fetch(`https://api.zipaddress.net/?zipcode=${cleanPostalCode}`);
      const data = await response.json();
      
      if (data.code === 200 && data.data) {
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
    mutationFn: async (data: ParishionerWithAddressesForm) => {
      const url = isEdit ? `/api/parishioners/${parishionerId}` : "/api/parishioners";
      const method = isEdit ? "PUT" : "POST";
      return await apiRequest(url, {
        method,
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parishioners"] });
      toast({
        title: "成功",
        description: `檀家情報を${isEdit ? "更新" : "登録"}しました`,
      });
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "エラー",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ParishionerWithAddressesForm) => {
    createParishionerMutation.mutate(data);
  };

  const addAddress = () => {
    append({ 
      postalCode: "", 
      prefecture: "", 
      city: "", 
      address: "", 
      isPrimary: false 
    });
  };

  const removeAddress = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    }
  };

  const setPrimaryAddress = (index: number) => {
    fields.forEach((_, i) => {
      form.setValue(`addresses.${i}.isPrimary`, i === index);
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* 基本情報 */}
        <Card>
          <CardHeader>
            <CardTitle>基本情報</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="familyName">苗字 *</Label>
                <Input
                  id="familyName"
                  {...form.register("familyName")}
                  placeholder="田中"
                />
                {form.formState.errors.familyName && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.familyName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="familyNameKana">苗字フリガナ *</Label>
                <Input
                  id="familyNameKana"
                  {...form.register("familyNameKana")}
                  placeholder="タナカ"
                />
                {form.formState.errors.familyNameKana && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.familyNameKana.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="firstName">名 *</Label>
                <Input
                  id="firstName"
                  {...form.register("firstName")}
                  placeholder="太郎"
                />
                {form.formState.errors.firstName && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.firstName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="firstNameKana">名フリガナ *</Label>
                <Input
                  id="firstNameKana"
                  {...form.register("firstNameKana")}
                  placeholder="タロウ"
                />
                {form.formState.errors.firstNameKana && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.firstNameKana.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="email">メールアドレス</Label>
                <Input
                  id="email"
                  type="email"
                  {...form.register("email")}
                  placeholder="example@email.com"
                />
                {form.formState.errors.email && (
                  <p className="text-sm text-destructive mt-1">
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
                />
              </div>

              <div>
                <Label htmlFor="cellPhone">携帯電話</Label>
                <Input
                  id="cellPhone"
                  {...form.register("cellPhone")}
                  placeholder="090-1234-5678"
                />
              </div>

              <div>
                <Label htmlFor="relationshipType">関係種別 *</Label>
                <Select 
                  onValueChange={(value) => form.setValue("relationshipType", value)}
                  defaultValue={form.getValues("relationshipType")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="関係種別を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {relationshipTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.relationshipType && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.relationshipType.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="notes">備考</Label>
              <Textarea
                id="notes"
                {...form.register("notes")}
                placeholder="その他の情報"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* 住所情報 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              住所情報
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addAddress}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              住所を追加する
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            {fields.map((field, index) => (
              <div key={field.id} className="space-y-4 p-4 border rounded-lg relative">
                {index > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeAddress(index)}
                    className="absolute top-2 right-2 h-8 w-8 p-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
                
                <div className="flex items-center gap-2 mb-4">
                  <h4 className="font-medium">
                    {index === 0 ? "メイン住所" : `住所 ${index + 1}`}
                  </h4>
                  {!form.watch(`addresses.${index}.isPrimary`) && index > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setPrimaryAddress(index)}
                      className="text-xs"
                    >
                      メインに設定
                    </Button>
                  )}
                  {form.watch(`addresses.${index}.isPrimary`) && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      メイン
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor={`postalCode-${index}`}>郵便番号</Label>
                    <div className="flex gap-2">
                      <Input
                        id={`postalCode-${index}`}
                        {...form.register(`addresses.${index}.postalCode`)}
                        placeholder="123-4567"
                        maxLength={8}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const postalCode = form.getValues(`addresses.${index}.postalCode`);
                          lookupPostalCode(postalCode || "", index);
                        }}
                        disabled={isLoadingPostal}
                        className="shrink-0"
                      >
                        {isLoadingPostal ? "検索中..." : "住所検索"}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor={`prefecture-${index}`}>都道府県</Label>
                      <Select 
                        onValueChange={(value) => form.setValue(`addresses.${index}.prefecture`, value)}
                        defaultValue={form.getValues(`addresses.${index}.prefecture`)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="都道府県を選択" />
                        </SelectTrigger>
                        <SelectContent>
                          {prefectures.map((pref) => (
                            <SelectItem key={pref.value} value={pref.value}>
                              {pref.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor={`city-${index}`}>市区町村</Label>
                      <Input
                        id={`city-${index}`}
                        {...form.register(`addresses.${index}.city`)}
                        placeholder="渋谷区"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor={`address-${index}`}>番地・建物名</Label>
                    <Input
                      id={`address-${index}`}
                      {...form.register(`addresses.${index}.address`)}
                      placeholder="1-1-1 アパート名 101号"
                    />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* フォームボタン */}
        <div className="flex justify-end space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
          >
            キャンセル
          </Button>
          <Button
            type="submit"
            disabled={createParishionerMutation.isPending}
          >
            {createParishionerMutation.isPending
              ? `${isEdit ? "更新中..." : "登録中..."}`
              : `${isEdit ? "更新" : "登録"}`}
          </Button>
        </div>
      </form>
    </div>
  );
}