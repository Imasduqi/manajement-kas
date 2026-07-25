"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import {
  Wallet,
  Coins,
  TrendingUp,
  Receipt,
  Users,
  FileSpreadsheet,
  User,
  Grid,
  X,
  ChevronRight,
} from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isLainnyaOpen, setIsLainnyaOpen] = useState(false);

  const mainNavItems = [
    { label: "Kas", href: "/admin/kas", icon: Coins },
    { label: "Dana Eksternal", href: "/admin/dana-eksternal", icon: TrendingUp },
    { label: "Pengeluaran", href: "/admin/pengeluaran", icon: Receipt },
  ];

  const sidebarNavItems = [
    ...mainNavItems,
    { label: "Manajemen Anggota", href: "/admin/anggota", icon: Users },
    { label: "Export Laporan", href: "/admin/laporan", icon: FileSpreadsheet },
    { label: "Profil Akun", href: "/admin/profil", icon: User },
  ];

  const lainnyaItems = [
    { label: "Anggota", href: "/admin/anggota", icon: Users, desc: "Kelola daftar anggota kas" },
    { label: "Laporan", href: "/admin/laporan", icon: FileSpreadsheet, desc: "Export laporan PDF / Excel" },
    { label: "Profil", href: "/admin/profil", icon: User, desc: "Info akun & ubah password" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Topbar Admin (Desktop & Mobile) */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DBEAFE] box-shadow-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/admin/kas" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-sm">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-[#1E293B] tracking-tight">
                Kasku
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#EFF6FF] text-[#2563EB] rounded-md border border-[#DBEAFE]">
                Admin
              </span>
            </div>
          </Link>

          {/* Topbar Profile & Actions (Right side) */}
          <div className="flex items-center gap-3">
            <Link
              href="/admin/profil"
              className={`flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border transition-colors ${
                pathname === "/admin/profil"
                  ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]"
                  : "bg-[#F8FAFC] border-[#DBEAFE] text-[#1E293B] hover:bg-[#EFF6FF]"
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#2563EB] text-white flex items-center justify-center text-xs font-semibold">
                A
              </div>
              <span className="hidden sm:inline text-xs font-semibold">
                Admin Panel
              </span>
            </Link>

            {/* Logout Button (Desktop View) */}
            <div className="hidden sm:block">
              <LogoutButton variant="ghost" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Admin Wrapper (Sidebar + Content) */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden md:block w-64 shrink-0">
          <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-4 sticky top-22">
            <div className="px-3 py-2 mb-2">
              <p className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
                Menu Utama
              </p>
            </div>

            <nav className="space-y-1">
              {sidebarNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[#2563EB] text-white shadow-sm"
                        : "text-[#1E293B] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-[#2563EB]"}`} />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 ${
                        isActive ? "text-white/70" : "text-[#CBD5E1]"
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="mt-6 pt-4 border-t border-[#DBEAFE]">
              <LogoutButton variant="secondary" className="w-full" />
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 pb-20 md:pb-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#DBEAFE] box-shadow-soft px-2 py-2">
        <div className="grid grid-cols-4 gap-1">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? "text-[#2563EB] bg-[#EFF6FF]"
                    : "text-[#64748B] hover:text-[#1E293B]"
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}

          {/* Button Lainnya */}
          <button
            onClick={() => setIsLainnyaOpen(true)}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-xs font-medium transition-colors ${
              isLainnyaOpen || ["/admin/anggota", "/admin/laporan", "/admin/profil"].includes(pathname)
                ? "text-[#2563EB] bg-[#EFF6FF]"
                : "text-[#64748B] hover:text-[#1E293B]"
            }`}
          >
            <Grid className="w-5 h-5 mb-0.5" />
            <span>Lainnya</span>
          </button>
        </div>
      </nav>

      {/* Mobile Sheet/Modal for "Lainnya" */}
      {isLainnyaOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-slate-900/40 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => setIsLainnyaOpen(false)}
          />
          <div className="relative bg-white rounded-t-2xl border-t border-[#DBEAFE] p-6 space-y-4 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#DBEAFE]">
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">
                  Menu Lainnya
                </h3>
                <p className="text-xs text-[#64748B]">
                  Akses fitur manajemen dan akun
                </p>
              </div>
              <button
                onClick={() => setIsLainnyaOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#64748B] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {lainnyaItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsLainnyaOpen(false)}
                    className={`flex items-center gap-3.5 p-3 rounded-xl border transition-colors ${
                      isActive
                        ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]"
                        : "bg-[#F8FAFC] border-[#DBEAFE] text-[#1E293B]"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isActive ? "bg-[#2563EB] text-white" : "bg-white text-[#2563EB] border border-[#DBEAFE]"
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{item.label}</div>
                      <div className="text-xs text-[#64748B]">{item.desc}</div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="pt-2">
              <LogoutButton variant="danger" className="w-full py-3" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
