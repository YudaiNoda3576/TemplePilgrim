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
import { Plus, Search, Edit, Trash2, Calendar, User } from "lucide-react";
import type { VisitWithRelations } from "@shared/schema";

export default function Visits() {
  const [searchQuery, setSearchQuery] = useState("");
  const [visitDialogOpen, setVisitDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: visits, isLoading } = useQuery<VisitWithRelations[]>({
    queryKey: ["/api/visits"],
  });

  const deleteVisitMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/visits/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Visit record deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete visit record",
        variant: "destructive",
      });
    },
  });

  const filteredVisits = visits?.filter(visit =>
    visit.parishioner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    visit.visitType.toLowerCase().includes(searchQuery.toLowerCase()) ||
    visit.staff.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 -m-6 mb-6">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">Visit Records</h2>
              <p className="text-gray-600 mt-1">Manage temple visit records and services</p>
            </div>
            <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-temple-blue hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  New Visit Record
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Record New Visit</DialogTitle>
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

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>すべてのお参り記録</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="お参り記録を検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-80"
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
            <div className="overflow-x-auto">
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
                          <span className="font-medium">{visit.parishioner.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                          {visit.visitType.replace(/_/g, ' ')}
                        </span>
                      </TableCell>
                      <TableCell>
                        {format(new Date(visit.visitedAt), "MMM d, yyyy HH:mm")}
                      </TableCell>
                      <TableCell>{visit.staff.name}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {visit.remarks || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button variant="ghost" size="sm">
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
