"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogOut, Loader2 } from "lucide-react";

export default function LogoutButton({
  className = "",
  variant = "ghost",
  showText = true,
}: {
  className?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  showText?: boolean;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } catch {
      setIsLoading(false);
    }
  };

  const getVariantStyle = () => {
    switch (variant) {
      case "danger":
        return "bg-[#EF4444] text-white hover:bg-[#DC2626]";
      case "secondary":
        return "bg-white text-[#1E293B] border border-[#DBEAFE] hover:bg-[#F8FAFC]";
      case "primary":
        return "bg-[#2563EB] text-white hover:bg-[#1D4ED8]";
      case "ghost":
      default:
        return "text-[#EF4444] hover:bg-[#FEE2E2] hover:text-[#991B1B]";
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={isLoading}
      title="Keluar"
      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl transition-colors disabled:opacity-50 ${getVariantStyle()} ${className}`}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <LogOut className="w-4 h-4" />
      )}
      {showText && <span>Keluar</span>}
    </button>
  );
}
