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
      title: "Today's Visits",
      value: stats?.todayVisits || 0,
      icon: Calendar,
      color: "blue",
      bgColor: "bg-blue-100",
      textColor: "text-temple-blue",
    },
    {
      title: "Total Parishioners",
      value: stats?.totalParishioners || 0,
      icon: Users,
      color: "green",
      bgColor: "bg-green-100",
      textColor: "text-temple-green",
    },
    {
      title: "Memorial Records",
      value: stats?.memorialRecords || 0,
      icon: Book,
      color: "purple",
      bgColor: "bg-purple-100",
      textColor: "text-temple-purple",
    },
    {
      title: "Active Staff",
      value: stats?.activeStaff || 0,
      icon: UserRoundCheck,
      color: "red",
      bgColor: "bg-red-100",
      textColor: "text-temple-red",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-lg bg-gray-200 w-12 h-12"></div>
                <div className="ml-4 flex-1">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title} className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className={`p-3 rounded-lg ${card.bgColor}`}>
                  <Icon className={`text-xl ${card.textColor}`} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{card.title}</p>
                  <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
