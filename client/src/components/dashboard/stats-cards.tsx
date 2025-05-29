import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Users, Book, UserRoundCheck } from "lucide-react";

interface StatsData {
  todayVisits: number;
  totalParishioners: number;
  memorialRecords: number;
  activeStaff: number;
}

export default function StatsCards() {
  const { data: stats, isLoading } = useQuery<StatsData>({
    queryKey: ["/api/dashboard/stats"],
  });

  const cards = [
    {
      title: "本日のお参り",
      value: stats?.todayVisits || 0,
      icon: Calendar,
      color: "blue",
      bgColor: "bg-blue-100",
      textColor: "text-temple-blue",
    },
    {
      title: "檀家総数",
      value: stats?.totalParishioners || 0,
      icon: Users,
      color: "green",
      bgColor: "bg-green-100",
      textColor: "text-temple-green",
    },
    {
      title: "過去帳記録数",
      value: stats?.memorialRecords || 0,
      icon: Book,
      color: "purple",
      bgColor: "bg-purple-100",
      textColor: "text-temple-purple",
    },
    {
      title: "寺務員数",
      value: stats?.activeStaff || 0,
      icon: UserRoundCheck,
      color: "red",
      bgColor: "bg-red-100",
      textColor: "text-temple-red",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6 mb-6 lg:mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-3 lg:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center">
                <div className="p-2 lg:p-3 rounded-lg bg-gray-200 w-8 h-8 lg:w-12 lg:h-12 mb-2 lg:mb-0"></div>
                <div className="lg:ml-4 flex-1">
                  <div className="h-3 lg:h-4 bg-gray-200 rounded mb-1 lg:mb-2"></div>
                  <div className="h-6 lg:h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6 mb-6 lg:mb-8">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title} className="border border-gray-200">
            <CardContent className="p-3 lg:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center">
                <div className={`p-2 lg:p-3 rounded-lg ${card.bgColor} mb-2 lg:mb-0`}>
                  <Icon className={`w-4 h-4 lg:w-5 lg:h-5 ${card.textColor}`} />
                </div>
                <div className="lg:ml-4">
                  <p className="text-xs lg:text-sm font-medium text-gray-600">{card.title}</p>
                  <p className="text-lg lg:text-2xl font-semibold text-gray-900">{card.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
