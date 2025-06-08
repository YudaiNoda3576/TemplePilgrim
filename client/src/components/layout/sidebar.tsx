import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import {
  Home,
  Calendar,
  Users,
  Book,
  UserRoundCheck,
  Settings,
  LogOut,
  Building,
  Menu,
  X,
  Clock,
} from "lucide-react";

export default function Sidebar() {
  const [location] = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigation = [
    { name: "ダッシュボード", href: "/", icon: Home },
    { name: "予定管理", href: "/calendar", icon: Calendar },
    { name: "お参り記録", href: "/visits", icon: Clock },
    { name: "檀家管理", href: "/parishioners", icon: Users },
    { name: "過去帳", href: "/memorial", icon: Book },
  ];

  const adminNavigation = [
    { name: "寺務員管理", href: "/staff", icon: UserRoundCheck },
    { name: "設定", href: "/settings", icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location === "/";
    return location.startsWith(href);
  };

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-temple-blue rounded flex items-center justify-center">
              <Building className="w-3 h-3 text-white" />
            </div>
            <h1 className="text-base font-semibold text-gray-900">寺院管理</h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2"
          >
            <Menu className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      {/* Mobile Sidebar */}
      <div className={`lg:hidden fixed left-0 top-0 bottom-0 w-64 bg-white shadow-lg border-r border-gray-200 z-50 transform transition-transform duration-300 ease-in-out ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-temple-blue rounded flex items-center justify-center">
              <Building className="w-3 h-3 text-white" />
            </div>
            <h1 className="text-base font-semibold text-gray-900">寺院管理</h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMobileMenuOpen(false)}
            className="p-2"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Mobile User Info */}
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-temple-blue rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-medium">
                {user ? `${user.lastName?.[0] || ''}${user.firstName?.[0] || ''}` || "U" : "U"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() || "ユーザー" : "ユーザー"}
              </p>
              <p className="text-xs text-gray-500 capitalize">{user?.role || "役職"}</p>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav className="mt-3 px-3">
          <div className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.name} href={item.href}>
                  <Button
                    variant={isActive(item.href) ? "default" : "ghost"}
                    className={`w-full justify-start ${
                      isActive(item.href)
                        ? "bg-temple-blue text-white"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className="w-4 h-4 mr-3" />
                    {item.name}
                  </Button>
                </Link>
              );
            })}
          </div>

          {/* Mobile Admin Section */}
          {isAdmin && (
            <div className="pt-3 mt-3 border-t border-gray-200">
              <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                管理機能
              </p>
              <div className="mt-2 space-y-1">
                {adminNavigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.name} href={item.href}>
                      <Button
                        variant={isActive(item.href) ? "default" : "ghost"}
                        className={`w-full justify-start ${
                          isActive(item.href)
                            ? "bg-temple-blue text-white"
                            : "text-gray-700 hover:bg-gray-100"
                        }`}
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        <Icon className="w-4 h-4 mr-3" />
                        {item.name}
                      </Button>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        {/* Mobile Logout */}
        <div className="absolute bottom-0 w-64 p-3 border-t border-gray-200">
          <Button
            variant="ghost"
            className="w-full justify-start text-gray-700 hover:bg-gray-100"
            onClick={() => {
              logout();
              setIsMobileMenuOpen(false);
            }}
          >
            <LogOut className="w-4 h-4 mr-3" />
            サインアウト
          </Button>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block fixed left-0 top-0 bottom-0 w-64 bg-white shadow-lg border-r border-gray-200 z-40">
        {/* Header */}
        <div className="flex items-center px-6 py-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-temple-blue rounded-lg flex items-center justify-center">
              <Building className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg font-semibold text-gray-900">寺院管理</h1>
          </div>
        </div>

        {/* User Info */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-temple-blue rounded-full flex items-center justify-center">
              <span className="text-white font-medium">
                {user ? `${user.lastName?.[0] || ''}${user.firstName?.[0] || ''}` || "U" : "U"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() || "ユーザー" : "ユーザー"}
              </p>
              <p className="text-xs text-gray-500 capitalize">{user?.role || "役職"}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-4 px-3">
          <div className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.name} href={item.href}>
                  <Button
                    variant={isActive(item.href) ? "default" : "ghost"}
                    className={`w-full justify-start ${
                      isActive(item.href)
                        ? "bg-temple-blue text-white"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="w-5 h-5 mr-3" />
                    {item.name}
                  </Button>
                </Link>
              );
            })}
          </div>

          {/* Admin Section */}
          {isAdmin && (
            <div className="pt-4 mt-4 border-t border-gray-200">
              <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                管理機能
              </p>
              <div className="mt-2 space-y-1">
                {adminNavigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.name} href={item.href}>
                      <Button
                        variant={isActive(item.href) ? "default" : "ghost"}
                        className={`w-full justify-start ${
                          isActive(item.href)
                            ? "bg-temple-blue text-white"
                            : "text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        <Icon className="w-5 h-5 mr-3" />
                        {item.name}
                      </Button>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        {/* Logout */}
        <div className="absolute bottom-0 w-64 p-4 border-t border-gray-200">
          <Button
            variant="ghost"
            className="w-full justify-start text-gray-700 hover:bg-gray-100"
            onClick={logout}
          >
            <LogOut className="w-5 h-5 mr-3" />
            サインアウト
          </Button>
        </div>
      </div>
    </>
  );
}