import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import EventForm from "@/components/calendar/event-form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths, addWeeks, subWeeks, startOfDay } from "date-fns";
import { ja } from "date-fns/locale";
import { 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  User, 
  Edit, 
  Trash2,
  Users,
  Building2,
  Heart,
  Wrench,
  Sparkles
} from "lucide-react";
import type { EventWithRelations, InsertEvent } from "@shared/schema";

type CalendarView = "month" | "week" | "day";

export default function Calendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<CalendarView>("month");
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventWithRelations | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: events = [], isLoading } = useQuery<EventWithRelations[]>({
    queryKey: ["/api/events", { 
      year: currentDate.getFullYear(), 
      month: currentDate.getMonth() + 1 
    }],
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/events/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "削除完了",
        description: "イベントを削除しました",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
    },
    onError: (error: any) => {
      toast({
        title: "エラー",
        description: error.message || "イベントの削除に失敗しました",
        variant: "destructive",
      });
    },
  });

  const getEventTypeIcon = (type: string) => {
    switch (type) {
      case "ceremony": return <Building2 className="w-3 h-3" />;
      case "meeting": return <Users className="w-3 h-3" />;
      case "memorial": return <Heart className="w-3 h-3" />;
      case "maintenance": return <Wrench className="w-3 h-3" />;
      default: return <Sparkles className="w-3 h-3" />;
    }
  };

  const getEventTypeLabel = (type: string) => {
    switch (type) {
      case "ceremony": return "法要・儀式";
      case "meeting": return "会議・打合せ";
      case "memorial": return "供養・法事";
      case "maintenance": return "施設管理";
      default: return "その他";
    }
  };

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case "ceremony": return "bg-purple-500";
      case "meeting": return "bg-blue-500";
      case "memorial": return "bg-red-500";
      case "maintenance": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  const handleEdit = (event: EventWithRelations) => {
    setEditingEvent(event);
    setEventDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setEventDialogOpen(false);
    setEditingEvent(null);
  };

  const navigateMonth = (direction: "prev" | "next") => {
    if (direction === "prev") {
      setCurrentDate(subMonths(currentDate, 1));
    } else {
      setCurrentDate(addMonths(currentDate, 1));
    }
  };

  const navigateWeek = (direction: "prev" | "next") => {
    if (direction === "prev") {
      setCurrentDate(subWeeks(currentDate, 1));
    } else {
      setCurrentDate(addWeeks(currentDate, 1));
    }
  };

  const navigateDay = (direction: "prev" | "next") => {
    if (direction === "prev") {
      setCurrentDate(addDays(currentDate, -1));
    } else {
      setCurrentDate(addDays(currentDate, 1));
    }
  };

  const navigate = (direction: "prev" | "next") => {
    if (view === "week") {
      navigateWeek(direction);
    } else if (view === "day") {
      navigateDay(direction);
    } else {
      navigateMonth(direction);
    }
  };

  const getDaysInMonth = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // 日曜日始まり
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

    const days = [];
    let day = startDate;

    while (day <= endDate) {
      days.push(day);
      day = addDays(day, 1);
    }

    return days;
  };

  const getWeekDays = () => {
    const startDate = startOfWeek(currentDate, { weekStartsOn: 1 }); // 月曜日始まり
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      days.push(addDays(startDate, i));
    }
    
    return days;
  };

  const getEventsForDay = (day: Date) => {
    return events.filter(event => {
      const eventDate = new Date(event.startTime);
      return isSameDay(eventDate, day);
    });
  };

  const today = new Date();
  const days = getDaysInMonth();
  const weekDays = ["日", "月", "火", "水", "木", "金", "土"];
  const weekDaysForWeekView = ["月", "火", "水", "木", "金", "土", "日"];
  const weekViewDays = getWeekDays();

  return (
    <div className="p-3 lg:p-6">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 -m-3 lg:-m-6 mb-6">
        <div className="px-3 lg:px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h2 className="text-xl lg:text-2xl font-semibold text-gray-900">予定管理</h2>
              <p className="text-gray-600 mt-1 text-sm lg:text-base">寺院の行事と予定を管理</p>
            </div>
            <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-temple-blue hover:bg-blue-700 text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  予定を作成
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] lg:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {editingEvent ? "予定を編集" : "新しい予定を作成"}
                  </DialogTitle>
                </DialogHeader>
                <EventForm
                  onSuccess={handleCloseDialog}
                  onCancel={handleCloseDialog}
                  initialData={editingEvent || undefined}
                  isEdit={!!editingEvent}
                  eventId={editingEvent?.id}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="space-y-6">
        {/* Calendar Controls */}
        <Card>
          <CardHeader>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("prev")}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("next")}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  <h3 className="text-lg font-semibold">
                    {view === "week" 
                      ? `${format(weekViewDays[0], "yyyy年M月d日", { locale: ja })} - ${format(weekViewDays[6], "M月d日", { locale: ja })}`
                      : view === "day"
                      ? format(currentDate, "yyyy年M月d日(EEE)", { locale: ja })
                      : format(currentDate, "yyyy年M月", { locale: ja })
                    }
                  </h3>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentDate(new Date())}
                >
                  今日
                </Button>
              </div>
              
              <Tabs value={view} onValueChange={(v) => setView(v as CalendarView)}>
                <TabsList className="grid w-full grid-cols-3 lg:w-auto">
                  <TabsTrigger value="month">月</TabsTrigger>
                  <TabsTrigger value="week">週</TabsTrigger>
                  <TabsTrigger value="day">日</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            {view === "month" && (
              <div className="space-y-4">
                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {/* Header */}
                  {weekDays.map((day) => (
                    <div key={day} className="p-2 text-center text-sm font-medium text-gray-500 border-b">
                      {day}
                    </div>
                  ))}
                  
                  {/* Days */}
                  {days.map((day, index) => {
                    const dayEvents = getEventsForDay(day);
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    const isToday = isSameDay(day, today);
                    
                    return (
                      <div
                        key={index}
                        className={`min-h-[100px] p-2 border border-gray-200 ${
                          !isCurrentMonth ? "bg-gray-50 text-gray-400" : "bg-white"
                        } ${isToday ? "bg-blue-50 border-blue-300" : ""}`}
                      >
                        <div className={`text-sm font-medium mb-1 ${
                          isToday ? "text-blue-600" : ""
                        }`}>
                          {format(day, "d")}
                        </div>
                        
                        <div className="space-y-1">
                          {dayEvents.slice(0, 2).map((event) => (
                            <div
                              key={event.id}
                              className={`text-xs p-1 rounded text-white cursor-pointer hover:opacity-80 ${getEventTypeColor(event.eventType)}`}
                              onClick={() => handleEdit(event)}
                            >
                              <div className="flex items-center">
                                {getEventTypeIcon(event.eventType)}
                                <span className="ml-1 truncate">{event.title}</span>
                              </div>
                            </div>
                          ))}
                          {dayEvents.length > 2 && (
                            <div className="text-xs text-gray-500 px-1">
                              +{dayEvents.length - 2} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {view === "week" && (
              <div className="space-y-4">
                {/* Week View Header - Desktop */}
                <div className="hidden lg:grid lg:grid-cols-8 gap-1 border-b">
                  <div className="p-3 text-sm font-medium text-gray-500"></div>
                  {weekViewDays.map((day) => {
                    const isToday = isSameDay(day, today);
                    return (
                      <div key={day.toString()} className={`p-3 text-center ${isToday ? 'bg-blue-50' : ''}`}>
                        <div className="text-xs text-gray-500 uppercase">
                          {format(day, "EEE", { locale: ja })}
                        </div>
                        <div className={`text-lg font-semibold mt-1 ${
                          isToday ? "text-blue-600 bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center mx-auto" : "text-gray-900"
                        }`}>
                          {format(day, "d")}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Time Grid - Desktop */}
                <div className="hidden lg:grid lg:grid-cols-8 gap-1">
                  {/* Time Column */}
                  <div className="space-y-12">
                    {Array.from({ length: 24 }, (_, hour) => (
                      <div key={hour} className="h-12 flex items-start justify-end pr-2 text-xs text-gray-500">
                        {hour === 0 ? "" : `${hour}:00`}
                      </div>
                    ))}
                  </div>

                  {/* Day Columns */}
                  {weekViewDays.map((day) => {
                    const dayEvents = getEventsForDay(day);
                    const isToday = isSameDay(day, today);
                    
                    return (
                      <div key={day.toString()} className={`relative ${isToday ? 'bg-blue-50/30' : ''}`}>
                        {/* Hour Lines */}
                        {Array.from({ length: 24 }, (_, hour) => (
                          <div
                            key={hour}
                            className="h-12 border-t border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                          />
                        ))}
                        
                        {/* Events */}
                        {dayEvents.map((event, index) => {
                          const startTime = new Date(event.startTime);
                          const endTime = new Date(event.endTime);
                          const startHour = startTime.getHours();
                          const startMinute = startTime.getMinutes();
                          const duration = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60); // hours
                          
                          const topPosition = (startHour + startMinute / 60) * 48; // 48px per hour
                          const height = Math.max(duration * 48, 24); // minimum 24px height
                          
                          return (
                            <div
                              key={event.id}
                              className={`absolute left-1 right-1 ${getEventTypeColor(event.eventType)} text-white rounded p-1 cursor-pointer hover:opacity-90 z-10 text-xs`}
                              style={{
                                top: `${topPosition}px`,
                                height: `${height}px`,
                                marginLeft: `${index * 8}px`, // offset multiple events
                                width: `calc(100% - ${index * 8}px)`
                              }}
                              onClick={() => handleEdit(event)}
                            >
                              <div className="font-medium truncate">
                                {event.title}
                              </div>
                              {height > 32 && (
                                <div className="text-xs opacity-90 truncate">
                                  {format(startTime, "HH:mm")} - {format(endTime, "HH:mm")}
                                </div>
                              )}
                              {height > 48 && event.location && (
                                <div className="text-xs opacity-80 truncate">
                                  {event.location}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Week View Mobile Layout */}
                <div className="lg:hidden space-y-4">
                  {weekViewDays.map((day) => {
                    const dayEvents = getEventsForDay(day);
                    const isToday = isSameDay(day, today);
                    
                    return (
                      <div key={day.toString()} className={`border rounded-lg overflow-hidden ${isToday ? 'border-blue-300 bg-blue-50/30' : 'border-gray-200'}`}>
                        {/* Day Header */}
                        <div className={`p-3 border-b ${isToday ? 'bg-blue-100' : 'bg-gray-50'}`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {format(day, "EEE", { locale: ja })}
                              </div>
                              <div className={`text-lg font-bold ${isToday ? 'text-blue-600' : 'text-gray-900'}`}>
                                {format(day, "M月d日", { locale: ja })}
                              </div>
                            </div>
                            {isToday && (
                              <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                                今日
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Day Events */}
                        <div className="p-3">
                          {dayEvents.length === 0 ? (
                            <p className="text-sm text-gray-500 text-center py-4">予定なし</p>
                          ) : (
                            <div className="space-y-2">
                              {dayEvents
                                .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
                                .map((event) => {
                                  const startTime = new Date(event.startTime);
                                  const endTime = new Date(event.endTime);
                                  
                                  return (
                                    <div
                                      key={event.id}
                                      className="border rounded-lg p-3 bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                                      onClick={() => handleEdit(event)}
                                    >
                                      <div className="flex items-start justify-between mb-2">
                                        <div className="flex items-center space-x-2">
                                          <div className={`w-3 h-3 rounded-full ${getEventTypeColor(event.eventType)}`}></div>
                                          <span className="font-medium text-gray-900 text-sm">{event.title}</span>
                                        </div>
                                        <Badge variant="outline" className="text-xs">
                                          {getEventTypeIcon(event.eventType)}
                                          <span className="ml-1">{getEventTypeLabel(event.eventType)}</span>
                                        </Badge>
                                      </div>
                                      
                                      <div className="text-xs text-gray-600 space-y-1">
                                        <div className="flex items-center">
                                          <Clock className="w-3 h-3 mr-1" />
                                          {format(startTime, "HH:mm")} - {format(endTime, "HH:mm")}
                                        </div>
                                        
                                        {event.location && (
                                          <div className="flex items-center">
                                            <MapPin className="w-3 h-3 mr-1" />
                                            {event.location}
                                          </div>
                                        )}
                                        
                                        {event.parishioner && (
                                          <div className="flex items-center">
                                            <User className="w-3 h-3 mr-1" />
                                            {event.parishioner.name}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {view === "day" && (
              <div className="space-y-4">
                {/* Day View Header */}
                <div className="border-b pb-4">
                  <div className="text-center">
                    <div className="text-sm text-gray-500 uppercase mb-1">
                      {format(currentDate, "EEE", { locale: ja })}
                    </div>
                    <div className={`text-3xl font-bold ${
                      isSameDay(currentDate, today) ? "text-blue-600" : "text-gray-900"
                    }`}>
                      {format(currentDate, "d")}
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      {format(currentDate, "yyyy年M月", { locale: ja })}
                    </div>
                  </div>
                </div>

                {/* Day Time Grid - Desktop and Mobile Layouts */}
                <div className="hidden lg:grid lg:grid-cols-2 lg:gap-4">
                  {/* Time Column - Desktop */}
                  <div className="space-y-12 pr-4">
                    {Array.from({ length: 24 }, (_, hour) => (
                      <div key={hour} className="h-12 flex items-start justify-end text-sm text-gray-500 border-r">
                        {hour === 0 ? "午前 12:00" : hour < 12 ? `午前 ${hour}:00` : hour === 12 ? "午後 12:00" : `午後 ${hour - 12}:00`}
                      </div>
                    ))}
                  </div>

                  {/* Day Column - Desktop */}
                  <div className="relative">
                    {/* Hour Lines */}
                    {Array.from({ length: 24 }, (_, hour) => (
                      <div
                        key={hour}
                        className="h-12 border-t border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                      />
                    ))}
                    
                    {/* Current Time Indicator */}
                    {isSameDay(currentDate, today) && (
                      <div
                        className="absolute left-0 right-0 flex items-center z-20"
                        style={{
                          top: `${(today.getHours() + today.getMinutes() / 60) * 48}px`,
                        }}
                      >
                        <div className="w-3 h-3 bg-red-500 rounded-full -ml-1.5"></div>
                        <div className="flex-1 h-0.5 bg-red-500"></div>
                      </div>
                    )}
                    
                    {/* Events - Desktop */}
                    {getEventsForDay(currentDate).map((event, index) => {
                      const startTime = new Date(event.startTime);
                      const endTime = new Date(event.endTime);
                      const startHour = startTime.getHours();
                      const startMinute = startTime.getMinutes();
                      const duration = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60); // hours
                      
                      const topPosition = (startHour + startMinute / 60) * 48; // 48px per hour
                      const height = Math.max(duration * 48, 24); // minimum 24px height
                      
                      return (
                        <div
                          key={event.id}
                          className={`absolute left-2 right-2 ${getEventTypeColor(event.eventType)} text-white rounded-lg p-3 cursor-pointer hover:opacity-90 z-10 shadow-sm`}
                          style={{
                            top: `${topPosition}px`,
                            height: `${height}px`,
                            marginLeft: `${index * 12}px`, // offset multiple events
                            width: `calc(100% - ${index * 12}px - 16px)`
                          }}
                          onClick={() => handleEdit(event)}
                        >
                          <div className="font-semibold text-sm mb-1">
                            {event.title}
                          </div>
                          <div className="text-xs opacity-90 mb-1">
                            {format(startTime, "HH:mm")} - {format(endTime, "HH:mm")}
                          </div>
                          {event.location && (
                            <div className="text-xs opacity-80 flex items-center">
                              <MapPin className="w-3 h-3 mr-1" />
                              {event.location}
                            </div>
                          )}
                          {event.parishioner && (
                            <div className="text-xs opacity-80 flex items-center mt-1">
                              <User className="w-3 h-3 mr-1" />
                              {event.parishioner.name}
                            </div>
                          )}
                          {event.description && height > 80 && (
                            <div className="text-xs opacity-75 mt-2 line-clamp-2">
                              {event.description}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* No Events Message - Desktop */}
                    {getEventsForDay(currentDate).length === 0 && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center text-gray-400">
                          <CalendarIcon className="w-12 h-12 mx-auto mb-2" />
                          <p className="text-sm">この日は予定がありません</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile Layout */}
                <div className="lg:hidden">
                  {getEventsForDay(currentDate).length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <CalendarIcon className="w-12 h-12 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">予定がありません</h3>
                      <p className="text-sm">この日は予定がありません</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {getEventsForDay(currentDate)
                        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
                        .map((event) => {
                          const startTime = new Date(event.startTime);
                          const endTime = new Date(event.endTime);
                          
                          return (
                            <div
                              key={event.id}
                              className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                              onClick={() => handleEdit(event)}
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <div className={`w-3 h-3 rounded-full ${getEventTypeColor(event.eventType)}`}></div>
                                  <span className="font-medium text-gray-900">{event.title}</span>
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  {getEventTypeIcon(event.eventType)}
                                  <span className="ml-1">{getEventTypeLabel(event.eventType)}</span>
                                </Badge>
                              </div>
                              
                              <div className="space-y-2 text-sm text-gray-600">
                                <div className="flex items-center">
                                  <Clock className="w-4 h-4 mr-2" />
                                  {format(startTime, "HH:mm")} - {format(endTime, "HH:mm")}
                                </div>
                                
                                {event.location && (
                                  <div className="flex items-center">
                                    <MapPin className="w-4 h-4 mr-2" />
                                    {event.location}
                                  </div>
                                )}
                                
                                {event.parishioner && (
                                  <div className="flex items-center">
                                    <User className="w-4 h-4 mr-2" />
                                    {event.parishioner.name}
                                  </div>
                                )}
                                
                                {event.description && (
                                  <div className="mt-2 text-gray-500 text-xs">
                                    {event.description}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Events */}
        <Card>
          <CardHeader>
            <CardTitle>今後の予定</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-16 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            ) : events.filter(e => new Date(e.startTime) >= today).slice(0, 5).length === 0 ? (
              <div className="text-center py-8">
                <CalendarIcon className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">予定がありません</h3>
                <p className="text-gray-500 mb-4">新しい予定を作成してください</p>
                <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-temple-blue hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      最初の予定を作成
                    </Button>
                  </DialogTrigger>
                </Dialog>
              </div>
            ) : (
              <div className="space-y-4">
                {events
                  .filter(e => new Date(e.startTime) >= today)
                  .slice(0, 5)
                  .map((event) => (
                    <div key={event.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                      <div className="flex items-center space-x-4">
                        <div className={`w-3 h-8 ${getEventTypeColor(event.eventType)} rounded`}></div>
                        <div>
                          <h4 className="font-medium text-gray-900">{event.title}</h4>
                          <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                            <div className="flex items-center">
                              <Clock className="w-4 h-4 mr-1" />
                              {format(new Date(event.startTime), "M月d日(EEE) HH:mm", { locale: ja })}
                            </div>
                            {event.location && (
                              <div className="flex items-center">
                                <MapPin className="w-4 h-4 mr-1" />
                                {event.location}
                              </div>
                            )}
                            {event.parishioner && (
                              <div className="flex items-center">
                                <User className="w-4 h-4 mr-1" />
                                {event.parishioner.name}
                              </div>
                            )}
                          </div>
                          <Badge variant="outline" className="mt-2">
                            {getEventTypeIcon(event.eventType)}
                            <span className="ml-1">{getEventTypeLabel(event.eventType)}</span>
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(event)}>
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
                              <AlertDialogTitle>予定の削除</AlertDialogTitle>
                              <AlertDialogDescription>
                                「{event.title}」を削除してもよろしいですか？この操作は元に戻すことができません。
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>キャンセル</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteEventMutation.mutate(event.id)}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                削除
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}