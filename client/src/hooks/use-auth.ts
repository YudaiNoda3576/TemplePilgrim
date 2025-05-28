import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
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

  const { data: user, isLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    enabled: !!token,
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      const res = await apiRequest("POST", "/api/auth/login", credentials);
      return res.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("temple_auth_token", data.token);
      setToken(data.token);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const logout = () => {
    localStorage.removeItem("temple_auth_token");
    setToken(null);
    queryClient.clear();
  };

  const isAuthenticated = !!token && !!user;
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (token) {
      // Set up axios interceptor for authenticated requests
      const originalFetch = window.fetch;
      window.fetch = function (input, init) {
        const headers = {
          ...((init?.headers as Record<string, string>) || {}),
          Authorization: `Bearer ${token}`,
        };
        return originalFetch(input, { ...init, headers });
      };
    }
  }, [token]);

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
