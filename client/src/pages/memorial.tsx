import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MemorialForm from "@/components/memorial/memorial-form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Plus, Search, Edit, Trash2, Book, User, Calendar, CalendarDays } from "lucide-react";
import type { MemorialRecordWithParishioner } from "@shared/schema";

export default function Memorial() {
  const [searchQuery, setSearchQuery] = useState("");
  const [memorialDialogOpen, setMemorialDialogOpen] = useState(false);
  const [editingMemorial, setEditingMemorial] = useState<MemorialRecordWithParishioner | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: allMemorials, isLoading: allLoading } = useQuery<MemorialRecordWithParishioner[]>({
    queryKey: ["/api/memorial-records"],
  });

  const { data: upcomingMemorials, isLoading: upcomingLoading } = useQuery<MemorialRecordWithParishioner[]>({
    queryKey: ["/api/memorial-records", { upcoming: true }],
  });

  const deleteMemorialMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/memorial-records/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "削除完了",
        description: "過去帳記録を削除しました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/memorial-records"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "過去帳記録の削除に失敗しました",
        variant: "destructive",
      });
    },
  });

  const currentMemorials = activeTab === "upcoming" ? upcomingMemorials : allMemorials;
  const isLoading = activeTab === "upcoming" ? upcomingLoading : allLoading;

  const filteredMemorials = currentMemorials?.filter(memorial =>
    memorial.posthumousName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    memorial.secularName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    memorial.parishioner.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const handleEdit = (memorial: MemorialRecordWithParishioner) => {
    setEditingMemorial(memorial);
    setMemorialDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setMemorialDialogOpen(false);
    setEditingMemorial(null);
  };

  const getAnniversaryYear = (deathDate: Date) => {
    const currentYear = new Date().getFullYear();
    const deathYear = new Date(deathDate).getFullYear();
    return currentYear - deathYear;
  };

  return (
    <div className="p-3 lg:p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 -m-3 lg:-m-6 mb-6">
        <div className="px-3 lg:px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">過去帳</h2>
              <p className="text-gray-600 mt-1 text-sm lg:text-base">戒名と追善供養の記録を管理</p>
            </div>
            <Dialog open={memorialDialogOpen} onOpenChange={setMemorialDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-temple-purple hover:bg-purple-700 text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  過去帳に追加
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] lg:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {editingMemorial ? "過去帳を編集" : "新規過去帳記録"}
                  </DialogTitle>
                </DialogHeader>
                <MemorialForm
                  onSuccess={handleCloseDialog}
                  onCancel={handleCloseDialog}
                  initialData={editingMemorial || undefined}
                  isEdit={!!editingMemorial}
                  memorialId={editingMemorial?.id}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <Card>
        <CardHeader>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:space-x-4 space-y-4 lg:space-y-0">
              <CardTitle>過去帳記録</CardTitle>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="all" className="flex items-center text-xs lg:text-sm">
                    <Book className="w-4 h-4 mr-1 lg:mr-2" />
                    全ての記録
                  </TabsTrigger>
                  <TabsTrigger value="upcoming" className="flex items-center text-xs lg:text-sm">
                    <CalendarDays className="w-4 h-4 mr-1 lg:mr-2" />
                    年忌法要予定
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="過去帳を検索..."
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
          ) : filteredMemorials.length === 0 ? (
            <div className="text-center py-12">
              <Book className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? "過去帳記録が見つかりません" : 
                 activeTab === "upcoming" ? "年忌法要の予定がありません" : "過去帳記録がまだありません"}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery ? "検索条件を変更してお試しください" : 
                 activeTab === "upcoming" ? "来月までの年忌法要予定はありません" :
                 "最初の過去帳記録を追加してください"}
              </p>
              {!searchQuery && activeTab === "all" && (
                <Dialog open={memorialDialogOpen} onOpenChange={setMemorialDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-purple hover:bg-purple-700">
                      <Plus className="w-4 h-4 mr-2" />
                      最初の過去帳記録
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
                      <TableHead>戒名</TableHead>
                      <TableHead>俗名</TableHead>
                      <TableHead>檀家</TableHead>
                      <TableHead>命日</TableHead>
                      {activeTab === "upcoming" && <TableHead>年忌</TableHead>}
                      <TableHead>備考</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMemorials.map((memorial) => (
                      <TableRow key={memorial.id}>
                        <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                            <Book className="w-4 h-4 text-temple-purple" />
                          </div>
                          <span className="font-medium text-gray-900">{memorial.posthumousName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{memorial.secularName}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span>{memorial.parishioner.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span>{format(new Date(memorial.deathDate), "yyyy年M月d日")}</span>
                        </div>
                      </TableCell>
                      {activeTab === "upcoming" && (
                        <TableCell>
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                            {getAnniversaryYear(memorial.deathDate)}年忌
                          </span>
                        </TableCell>
                      )}
                      <TableCell className="max-w-xs">
                        <span className="text-sm text-gray-600 truncate block">
                          {memorial.remarks || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEdit(memorial)}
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
                                <AlertDialogTitle>過去帳記録の削除</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {memorial.secularName}さん（{memorial.posthumousName}）の過去帳記録を削除してもよろしいですか？この操作は元に戻すことができません。
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>キャンセル</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteMemorialMutation.mutate(memorial.id)}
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
              {filteredMemorials.map((memorial) => (
                <div key={memorial.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Book className="w-4 h-4 text-temple-purple" />
                      </div>
                      <div>
                        <span className="font-medium text-gray-900">{memorial.posthumousName}</span>
                        <div className="text-sm text-gray-500">({memorial.secularName})</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(memorial)}>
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
                            <AlertDialogTitle>過去帳記録の削除</AlertDialogTitle>
                            <AlertDialogDescription>
                              {memorial.posthumousName}の記録を削除してもよろしいですか？この操作は元に戻すことができません。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>キャンセル</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteMemorialMutation.mutate(memorial.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              削除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center text-gray-600">
                      <User className="w-4 h-4 mr-2" />
                      <span>{memorial.parishioner.name}</span>
                    </div>
                    <div className="flex items-center text-gray-600">
                      <Calendar className="w-4 h-4 mr-2" />
                      <span>{format(new Date(memorial.deathDate), "yyyy年M月d日")}</span>
                    </div>
                    {activeTab === "upcoming" && (
                      <div className="flex items-center">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                          {getAnniversaryYear(memorial.deathDate)}年忌
                        </span>
                      </div>
                    )}
                    {memorial.deathCause && (
                      <div className="text-gray-500">
                        <span className="font-medium">備考:</span> {memorial.deathCause}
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
    </div>
  );
}
