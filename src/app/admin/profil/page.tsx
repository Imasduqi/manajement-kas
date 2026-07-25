"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import LogoutButton from "@/components/LogoutButton";
import {
  User,
  Shield,
  KeyRound,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface AdminProfile {
  id: string;
  nama_lengkap: string;
  email: string;
  role: string;
}

export default function AdminProfilPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  // Form Change Password State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
    general?: string;
  }>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setIsLoadingProfile(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: adminData } = await supabase
          .from("admin")
          .select("id, nama_lengkap, email, role")
          .eq("id", user.id)
          .maybeSingle();

        if (adminData) {
          setProfile(adminData);
        } else {
          setProfile({
            id: user.id,
            nama_lengkap: user.user_metadata?.nama_lengkap || "Admin Kas",
            email: user.email || "",
            role: "Bendahara / Ketua",
          });
        }
      }
    } catch {
      // Ignore errors for display
    } finally {
      setIsLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessToast(null);

    const newErrors: { newPassword?: string; confirmPassword?: string } = {};

    if (!newPassword) {
      newErrors.newPassword = "Password baru wajib diisi";
    } else if (newPassword.length < 8) {
      newErrors.newPassword = "Password minimal 8 karakter";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Konfirmasi password wajib diisi";
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = "Konfirmasi password tidak cocok";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setNewPassword("");
      setConfirmPassword("");
      setSuccessToast("Password berhasil diubah");

      setTimeout(() => {
        setSuccessToast(null);
      }, 5000);
    } catch (err: any) {
      setErrors({
        general: err.message || "Gagal mengubah password. Silakan coba lagi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header Banner */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8">
        <div className="flex items-center gap-3.5 mb-2">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Profil Akun & Pengaturan
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Kelola informasi akun dan ganti password keamanan admin
            </p>
          </div>
        </div>
      </div>

      {/* Account Profile Card (Read-Only Info) */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-[#DBEAFE] pb-3">
          <h2 className="text-base font-bold text-[#1E293B]">
            Informasi Akun Admin
          </h2>
          <span className="px-2.5 py-1 text-xs font-semibold bg-[#D1FAE5] text-[#065F46] rounded-full">
            Sesi Aktif
          </span>
        </div>

        {isLoadingProfile ? (
          <div className="py-6 text-center">
            <Loader2 className="w-6 h-6 text-[#2563EB] animate-spin mx-auto" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] flex items-start gap-3">
              <User className="w-5 h-5 text-[#2563EB] mt-0.5" />
              <div>
                <div className="text-xs font-medium text-[#64748B]">Nama Lengkap</div>
                <div className="text-sm font-semibold text-[#1E293B] mt-0.5">
                  {profile?.nama_lengkap || "Bendahara / Ketua"}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#2563EB] mt-0.5" />
              <div>
                <div className="text-xs font-medium text-[#64748B]">Email Admin</div>
                <div className="text-sm font-semibold text-[#1E293B] mt-0.5">
                  {profile?.email || "-"}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] flex items-start gap-3 sm:col-span-2">
              <Shield className="w-5 h-5 text-[#2563EB] mt-0.5" />
              <div>
                <div className="text-xs font-medium text-[#64748B]">Hak Akses / Role</div>
                <div className="text-sm font-semibold text-[#1E293B] mt-0.5">
                  {profile?.role || "Bendahara / Ketua"}{" "}
                  <span className="text-xs text-[#64748B] font-normal">
                    (Akses penuh kelola kas, pengeluaran & laporan)
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Form Ganti Password (UC-009) */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-6">
        <div className="flex items-center gap-2.5 border-b border-[#DBEAFE] pb-3">
          <KeyRound className="w-5 h-5 text-[#2563EB]" />
          <div>
            <h2 className="text-base font-bold text-[#1E293B]">
              Ganti Password Akun
            </h2>
            <p className="text-xs text-[#64748B]">
              Perbarui password login untuk keamanan akun admin
            </p>
          </div>
        </div>

        {/* Success Toast Banner */}
        {successToast && (
          <div className="p-4 bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl flex items-center gap-3 text-sm text-[#1D4ED8] font-semibold animate-in fade-in duration-200">
            <CheckCircle2 className="w-5 h-5 text-[#2563EB] shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* General Error Banner */}
        {errors.general && (
          <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-center gap-3 text-sm text-[#991B1B] font-medium">
            <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
            <span>{errors.general}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
          {/* Field Password Baru */}
          <div>
            <label
              htmlFor="newPassword"
              className="block text-xs font-semibold text-[#1E293B] mb-1.5"
            >
              Password Baru <span className="text-[#EF4444]">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errors.newPassword)
                    setErrors((p) => ({ ...p, newPassword: undefined }));
                }}
                placeholder="Minimal 8 karakter"
                className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                  errors.newPassword
                    ? "border-[#EF4444] focus:border-[#EF4444]"
                    : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                }`}
              />
            </div>
            {errors.newPassword && (
              <p className="text-xs text-[#EF4444] mt-1">{errors.newPassword}</p>
            )}
          </div>

          {/* Field Konfirmasi Password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-semibold text-[#1E293B] mb-1.5"
            >
              Konfirmasi Password Baru <span className="text-[#EF4444]">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword)
                    setErrors((p) => ({ ...p, confirmPassword: undefined }));
                }}
                placeholder="Ulangi password baru"
                className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                  errors.confirmPassword
                    ? "border-[#EF4444] focus:border-[#EF4444]"
                    : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                }`}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-[#EF4444] mt-1">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Simpan Password Baru</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Section Logout (UC-002) */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#1E293B]">Akhiri Sesi Login</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Keluar dari aplikasi dan kembali ke dashboard publik.
          </p>
        </div>

        <LogoutButton variant="danger" className="w-full sm:w-auto px-5 py-2.5" />
      </div>
    </div>
  );
}
