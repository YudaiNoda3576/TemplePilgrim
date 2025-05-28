import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import ParishionerForm from "@/components/parishioners/parishioner-form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit, Trash2, Users, User, Phone, MapPin } from "lucide-react";
import type { Parishioner } from "@shared/schema";

export default function Parishioners() {
  const [searchQuery, setSearchQuery] = useState("");
  const [parishionerDialogOpen, setParishionerDialogOpen] = useState(false);
  const [editingParishioner, setEditingParishioner] = useState<Parishioner | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: parishioners, isLoading } = useQuery<Parishioner[]>({
    queryKey: ["/api/parishioners"],
  });

  const deleteParishionerMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/parishioners/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Parishioner deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/parishioners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete parishioner",
        variant: "destructive",
      });
    },
  });

  const filteredParishioners = parishioners?.filter(parishioner =>
    parishioner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    parishioner.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    parishioner.region?.toLowerCase().includes(searchQuery.toLowerCase())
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
    <div className="p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 -m-6 mb-6">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">Parishioners</h2>
              <p className="text-gray-600 mt-1">Manage temple member information and records</p>
            </div>
            <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-temple-green hover:bg-green-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Parishioner
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {editingParishioner ? "Edit Parishioner" : "Add New Parishioner"}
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

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Parishioners</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search parishioners..."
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
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : filteredParishioners.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchQuery ? "No parishioners found" : "No parishioners yet"}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery ? "Try adjusting your search terms" : "Start by adding your first parishioner"}
              </p>
              {!searchQuery && (
                <Dialog open={parishionerDialogOpen} onOpenChange={setParishionerDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-green hover:bg-green-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Add First Parishioner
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
                    <TableHead>Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Region</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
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
                            <div className="font-medium text-gray-900">{parishioner.name}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {parishioner.phoneNumber && (
                            <div className="flex items-center text-sm text-gray-600">
                              <Phone className="w-3 h-3 mr-1" />
                              {parishioner.phoneNumber}
                            </div>
                          )}
                          {parishioner.address && (
                            <div className="flex items-center text-sm text-gray-500">
                              <MapPin className="w-3 h-3 mr-1" />
                              <span className="truncate max-w-xs">{parishioner.address}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {parishioner.region && (
                          <Badge className={getRegionColor(parishioner.region)}>
                            {parishioner.region.replace(/^\w/, c => c.toUpperCase())} District
                          </Badge>
                        )}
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
                                <AlertDialogTitle>Delete Parishioner</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete {parishioner.name}? This action cannot be undone and will also remove all associated visit and memorial records.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteParishionerMutation.mutate(parishioner.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Delete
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
