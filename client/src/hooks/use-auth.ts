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
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Initialize authentication state on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem("temple_auth_token");
        if (!storedToken) {
          setIsLoading(false);
          return;
        }

        // Validate token by fetching user data
        const response = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${storedToken}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          setToken(storedToken);
        } else {
          // Token is invalid, clear it
          localStorage.removeItem("temple_auth_token");
        }
      } catch (error) {
        console.error("Auth initialization error:", error);
        localStorage.removeItem("temple_auth_token");
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      const res = await apiRequest("POST", "/api/auth/login", credentials);
      return res.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("temple_auth_token", data.token);
      setToken(data.token);
      setUser(data.user);
      queryClient.clear();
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
