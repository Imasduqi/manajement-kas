"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet, LogIn } from "lucide-react";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const navItems = [
    { label: "Beranda", href: "/" },
    { label: "Riwayat Kas", href: "/riwayat-kas" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Topbar Publik */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DBEAFE] box-shadow-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-sm group-hover:bg-[#1D4ED8] transition-colors">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-[#1E293B] tracking-tight">
              Kasku
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 text-sm font-medium rounded-xl transition-colors ${
                    isActive
                      ? "bg-[#EFF6FF] text-[#2563EB]"
                      : "text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="h-5 w-px bg-[#DBEAFE] mx-1 sm:mx-2" />

            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-xl transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:inline">Login Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#DBEAFE] py-6 text-center text-xs text-[#64748B]">
        <div className="max-w-7xl mx-auto px-4">
          <p>© {new Date().getFullYear()} Kasku — Transparansi Pencatatan Kas Kelompok</p>
        </div>
      </footer>
    </div>
  );
}
