"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDateIndonesian } from "@/lib/utils/format";
import {
  Users,
  UserPlus,
  Trash2,
  AlertTriangle,
  Loader2,
  X,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";

interface Anggota {
  id: string;
  nama: string;
  created_at: string;
}

export default function AdminAnggotaPage() {
  const [anggotaList, setAnggotaList] = useState<Anggota[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal Tambah Anggota State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [namaInput, setNamaInput] = useState("");
  const [namaError, setNamaError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal Delete State
  const [deletingAnggota, setDeletingAnggota] = useState<Anggota | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAnggota = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("anggota")
        .select("id, nama, created_at")
        .order("nama", { ascending: true });

      if (error) throw error;
      setAnggotaList(data || []);
    } catch (err: any) {
      setFetchError(err.message || "Gagal memuat data anggota.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnggota();
  }, [fetchAnggota]);

  // Handle Tambah Anggota
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaInput.trim()) {
      setNamaError("Nama wajib diisi");
      return;
    }

    setNamaError(null);
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("anggota")
        .insert({ nama: namaInput.trim() });

      if (error) throw error;

      setNamaInput("");
      setIsAddModalOpen(false);
      await fetchAnggota();
    } catch (err: any) {
      setNamaError(err.message || "Gagal menambah anggota");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Hapus Anggota
  const handleDeleteConfirm = async () => {
    if (!deletingAnggota) return;

    setIsDeleting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("anggota")
        .delete()
        .eq("id", deletingAnggota.id);

      if (error) throw error;

      setDeletingAnggota(null);
      await fetchAnggota();
    } catch (err: any) {
      alert(`Gagal menghapus anggota: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredAnggota = anggotaList.filter((a) =>
    a.nama.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
                Manajemen Anggota
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] rounded-full border border-[#DBEAFE]">
                {anggotaList.length} Anggota
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Tambah, lihat, dan kelola anggota kelompok kas
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setNamaInput("");
            setNamaError(null);
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors shadow-sm shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Anggota</span>
        </button>
      </div>

      {/* Main Content Card */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6">
        {/* Search & Action Bar */}
        {anggotaList.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
            <div className="relative w-full sm:w-72">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama anggota..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-[#94A3B8]"
              />
            </div>

            <button
              onClick={fetchAnggota}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#64748B] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:text-[#2563EB] rounded-lg border border-[#DBEAFE] transition-colors self-end sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="py-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin mx-auto" />
            <p className="text-sm text-[#64748B]">Memuat data anggota...</p>
          </div>
        ) : fetchError ? (
          /* Error State */
          <div className="p-6 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-[#EF4444] mx-auto" />
            <div className="text-sm font-semibold text-[#991B1B]">{fetchError}</div>
            <button
              onClick={fetchAnggota}
              className="px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : anggotaList.length === 0 ? (
          /* Empty State (Design System Compliant) */
          <div className="py-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#F8FAFC] border border-[#DBEAFE] flex items-center justify-center mx-auto text-[#CBD5E1]">
              <Users className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#1E293B]">
                Belum ada data anggota
              </h2>
              <p className="text-sm text-[#64748B] max-w-sm mx-auto">
                Tambahkan anggota pertama untuk mulai melakukan pencatatan kas mingguan.
              </p>
            </div>
            <button
              onClick={() => {
                setNamaInput("");
                setNamaError(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-xl hover:bg-[#1D4ED8] transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Anggota Pertama</span>
            </button>
          </div>
        ) : filteredAnggota.length === 0 ? (
          /* Search Empty State */
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#1E293B]">
              Anggota tidak ditemukan
            </p>
            <p className="text-xs text-[#64748B]">
              Tidak ada anggota dengan kata kunci &quot;{searchQuery}&quot;
            </p>
          </div>
        ) : (
          /* Table Daftar Anggota */
          <div className="overflow-x-auto border border-[#DBEAFE] rounded-xl">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] border-b border-[#DBEAFE] text-[#1E293B] font-semibold">
                  <th className="py-3.5 px-4 w-12 text-center">No</th>
                  <th className="py-3.5 px-4">Nama Anggota</th>
                  <th className="py-3.5 px-4 hidden sm:table-cell">Tanggal Ditambahkan</th>
                  <th className="py-3.5 px-4 text-right w-24">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DBEAFE] bg-white">
                {filteredAnggota.map((anggota, index) => (
                  <tr
                    key={anggota.id}
                    className="hover:bg-[#F8FAFC] transition-colors"
                  >
                    <td className="py-3.5 px-4 text-center text-[#64748B] text-xs">
                      {index + 1}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#1E293B]">
                      {anggota.nama}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64748B] hidden sm:table-cell">
                      {formatDateIndonesian(anggota.created_at.split("T")[0])}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setDeletingAnggota(anggota)}
                        title={`Hapus ${anggota.nama}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#EF4444] hover:bg-[#FEE2E2] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form Tambah Anggota */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => !isSubmitting && setIsAddModalOpen(false)}
          />
          <div className="relative bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DBEAFE]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-[#1E293B]">
                  Tambah Anggota Baru
                </h3>
              </div>
              <button
                onClick={() => !isSubmitting && setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#64748B] hover:text-[#1E293B] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="nama"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Nama Anggota <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="nama"
                  type="text"
                  autoFocus
                  value={namaInput}
                  onChange={(e) => {
                    setNamaInput(e.target.value);
                    if (namaError) setNamaError(null);
                  }}
                  placeholder="Masukkan nama lengkap anggota"
                  className={`w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                    namaError
                      ? "border-[#EF4444] focus:border-[#EF4444]"
                      : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                  }`}
                />
                {namaError && (
                  <p className="text-xs text-[#EF4444] mt-1">{namaError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DBEAFE]">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-[#1E293B] bg-white border border-[#DBEAFE] rounded-xl hover:bg-[#F8FAFC] transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Anggota</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Dialog Konfirmasi Hapus (Cascade Warning) */}
      {deletingAnggota && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => !isDeleting && setDeletingAnggota(null)}
          />
          <div className="relative bg-white border border-[#FECACA] rounded-xl box-shadow-soft max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] text-[#EF4444] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#1E293B]">
                  Hapus Anggota &quot;{deletingAnggota.nama}&quot;?
                </h3>
                <p className="text-xs text-[#991B1B] bg-[#FEF2F2] p-2.5 rounded-lg border border-[#FECACA] font-medium leading-relaxed">
                  ⚠️ Peringatan: Penghapusan anggota ini akan menghapus seluruh data riwayat kas miliknya secara permanen dan tidak dapat dikembalikan!
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DBEAFE]">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingAnggota(null)}
                className="px-4 py-2.5 text-sm font-semibold text-[#1E293B] bg-white border border-[#DBEAFE] rounded-xl hover:bg-[#F8FAFC] transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Ya, Hapus Permanen</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
