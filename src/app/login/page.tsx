"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AlertCircle, Wallet, Lock, Mail, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const newErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      newErrors.email = "Field ini wajib diisi";
    }
    if (!password) {
      newErrors.password = "Field ini wajib diisi";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          setAuthError("Email atau password salah");
        } else {
          setAuthError(error.message || "Email atau password salah");
        }
        setIsLoading(false);
        return;
      }

      router.push("/admin/kas");
      router.refresh();
    } catch {
      setAuthError("Terjadi kesalahan sistem. Silakan coba lagi.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header / Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#2563EB] text-white mb-3 shadow-md">
            <Wallet className="w-7 h-7" />
          </div>
          <h1 className="text-[28px] font-bold text-[#1E293B] tracking-tight">
            Kasku Admin
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Masuk untuk mengelola kas, dana eksternal, dan pengeluaran
          </p>
        </div>

        {/* Card Form */}
        <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8">
          {/* General Error Banner */}
          {authError && (
            <div className="mb-6 p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-center gap-3 text-sm text-[#991B1B]">
              <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Field Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-[#1E293B] mb-1.5"
              >
                Email Admin
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="bendahara@example.com"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                    errors.email
                      ? "border-[#EF4444] focus:border-[#EF4444]"
                      : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-[#EF4444] mt-1">{errors.email}</p>
              )}
            </div>

            {/* Field Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-[#1E293B] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                    errors.password
                      ? "border-[#EF4444] focus:border-[#EF4444]"
                      : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                  }`}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-[#EF4444] mt-1">{errors.password}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3 px-5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-sm mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Masuk</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
