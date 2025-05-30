import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { templeRegistrationSchema, type TempleRegistration } from "@shared/schema";
import { Building, ArrowRight, ArrowLeft } from "lucide-react";

interface TempleRegistrationFormProps {
  onNext: (data: TempleRegistration) => void;
  onBack: () => void;
  initialData?: Partial<TempleRegistration>;
}

const prefectures = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
  "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
  "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県",
  "静岡県", "愛知県", "三重県", "滋賀県", "京都府", "大阪府", "兵庫県",
  "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県",
  "徳島県", "香川県", "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県",
  "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"
];

const sects = [
  "天台宗", "真言宗", "浄土宗", "浄土真宗", "禅宗", "曹洞宗", "臨済宗",
  "日蓮宗", "法華宗", "真宗大谷派", "真宗本願寺派", "時宗", "融通念仏宗",
  "華厳宗", "律宗", "法相宗", "黄檗宗", "その他"
];

export default function TempleRegistrationForm({ 
  onNext, 
  onBack, 
  initialData 
}: TempleRegistrationFormProps) {
  const form = useForm<TempleRegistration>({
    resolver: zodResolver(templeRegistrationSchema),
    defaultValues: {
      templeName: initialData?.templeName || "",
      sect: initialData?.sect || "",
      postalCode: initialData?.postalCode || "",
      prefecture: initialData?.prefecture || "",
      city: initialData?.city || "",
      phoneNumber: initialData?.phoneNumber || "",
      mobileNumber: initialData?.mobileNumber || "",
    },
  });

  const onSubmit = (data: TempleRegistration) => {
    onNext(data);
  };

  const formatPostalCode = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 3) return numbers;
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}`;
  };

  const handlePostalCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPostalCode(e.target.value);
    form.setValue("postalCode", formatted);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="w-16 h-16 bg-temple-blue rounded-full flex items-center justify-center mx-auto mb-4">
            <Building className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">寺院管理システム</h1>
          <p className="text-gray-600 mt-2">寺院情報を入力してください</p>
        </div>

        {/* Progress */}
        <div className="flex justify-center space-x-2">
          <div className="w-8 h-8 bg-temple-blue text-white rounded-full flex items-center justify-center text-sm">
            1
          </div>
          <div className="w-8 h-8 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-sm">
            2
          </div>
        </div>

        {/* Registration Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-center">寺院情報登録</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="templeName">寺院名 *</Label>
                <Input
                  id="templeName"
                  {...form.register("templeName")}
                  placeholder="○○寺"
                  className="mt-1"
                />
                {form.formState.errors.templeName && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.templeName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="sect">宗派 *</Label>
                <Select
                  value={form.watch("sect")}
                  onValueChange={(value) => form.setValue("sect", value)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="宗派を選択してください" />
                  </SelectTrigger>
                  <SelectContent>
                    {sects.map((sect) => (
                      <SelectItem key={sect} value={sect}>
                        {sect}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.sect && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.sect.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="postalCode">郵便番号 *</Label>
                <Input
                  id="postalCode"
                  value={form.watch("postalCode")}
                  onChange={handlePostalCodeChange}
                  placeholder="123-4567"
                  maxLength={8}
                  className="mt-1"
                />
                {form.formState.errors.postalCode && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.postalCode.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="prefecture">都道府県 *</Label>
                <Select
                  value={form.watch("prefecture")}
                  onValueChange={(value) => form.setValue("prefecture", value)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="都道府県を選択してください" />
                  </SelectTrigger>
                  <SelectContent>
                    {prefectures.map((prefecture) => (
                      <SelectItem key={prefecture} value={prefecture}>
                        {prefecture}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.prefecture && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.prefecture.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="city">市区町村 *</Label>
                <Input
                  id="city"
                  {...form.register("city")}
                  placeholder="○○市○○区○○町1-2-3"
                  className="mt-1"
                />
                {form.formState.errors.city && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.city.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="phoneNumber">電話番号 *</Label>
                <Input
                  id="phoneNumber"
                  {...form.register("phoneNumber")}
                  placeholder="03-1234-5678"
                  className="mt-1"
                />
                {form.formState.errors.phoneNumber && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.phoneNumber.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="mobileNumber">携帯電話番号 *</Label>
                <Input
                  id="mobileNumber"
                  {...form.register("mobileNumber")}
                  placeholder="090-1234-5678"
                  className="mt-1"
                />
                {form.formState.errors.mobileNumber && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.mobileNumber.message}
                  </p>
                )}
              </div>

              <div className="flex space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBack}
                  className="flex-1"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  戻る
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-temple-blue hover:bg-blue-700"
                >
                  次へ
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}