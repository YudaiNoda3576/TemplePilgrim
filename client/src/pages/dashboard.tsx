import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import StatsCards from "@/components/dashboard/stats-cards";
import RecentActivity from "@/components/dashboard/recent-activity";
import VisitForm from "@/components/visits/visit-form";
import ParishionerForm from "@/components/parishioners/parishioner-form";
import MemorialForm from "@/components/memorial/memorial-form";
import { useState } from "react";
import { Calendar, Users, Book, Plus, BarChart3, History, Search, UserPlus, Edit, CalendarDays } from "lucide-react";

export default function Dashboard() {
  const [visitDialogOpen, setVisitDialogOpen] = useState(false);
  const [parishionerDialogOpen, setParishionerDialogOpen] = useState(false);
  const [memorialDialogOpen, setMemorialDialogOpen] = useState(false);

  return (
    <div className="p-3 lg:p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 mb-6">
        <div className="px-3 lg:px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">ダッシュボード</h2>
              <p className="text-gray-600 mt-1 text-sm lg:text-base">寺院管理システムへようこそ</p>
            </div>
            <div className="flex items-center space-x-2 lg:space-x-4">
              {/* Quick Add Dropdown */}
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 w-full sm:w-auto">
                <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-blue hover:bg-blue-700 text-xs lg:text-sm">
                      <Plus className="w-4 h-4 mr-1 lg:mr-2" />
                      <span className="hidden sm:inline">新規お参り記録</span>
                      <span className="sm:hidden">お参り</span>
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

                <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="text-xs lg:text-sm">
                      <UserPlus className="w-4 h-4 mr-1 lg:mr-2" />
                      <span className="hidden sm:inline">新規檀家登録</span>
                      <span className="sm:hidden">檀家</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-[95vw] lg:max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>新規檀家登録</DialogTitle>
                    </DialogHeader>
                    <ParishionerForm
                      onSuccess={() => setParishionerDialogOpen(false)}
                      onCancel={() => setParishionerDialogOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <StatsCards className="mt-6" />

      {/* Recent Activity */}
      <RecentActivity className="mt-6" />

      {/* Management Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mt-6">
        {/* Visit Management */}
        <Card>
          <CardHeader>
            <div className="flex items-center mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Calendar className="w-5 h-5 text-temple-blue" />
              </div>
              <CardTitle className="ml-3 text-lg font-medium text-gray-900">お参り管理</CardTitle>
            </div>
            <p className="text-sm text-gray-600">寺院でのお参り、法要、お布施の記録と管理を行います。</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    <Plus className="w-4 h-4 mr-2 text-gray-400" />
                    新規お参り記録
                  </Button>
                </DialogTrigger>
              </Dialog>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <History className="w-4 h-4 mr-2 text-gray-400" />
                お参り履歴
              </Button>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <BarChart3 className="w-4 h-4 mr-2 text-gray-400" />
                レポート作成
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Parishioner Management */}
        <Card>
          <CardHeader>
            <div className="flex items-center mb-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <Users className="w-5 h-5 text-temple-green" />
              </div>
              <CardTitle className="ml-3 text-lg font-medium text-gray-900">檀家管理</CardTitle>
            </div>
            <p className="text-sm text-gray-600">檀家の連絡先情報と寺院との関係を管理します。</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    <UserPlus className="w-4 h-4 mr-2 text-gray-400" />
                    新規檀家登録
                  </Button>
                </DialogTrigger>
              </Dialog>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <Users className="w-4 h-4 mr-2 text-gray-400" />
                檀家名簿
              </Button>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <Edit className="w-4 h-4 mr-2 text-gray-400" />
                連絡先更新
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Memorial Records */}
        <Card>
          <CardHeader>
            <div className="flex items-center mb-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Book className="w-5 h-5 text-temple-purple" />
              </div>
              <CardTitle className="ml-3 text-lg font-medium text-gray-900">過去帳管理</CardTitle>
            </div>
            <p className="text-sm text-gray-600">戒名と追善供養の情報を記録したデジタル過去帳を管理します。</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Dialog open={memorialDialogOpen} onOpenChange={setMemorialDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    <Plus className="w-4 h-4 mr-2 text-gray-400" />
                    新規過去帳登録
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>新規過去帳登録</DialogTitle>
                  </DialogHeader>
                  <MemorialForm
                    onSuccess={() => setMemorialDialogOpen(false)}
                    onCancel={() => setMemorialDialogOpen(false)}
                  />
                </DialogContent>
              </Dialog>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <Search className="w-4 h-4 mr-2 text-gray-400" />
                過去帳検索
              </Button>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <CalendarDays className="w-4 h-4 mr-2 text-gray-400" />
                年忌法要カレンダー
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
