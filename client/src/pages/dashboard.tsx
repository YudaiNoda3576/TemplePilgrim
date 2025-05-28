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
    <div className="p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 -m-6 mb-6">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">Dashboard</h2>
              <p className="text-gray-600 mt-1">Welcome to Temple Management System</p>
            </div>
            <div className="flex items-center space-x-4">
              {/* Quick Add Dropdown */}
              <div className="flex space-x-2">
                <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-blue hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      New Visit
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

                <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <UserPlus className="w-4 h-4 mr-2" />
                      New Parishioner
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Add New Parishioner</DialogTitle>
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
      <StatsCards />

      {/* Recent Activity */}
      <RecentActivity />

      {/* Management Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Visit Management */}
        <Card>
          <CardHeader>
            <div className="flex items-center mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Calendar className="w-5 h-5 text-temple-blue" />
              </div>
              <CardTitle className="ml-3 text-lg font-medium text-gray-900">Visit Management</CardTitle>
            </div>
            <p className="text-sm text-gray-600">Record and track temple visits, prayer services, and offerings.</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    <Plus className="w-4 h-4 mr-2 text-gray-400" />
                    New Visit Record
                  </Button>
                </DialogTrigger>
              </Dialog>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <History className="w-4 h-4 mr-2 text-gray-400" />
                Visit History
              </Button>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <BarChart3 className="w-4 h-4 mr-2 text-gray-400" />
                Generate Report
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
              <CardTitle className="ml-3 text-lg font-medium text-gray-900">Parishioner Management</CardTitle>
            </div>
            <p className="text-sm text-gray-600">Manage contact information and relationships with temple members.</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    <UserPlus className="w-4 h-4 mr-2 text-gray-400" />
                    Add New Parishioner
                  </Button>
                </DialogTrigger>
              </Dialog>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <Users className="w-4 h-4 mr-2 text-gray-400" />
                Directory
              </Button>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <Edit className="w-4 h-4 mr-2 text-gray-400" />
                Update Contact Info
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
              <CardTitle className="ml-3 text-lg font-medium text-gray-900">Memorial Records</CardTitle>
            </div>
            <p className="text-sm text-gray-600">Maintain digital Kakocho with posthumous names and memorial information.</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Dialog open={memorialDialogOpen} onOpenChange={setMemorialDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    <Plus className="w-4 h-4 mr-2 text-gray-400" />
                    New Memorial Entry
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Add New Memorial Record</DialogTitle>
                  </DialogHeader>
                  <MemorialForm
                    onSuccess={() => setMemorialDialogOpen(false)}
                    onCancel={() => setMemorialDialogOpen(false)}
                  />
                </DialogContent>
              </Dialog>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <Search className="w-4 h-4 mr-2 text-gray-400" />
                Search Kakocho
              </Button>
              <Button variant="ghost" className="w-full justify-start text-sm">
                <CalendarDays className="w-4 h-4 mr-2 text-gray-400" />
                Anniversary Calendar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
