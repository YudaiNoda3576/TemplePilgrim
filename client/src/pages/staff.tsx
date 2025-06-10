import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import { Plus, Search, UserRoundCheck, Mail, Trash2, Shield, User, Clock } from "lucide-react";
import { inviteStaffSchema, type InviteStaffRequest, type User as UserType } from "@shared/schema";

export default function Staff() {
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();

  const { data: staff, isLoading } = useQuery<UserType[]>({
    queryKey: ["/api/staff"],
    enabled: isAdmin,
  });

  const inviteStaffMutation = useMutation({
    mutationFn: async (data: InviteStaffRequest) => {
      const res = await apiRequest("POST", "/api/staff/invite", data);
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "招待を送信しました",
        description: `${inviteForm.getValues().email}に招待を送信しました。一時的な認証情報が提供されました。`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      setInviteDialogOpen(false);
      inviteForm.reset();
      
      // In a real application, this would be sent via email
      toast({
        title: "一時的な認証情報",
        description: `トークン: ${data.inviteToken}, パスワード: ${data.tempPassword}`,
        duration: 10000,
      });
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "招待の送信に失敗しました",
        variant: "destructive",
      });
    },
  });

  const deleteStaffMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/staff/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "成功",
        description: "寺務員を削除しました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "寺務員の削除に失敗しました",
        variant: "destructive",
      });
    },
  });

  const inviteForm = useForm<InviteStaffRequest>({
    resolver: zodResolver(inviteStaffSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "staff",
    },
  });

  if (!isAdmin) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <Shield className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">アクセス拒否</h3>
          <p className="text-gray-500">寺務員管理にアクセスするには管理者権限が必要です。</p>
        </div>
      </div>
    );
  }

  const filteredStaff = staff?.filter(member => {
    const fullName = `${member.lastName || ''} ${member.firstName || ''}`.trim();
    const query = searchQuery.toLowerCase();
    return fullName.toLowerCase().includes(query) ||
           (member.email || '').toLowerCase().includes(query) ||
           (member.role || '').toLowerCase().includes(query);
  }) || [];

  const getRoleBadge = (role: string) => {
    return role === "admin" 
      ? "bg-red-100 text-red-800" 
      : "bg-blue-100 text-blue-800";
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive 
      ? "bg-green-100 text-green-800" 
      : "bg-gray-100 text-gray-800";
  };

  const onSubmitInvitation = (data: InviteStaffRequest) => {
    inviteStaffMutation.mutate(data);
  };

  return (
    <div className="p-3 lg:p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="px-3 lg:px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">寺務員管理</h2>
              <p className="text-gray-600 mt-1 text-sm lg:text-base">寺務員とアクセス権限を管理</p>
            </div>
            <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-temple-red hover:bg-red-700 text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  寺務員を招待
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] lg:max-w-md">
                <DialogHeader>
                  <DialogTitle>寺務員を招待</DialogTitle>
                </DialogHeader>
                <form onSubmit={inviteForm.handleSubmit(onSubmitInvitation)} className="space-y-6">
                  <div>
                    <Label htmlFor="name">氏名</Label>
                    <Input
                      id="name"
                      {...inviteForm.register("name")}
                      placeholder="寺務員の氏名を入力してください"
                      className="mt-1"
                    />
                    {inviteForm.formState.errors.name && (
                      <p className="text-sm text-red-600 mt-1">
                        {inviteForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="email">メールアドレス</Label>
                    <Input
                      id="email"
                      type="email"
                      {...inviteForm.register("email")}
                      placeholder="email@example.com"
                      className="mt-1"
                    />
                    {inviteForm.formState.errors.email && (
                      <p className="text-sm text-red-600 mt-1">
                        {inviteForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="role">役職</Label>
                    <Select
                      value={inviteForm.watch("role")}
                      onValueChange={(value) => inviteForm.setValue("role", value as "admin" | "staff")}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="役職を選択してください" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="staff">寺務員</SelectItem>
                        <SelectItem value="admin">管理者</SelectItem>
                      </SelectContent>
                    </Select>
                    {inviteForm.formState.errors.role && (
                      <p className="text-sm text-red-600 mt-1">
                        {inviteForm.formState.errors.role.message}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setInviteDialogOpen(false)}
                    >
                      キャンセル
                    </Button>
                    <Button
                      type="submit"
                      className="bg-temple-red hover:bg-red-700"
                      disabled={inviteStaffMutation.isPending}
                    >
                      {inviteStaffMutation.isPending ? "送信中..." : "招待を送信"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <Card className="mt-6">
        <CardHeader>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <CardTitle>寺務員一覧</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="寺務員を検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full lg:w-80"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="text-center py-12">
              <UserRoundCheck className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? "寺務員が見つかりません" : "寺務員がまだ登録されていません"}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery ? "検索条件を調整してください" : "最初の寺務員を招待してください"}
              </p>
              {!searchQuery && (
                <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-red hover:bg-red-700">
                      <Plus className="w-4 h-4 mr-2" />
                      最初の寺務員を招待
                    </Button>
                  </DialogTrigger>
                </Dialog>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>寺務員</TableHead>
                      <TableHead>メールアドレス</TableHead>
                      <TableHead>役職</TableHead>
                      <TableHead>状態</TableHead>
                      <TableHead>参加日</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStaff.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-temple-red" />
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{`${member.lastName || ''} ${member.firstName || ''}`.trim()}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <span className="text-sm">{member.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getRoleBadge(member.role || "staff")}>
                          {(member.role || "staff") === "admin" ? (
                            <>
                              <Shield className="w-3 h-3 mr-1" />
                              管理者
                            </>
                          ) : (
                            <>
                              <UserRoundCheck className="w-3 h-3 mr-1" />
                              寺務員
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadge(member.isActive)}>
                          {member.isActive ? "有効" : "保留中"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span className="text-sm">
                            {format(new Date(member.createdAt), "MMM d, yyyy")}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>寺務員を削除</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {member.name}さんを寺務員から削除してもよろしいですか？システムへのアクセス権限は即座に取り消されます。
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>キャンセル</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteStaffMutation.mutate(member.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  削除
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card Layout */}
            <div className="lg:hidden space-y-4">
              {filteredStaff.map((member) => (
                <div key={member.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-temple-red" />
                      </div>
                      <div>
                        <span className="font-medium">{member.name}</span>
                        <div className="text-sm text-gray-500">{member.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="sm">
                        <UserRoundCheck className="w-4 h-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>寺務員の削除</AlertDialogTitle>
                            <AlertDialogDescription>
                              {member.name}さんを削除してもよろしいですか？この操作は元に戻すことができません。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>キャンセル</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteStaffMutation.mutate(member.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              削除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge className={getRoleBadge(member.role || "staff")}>
                        {(member.role || "staff") === "admin" ? (
                          <>
                            <Shield className="w-3 h-3 mr-1" />
                            管理者
                          </>
                        ) : (
                          <>
                            <UserRoundCheck className="w-3 h-3 mr-1" />
                            寺務員
                          </>
                        )}
                      </Badge>
                      <Badge className={getStatusBadge(member.isActive)}>
                        {member.isActive ? "有効" : "保留中"}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-500">
                    <span>参加日: {format(new Date(member.createdAt), "yyyy年M月d日")}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
