import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { userRegistrationSchema, type UserRegistration } from "@shared/schema";
import { User, ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";

interface UserRegistrationFormProps {
  onSubmit: (data: UserRegistration) => void;
  onBack: () => void;
  isLoading?: boolean;
  initialData?: Partial<UserRegistration>;
}

export default function UserRegistrationForm({ 
  onSubmit, 
  onBack, 
  isLoading = false,
  initialData 
}: UserRegistrationFormProps) {
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<UserRegistration>({
    resolver: zodResolver(userRegistrationSchema),
    defaultValues: {
      lastName: initialData?.lastName || "",
      lastNameKana: initialData?.lastNameKana || "",
      firstName: initialData?.firstName || "",
      firstNameKana: initialData?.firstNameKana || "",
      age: initialData?.age || undefined,
      gender: initialData?.gender || undefined,
      email: initialData?.email || "",
      password: initialData?.password || "",
    },
  });

  const handleSubmit = (data: UserRegistration) => {
    onSubmit(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="w-16 h-16 bg-temple-blue rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">寺院管理システム</h1>
          <p className="text-gray-600 mt-2">寺院代表者情報を入力してください</p>
        </div>

        {/* Progress */}
        <div className="flex justify-center space-x-2">
          <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-sm">
            ✓
          </div>
          <div className="w-8 h-8 bg-temple-blue text-white rounded-full flex items-center justify-center text-sm">
            2
          </div>
        </div>

        {/* Registration Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-center">代表者情報登録</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="lastName">苗字 *</Label>
                  <Input
                    id="lastName"
                    {...form.register("lastName")}
                    placeholder="田中"
                    className="mt-1"
                  />
                  {form.formState.errors.lastName && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.lastName.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="firstName">名前 *</Label>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="lastNameKana">苗字かな *</Label>
                  <Input
                    id="lastNameKana"
                    {...form.register("lastNameKana")}
                    placeholder="たなか"
                    className="mt-1"
                  />
                  {form.formState.errors.lastNameKana && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.lastNameKana.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="firstNameKana">名前かな *</Label>
                  <Input
                    id="firstNameKana"
                    {...form.register("firstNameKana")}
                    placeholder="たろう"
                    className="mt-1"
                  />
                  {form.formState.errors.firstNameKana && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.firstNameKana.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="age">年齢 *</Label>
                  <Input
                    id="age"
                    type="number"
                    {...form.register("age", { valueAsNumber: true })}
                    placeholder="35"
                    min="1"
                    max="150"
                    className="mt-1"
                  />
                  {form.formState.errors.age && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.age.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="gender">性別 *</Label>
                  <Select
                    value={form.watch("gender")}
                    onValueChange={(value: "male" | "female") => form.setValue("gender", value)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="性別を選択" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">男性</SelectItem>
                      <SelectItem value="female">女性</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.gender && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.gender.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="email">メールアドレス *</Label>
                <Input
                  id="email"
                  type="email"
                  {...form.register("email")}
                  placeholder="admin@temple.org"
                  className="mt-1"
                />
                {form.formState.errors.email && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="password">パスワード *</Label>
                <div className="relative mt-1">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    {...form.register("password")}
                    placeholder="6文字以上で入力してください"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {form.formState.errors.password && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBack}
                  className="flex-1"
                  disabled={isLoading}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  戻る
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-temple-blue hover:bg-blue-700"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      登録中...
                    </>
                  ) : (
                    "登録完了"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}