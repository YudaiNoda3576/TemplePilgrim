import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import TempleRegistrationForm from "@/components/auth/temple-registration-form";
import UserRegistrationForm from "@/components/auth/user-registration-form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import type { TempleRegistration, UserRegistration } from "@shared/schema";

type RegistrationStep = "temple" | "user";

interface RegistrationData {
  temple: TempleRegistration | null;
  user: UserRegistration | null;
}

export default function Register() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<RegistrationStep>("temple");
  const [registrationData, setRegistrationData] = useState<RegistrationData>({
    temple: null,
    user: null,
  });
  const { toast } = useToast();

  const registerMutation = useMutation({
    mutationFn: async (data: { temple: TempleRegistration; user: UserRegistration }) => {
      return await apiRequest("POST", "/api/auth/register", data);
    },
    onSuccess: () => {
      toast({
        title: "登録完了",
        description: "アカウントが正常に作成されました。ログインしてください。",
      });
      setLocation("/login");
    },
    onError: (error: any) => {
      toast({
        title: "登録に失敗しました",
        description: error.message || "登録中にエラーが発生しました",
        variant: "destructive",
      });
    },
  });

  const handleTempleNext = (data: TempleRegistration) => {
    setRegistrationData((prev) => ({ ...prev, temple: data }));
    setStep("user");
  };

  const handleUserSubmit = (data: UserRegistration) => {
    if (registrationData.temple) {
      registerMutation.mutate({
        temple: registrationData.temple,
        user: data,
      });
    }
  };

  const handleBack = () => {
    if (step === "user") {
      setStep("temple");
    } else {
      setLocation("/login");
    }
  };

  if (step === "temple") {
    return (
      <TempleRegistrationForm
        onNext={handleTempleNext}
        onBack={handleBack}
        initialData={registrationData.temple || undefined}
      />
    );
  }

  return (
    <UserRegistrationForm
      onSubmit={handleUserSubmit}
      onBack={handleBack}
      isLoading={registerMutation.isPending}
      initialData={registrationData.user || undefined}
    />
  );
}