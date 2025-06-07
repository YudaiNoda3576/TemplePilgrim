import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface User {
  id: number;
  lastName: string;
  firstName: string;
  email: string;
  role?: string;
}

interface LoginCredentials {
  email: string;
  password: string;
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("temple_auth_token")
  );
  const queryClient = useQueryClient();

  const { data: user, isLoading, refetch } = useQuery({
    queryKey: ["/api/auth/me"],
    enabled: !!token,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      const res = await apiRequest("POST", "/api/auth/login", credentials);
      return res.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("temple_auth_token", data.token);
      setToken(data.token);
      // Clear all queries and refetch
      queryClient.clear();
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const logout = () => {
    localStorage.removeItem("temple_auth_token");
    setToken(null);
    queryClient.clear();
    // Force a page reload to ensure clean state
    window.location.reload();
  };

  const isAuthenticated = !!token && !!user;
  const isAdmin = (user as User)?.role === "admin";



  return {
    user,
    isAuthenticated,
    isAdmin,
    isLoading,
    login: loginMutation.mutate,
    logout,
    isLoginPending: loginMutation.isPending,
    loginError: loginMutation.error,
  };
}
