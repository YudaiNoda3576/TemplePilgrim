import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import ParishionerForm from "@/components/parishioners/parishioner-form-new";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit, Trash2, Users, User, Phone, MapPin, Calendar, Eye } from "lucide-react";
import type { ParishionerWithAddresses, VisitWithRelations } from "@shared/schema";
import { format } from "date-fns";

export default function Parishioners() {
  const [searchQuery, setSearchQuery] = useState("");
  const [parishionerDialogOpen, setParishionerDialogOpen] = useState(false);
  const [editingParishioner, setEditingParishioner] = useState<ParishionerWithAddresses | null>(null);
  const [viewingVisitsParishioner, setViewingVisitsParishioner] = useState<ParishionerWithAddresses | null>(null);
  const [visitsDialogOpen, setVisitsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: parishioners, isLoading } = useQuery<ParishionerWithAddresses[]>({
    queryKey: ["/api/parishioners"],
  });

  const { data: parishionerVisits, isLoading: isLoadingVisits } = useQuery({
    queryKey: [`/api/visits?parishionerId=${viewingVisitsParishioner?.id}`],
    enabled: !!viewingVisitsParishioner?.id,
  });

  const deleteParishionerMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/parishioners/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "削除完了",
        description: "檀家を削除しました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/parishioners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "檀家の削除に失敗しました",
        variant: "destructive",
      });
    },
  });

  const filteredParishioners = parishioners?.filter(parishioner =>
    `${parishioner.familyName} ${parishioner.firstName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    `${parishioner.familyNameKana} ${parishioner.firstNameKana}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    parishioner.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    parishioner.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    parishioner.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    parishioner.cellPhone?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const getRegionColor = (region: string | null) => {
    if (!region) return "bg-gray-100 text-gray-800";
    const colors: Record<string, string> = {
      central: "bg-blue-100 text-blue-800",
      east: "bg-green-100 text-green-800",
      west: "bg-purple-100 text-purple-800",
      north: "bg-yellow-100 text-yellow-800",
      south: "bg-red-100 text-red-800",
    };
    return colors[region] || "bg-gray-100 text-gray-800";
  };

  const handleEdit = (parishioner: Parishioner) => {
    setEditingParishioner(parishioner);
    setParishionerDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setParishionerDialogOpen(false);
    setEditingParishioner(null);
  };

  return (
    <div className="p-3 lg:p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="px-3 lg:px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">檀家管理</h2>
              <p className="text-gray-600 mt-1 text-sm lg:text-base">檀家の情報と記録を管理</p>
            </div>
            <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-temple-green hover:bg-green-700 text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  檀家を追加
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] lg:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {editingParishioner ? "檀家情報を編集" : "新規檀家を追加"}
                  </DialogTitle>
                </DialogHeader>
                <ParishionerForm
                  onSuccess={handleCloseDialog}
                  onCancel={handleCloseDialog}
                  initialData={editingParishioner || undefined}
                  isEdit={!!editingParishioner}
                  parishionerId={editingParishioner?.id}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <Card className="mt-6">
        <CardHeader>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <CardTitle>全ての檀家</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="檀家を検索..."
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
          ) : filteredParishioners.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? "檀家が見つかりません" : "檀家がまだ登録されていません"}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery ? "検索条件を変更してお試しください" : "最初の檀家を追加してください"}
              </p>
              {!searchQuery && (
                <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-green hover:bg-green-700">
                      <Plus className="w-4 h-4 mr-2" />
                      最初の檀家を追加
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
                      <TableHead>氏名</TableHead>
                      <TableHead>連絡先</TableHead>
                      <TableHead>地域</TableHead>
                      <TableHead>備考</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredParishioners.map((parishioner) => (
                      <TableRow key={parishioner.id}>
                        <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-temple-green" />
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{parishioner.familyName} {parishioner.firstName}</div>
                            <div className="text-sm text-gray-500">{parishioner.familyNameKana} {parishioner.firstNameKana}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {parishioner.phone && (
                            <div className="flex items-center text-sm text-gray-600">
                              <Phone className="w-3 h-3 mr-1" />
                              {parishioner.phone}
                            </div>
                          )}
                          {parishioner.cellPhone && (
                            <div className="flex items-center text-sm text-gray-600">
                              <Phone className="w-3 h-3 mr-1" />
                              {parishioner.cellPhone}
                            </div>
                          )}
                          {parishioner.email && (
                            <div className="flex items-center text-sm text-gray-500">
                              <span className="truncate max-w-xs">{parishioner.email}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {parishioner.addresses?.map((address, index) => (
                            <div key={index} className="flex items-center text-sm">
                              <MapPin className="w-3 h-3 mr-1 text-gray-400" />
                              <span className="text-gray-600">
                                {address.prefecture && (
                                  <Badge variant="secondary" className="mr-1 text-xs">
                                    {address.prefecture}
                                  </Badge>
                                )}
                                {address.city}
                              </span>
                              {address.isPrimary && (
                                <Badge variant="outline" className="ml-1 text-xs">メイン</Badge>
                              )}
                            </div>
                          ))}
                          {(!parishioner.addresses || parishioner.addresses.length === 0) && (
                            <span className="text-gray-400 text-sm">住所未登録</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <span className="text-sm text-gray-600 truncate block">
                          {parishioner.notes || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setViewingVisitsParishioner(parishioner);
                              setVisitsDialogOpen(true);
                            }}
                            className="text-xs"
                          >
                            お参りを確認する
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEdit(parishioner)}
                          >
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
                                <AlertDialogTitle>檀家の削除</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {parishioner.familyName} {parishioner.firstName}さんを削除してもよろしいですか？この操作は元に戻すことができず、関連するお参り記録と過去帳の記録も削除されます。
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>キャンセル</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteParishionerMutation.mutate(parishioner.id)}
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
              {filteredParishioners.map((parishioner) => (
                <div key={parishioner.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-temple-green" />
                      </div>
                      <span className="font-medium">{parishioner.familyName} {parishioner.firstName}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setViewingVisitsParishioner(parishioner);
                          setVisitsDialogOpen(true);
                        }}
                        className="text-xs"
                      >
                        お参りを確認する
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(parishioner)}>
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
                            <AlertDialogTitle>檀家の削除</AlertDialogTitle>
                            <AlertDialogDescription>
                              {parishioner.familyName} {parishioner.firstName}さんを削除してもよろしいですか？この操作は元に戻すことができません。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>キャンセル</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteParishionerMutation.mutate(parishioner.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              削除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  
                  {parishioner.prefecture && (
                    <div className="flex items-center">
                      <Badge className={getRegionColor(parishioner.prefecture)}>
                        {parishioner.prefecture}
                      </Badge>
                    </div>
                  )}
                  
                  <div className="space-y-2 text-sm">
                    {parishioner.phone && (
                      <div className="flex items-center text-gray-600">
                        <Phone className="w-4 h-4 mr-2" />
                        {parishioner.phone}
                      </div>
                    )}
                    {parishioner.cellPhone && (
                      <div className="flex items-center text-gray-600">
                        <Phone className="w-4 h-4 mr-2" />
                        {parishioner.cellPhone}
                      </div>
                    )}
                    {parishioner.address && (
                      <div className="flex items-center text-gray-600">
                        <MapPin className="w-4 h-4 mr-2" />
                        <span>{parishioner.address}</span>
                      </div>
                    )}
                    {parishioner.notes && (
                      <div className="text-gray-500">
                        <span className="font-medium">備考:</span> {parishioner.notes}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
          )}
        </CardContent>
      </Card>

      {/* Visits Dialog */}
      <Dialog open={visitsDialogOpen} onOpenChange={setVisitsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-temple-blue" />
              <span>
                {viewingVisitsParishioner?.familyName} {viewingVisitsParishioner?.firstName}さんのお参り記録
              </span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {isLoadingVisits ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-20 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            ) : parishionerVisits && Array.isArray(parishionerVisits) && parishionerVisits.length > 0 ? (
              <div className="space-y-3">
                {parishionerVisits.map((visit: any) => (
                  <div key={visit.id} className="border rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {visit.visitType.replace(/_/g, ' ')}
                        </span>
                        <span className="text-sm font-medium">
                          {format(new Date(visit.visitedAt), "yyyy年M月d日 HH:mm")}
                        </span>
                      </div>
                      <span className="text-sm text-gray-500">
                        対応: {visit.staff.lastName} {visit.staff.firstName}
                      </span>
                    </div>
                    {visit.remarks && (
                      <div className="text-sm text-gray-600 bg-gray-50 rounded p-2">
                        <span className="font-medium">備考: </span>
                        {visit.remarks}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  お参り記録がありません
                </h3>
                <p className="text-gray-500">
                  {viewingVisitsParishioner?.familyName} {viewingVisitsParishioner?.firstName}さんのお参り記録はまだ登録されていません。
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
