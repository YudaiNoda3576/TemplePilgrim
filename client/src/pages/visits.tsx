import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import VisitForm from "@/components/visits/visit-form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Plus, Search, Edit, Trash2, Calendar, User, Mail, Phone, MapPin, Users } from "lucide-react";
import type { VisitWithRelations, User as UserType, Parishioner } from "@shared/schema";

export default function Visits() {
  const [searchQuery, setSearchQuery] = useState("");
  const [visitDialogOpen, setVisitDialogOpen] = useState(false);
  const [userDetailsDialogOpen, setUserDetailsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
  const [parishionerDetailsDialogOpen, setParishionerDetailsDialogOpen] = useState(false);
  const [selectedParishioner, setSelectedParishioner] = useState<Parishioner | null>(null);
  const [editVisitDialogOpen, setEditVisitDialogOpen] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<VisitWithRelations | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleUserClick = (user: UserType) => {
    setSelectedUser(user);
    setUserDetailsDialogOpen(true);
  };

  const handleParishionerClick = (parishioner: Parishioner) => {
    setSelectedParishioner(parishioner);
    setParishionerDetailsDialogOpen(true);
  };

  const handleEditVisit = (visit: VisitWithRelations) => {
    setSelectedVisit(visit);
    setEditVisitDialogOpen(true);
  };

  const { data: visits, isLoading } = useQuery<VisitWithRelations[]>({
    queryKey: ["/api/visits"],
  });

  const deleteVisitMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/visits/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "削除完了",
        description: "お参り記録を削除しました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "お参り記録の削除に失敗しました",
        variant: "destructive",
      });
    },
  });

  const filteredVisits = visits?.filter(visit =>
    `${visit.parishioner.familyName} ${visit.parishioner.firstName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    visit.visitType.toLowerCase().includes(searchQuery.toLowerCase()) ||
    `${visit.staff.lastName} ${visit.staff.firstName}`.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="p-3 lg:p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="px-3 lg:px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">お参り記録</h2>
              <p className="text-gray-600 mt-1 text-sm lg:text-base">寺院のお参り記録と法要を管理</p>
            </div>
            <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-temple-blue hover:bg-blue-700 text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  新規お参り記録
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] lg:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>新規お参り記録</DialogTitle>
                </DialogHeader>
                <VisitForm
                  onSuccess={() => setVisitDialogOpen(false)}
                  onCancel={() => setVisitDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <Card className="mt-6">
        <CardHeader>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <CardTitle className="mb-4 lg:mb-0">すべてのお参り記録</CardTitle>
            <div className="relative w-full lg:w-80">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="お参り記録を検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-12 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : filteredVisits.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? "お参り記録が見つかりません" : "お参り記録がまだありません"}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery ? "検索条件を変更してお試しください" : "最初のお参り記録を追加してください"}
              </p>
              {!searchQuery && (
                <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-blue hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      最初のお参り記録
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
                      <TableHead>檀家</TableHead>
                      <TableHead>お参りの種類</TableHead>
                      <TableHead>日時</TableHead>
                      <TableHead>対応寺務員</TableHead>
                      <TableHead>備考</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVisits.map((visit) => (
                      <TableRow key={visit.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="w-4 h-4 text-temple-blue" />
                            </div>
                            <button
                              onClick={() => handleParishionerClick(visit.parishioner)}
                              className="font-medium text-left hover:text-temple-blue hover:underline focus:outline-none focus:text-temple-blue transition-colors duration-150 cursor-pointer"
                            >
                              {visit.parishioner.familyName} {visit.parishioner.firstName}
                            </button>
                          </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                          {visit.visitType.replace(/_/g, ' ')}
                        </span>
                      </TableCell>
                      <TableCell>
                        {format(new Date(visit.visitedAt), "yyyy年M月d日 HH:mm")}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => handleUserClick(visit.staff)}
                          className="text-left hover:text-temple-blue hover:underline focus:outline-none focus:text-temple-blue transition-colors duration-150 cursor-pointer"
                        >
                          {visit.staff.lastName} {visit.staff.firstName}
                        </button>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {visit.remarks || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEditVisit(visit)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>お参り記録の削除</AlertDialogTitle>
                                <AlertDialogDescription>
                                  このお参り記録を削除してもよろしいですか？この操作は元に戻すことができません。
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>キャンセル</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteVisitMutation.mutate(visit.id)}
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
              {filteredVisits.map((visit) => (
                <div key={visit.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-temple-blue" />
                      </div>
                      <button
                        onClick={() => handleParishionerClick(visit.parishioner)}
                        className="font-medium text-left hover:text-temple-blue hover:underline focus:outline-none focus:text-temple-blue transition-colors duration-150 cursor-pointer"
                      >
                        {visit.parishioner.familyName} {visit.parishioner.firstName}
                      </button>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEditVisit(visit)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>お参り記録の削除</AlertDialogTitle>
                            <AlertDialogDescription>
                              このお参り記録を削除してもよろしいですか？この操作は元に戻すことができません。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>キャンセル</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteVisitMutation.mutate(visit.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              削除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-500">種類:</span>
                      <span className="ml-1 font-medium">{visit.visitType.replace(/_/g, ' ')}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">対応:</span>
                      <button
                        onClick={() => handleUserClick(visit.staff)}
                        className="ml-1 font-medium hover:text-temple-blue hover:underline focus:outline-none focus:text-temple-blue transition-colors duration-150 cursor-pointer"
                      >
                        {visit.staff.lastName} {visit.staff.firstName}
                      </button>
                    </div>
                  </div>
                  
                  <div className="text-sm">
                    <span className="text-gray-500">日時:</span>
                    <span className="ml-1">{format(new Date(visit.visitedAt), "yyyy年M月d日 HH:mm")}</span>
                  </div>
                  
                  {visit.remarks && (
                    <div className="text-sm">
                      <span className="text-gray-500">備考:</span>
                      <span className="ml-1">{visit.remarks}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
          )}
        </CardContent>
      </Card>

      {/* User Details Modal */}
      <Dialog open={userDetailsDialogOpen} onOpenChange={setUserDetailsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-temple-blue" />
              <span>ユーザー詳細情報</span>
            </DialogTitle>
          </DialogHeader>
          
          {selectedUser && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                  <User className="w-5 h-5 mr-2 text-temple-blue" />
                  基本情報
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">氏名</label>
                    <p className="text-gray-900 font-medium">
                      {selectedUser.lastName} {selectedUser.firstName}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">氏名（フリガナ）</label>
                    <p className="text-gray-900">
                      {selectedUser.lastNameKana} {selectedUser.firstNameKana}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">年齢</label>
                    <p className="text-gray-900">{selectedUser.age}歳</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">性別</label>
                    <p className="text-gray-900">{selectedUser.gender}</p>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                  <Mail className="w-5 h-5 mr-2 text-temple-blue" />
                  連絡先情報
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-500">メールアドレス</label>
                    <p className="text-gray-900">{selectedUser.email || "未登録"}</p>
                  </div>
                </div>
              </div>

              {/* Account Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                  <Users className="w-5 h-5 mr-2 text-temple-blue" />
                  アカウント情報
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">アカウント状態</label>
                    <p className="text-gray-900">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        selectedUser.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedUser.isActive ? '有効' : '無効'}
                      </span>
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">登録日</label>
                    <p className="text-gray-900">
                      {format(new Date(selectedUser.createdAt), "yyyy年M月d日")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              {selectedUser.inviteToken && (
                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <h3 className="text-lg font-semibold text-yellow-800 mb-2">
                    招待状態
                  </h3>
                  <p className="text-yellow-700 text-sm">
                    このユーザーは招待中です。
                    {selectedUser.inviteExpires && (
                      <span className="block mt-1">
                        有効期限: {format(new Date(selectedUser.inviteExpires), "yyyy年M月d日 HH:mm")}
                      </span>
                    )}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Parishioner Details Dialog */}
      <Dialog open={parishionerDetailsDialogOpen} onOpenChange={setParishionerDetailsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>檀家詳細情報</DialogTitle>
          </DialogHeader>
          {selectedParishioner && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                  <User className="w-5 h-5 mr-2 text-temple-blue" />
                  基本情報
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">氏名</label>
                    <p className="text-gray-900 font-medium">
                      {selectedParishioner.familyName} {selectedParishioner.firstName}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">よみがな</label>
                    <p className="text-gray-600">
                      {selectedParishioner.familyNameKana} {selectedParishioner.firstNameKana}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">続柄</label>
                    <p className="text-gray-900">{selectedParishioner.relationshipType}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">登録日</label>
                    <p className="text-gray-900">
                      {format(new Date(selectedParishioner.createdAt), "yyyy年M月d日")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              {(selectedParishioner.email || selectedParishioner.phone) && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                    <Mail className="w-5 h-5 mr-2 text-temple-blue" />
                    連絡先情報
                  </h3>
                  <div className="space-y-3">
                    {selectedParishioner.email && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">メールアドレス</label>
                        <p className="text-gray-900">{selectedParishioner.email}</p>
                      </div>
                    )}
                    {selectedParishioner.phone && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">電話番号</label>
                        <p className="text-gray-900">{selectedParishioner.phone}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Address Information */}
              {(selectedParishioner.postalCode || selectedParishioner.prefecture || selectedParishioner.city || selectedParishioner.address) && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                    <MapPin className="w-5 h-5 mr-2 text-temple-blue" />
                    住所情報
                  </h3>
                  <div className="space-y-3">
                    {selectedParishioner.postalCode && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">郵便番号</label>
                        <p className="text-gray-900">{selectedParishioner.postalCode}</p>
                      </div>
                    )}
                    {(selectedParishioner.prefecture || selectedParishioner.city) && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">住所</label>
                        <p className="text-gray-900">
                          {selectedParishioner.prefecture}{selectedParishioner.city}
                        </p>
                      </div>
                    )}
                    {selectedParishioner.address && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">詳細住所</label>
                        <p className="text-gray-900">{selectedParishioner.address}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedParishioner.notes && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">備考</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedParishioner.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Visit Dialog */}
      <Dialog open={editVisitDialogOpen} onOpenChange={setEditVisitDialogOpen}>
        <DialogContent className="max-w-[95vw] lg:max-w-2xl">
          <DialogHeader>
            <DialogTitle>お参り記録の編集</DialogTitle>
          </DialogHeader>
          {selectedVisit && (
            <VisitForm
              editingVisit={selectedVisit}
              onSuccess={() => setEditVisitDialogOpen(false)}
              onCancel={() => setEditVisitDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
