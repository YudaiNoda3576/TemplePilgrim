import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, LogOut, User, Phone, Mail, MapPin, Home } from "lucide-react";

interface ParishionerInfo {
  id: number;
  email: string;
  familyName: string;
  firstName: string;
  familyNameKana: string;
  firstNameKana: string;
}

export default function ParishionerDashboard() {
  const [, setLocation] = useLocation();
  const [parishionerInfo, setParishionerInfo] = useState<ParishionerInfo | null>(null);

  useEffect(() => {
    // Check if user is authenticated
    const token = localStorage.getItem("parishioner_token");
    const info = localStorage.getItem("parishioner_info");
    
    if (!token || !info) {
      setLocation("/parishioner/login");
      return;
    }

    try {
      setParishionerInfo(JSON.parse(info));
    } catch (error) {
      console.error("Failed to parse parishioner info:", error);
      setLocation("/parishioner/login");
    }
  }, [setLocation]);

  const handleLogout = () => {
    localStorage.removeItem("parishioner_token");
    localStorage.removeItem("parishioner_info");
    setLocation("/parishioner/login");
  };

  if (!parishionerInfo) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Home className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                  檀家ポータル
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {parishionerInfo.familyName} {parishionerInfo.firstName} 様
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              ログアウト
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            ようこそ、{parishionerInfo.familyName}様
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            檀家専用ページにアクセスいただき、ありがとうございます。
          </p>
        </div>

        {/* Profile Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                個人情報
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  お名前
                </label>
                <p className="text-lg font-medium">
                  {parishionerInfo.familyName} {parishionerInfo.firstName}
                </p>
                <p className="text-sm text-gray-500">
                  {parishionerInfo.familyNameKana} {parishionerInfo.firstNameKana}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  メールアドレス
                </label>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-400" />
                  {parishionerInfo.email}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>利用可能なサービス</CardTitle>
              <CardDescription>
                こちらから各種サービスにアクセスできます
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  disabled
                >
                  <Calendar className="w-6 h-6" />
                  <span className="text-sm">行事予定</span>
                  <Badge variant="secondary" className="text-xs">準備中</Badge>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  disabled
                >
                  <Clock className="w-6 h-6" />
                  <span className="text-sm">お参り履歴</span>
                  <Badge variant="secondary" className="text-xs">準備中</Badge>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  disabled
                >
                  <MapPin className="w-6 h-6" />
                  <span className="text-sm">住所変更</span>
                  <Badge variant="secondary" className="text-xs">準備中</Badge>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center justify-center gap-2"
                  disabled
                >
                  <Phone className="w-6 h-6" />
                  <span className="text-sm">お問い合わせ</span>
                  <Badge variant="secondary" className="text-xs">準備中</Badge>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>お知らせ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    檀家ポータルを開設いたしました
                  </p>
                  <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                    オンラインでの各種サービスをご利用いただけるようになりました。
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    システムの機能拡張予定
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    順次新しい機能を追加してまいります。
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>サポート</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                    ご不明な点がございましたら
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    お気軽に寺院までお問い合わせください。
                  </p>
                  <div className="space-y-2">
                    <p className="text-sm flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 dark:text-gray-400">
                        お電話でのお問い合わせ
                      </span>
                    </p>
                    <p className="text-sm flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 dark:text-gray-400">
                        メールでのお問い合わせ
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}