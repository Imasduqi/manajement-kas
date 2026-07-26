"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  getMonday,
  addWeeks,
  addDays,
  formatDateIndonesian,
  formatRupiah,
} from "@/lib/utils/format";
import {
  Receipt,
  Plus,
  FolderPlus,
  Edit2,
  Loader2,
  X,
  AlertCircle,
  RefreshCw,
  Search,
  Calendar,
  DollarSign,
  FileText,
  Tag,
  PieChart,
} from "lucide-react";

interface Kategori {
  id: string;
  nama: string;
  created_at: string;
}

interface PengeluaranRecord {
  id: string;
  kategori_id: string;
  nominal: number;
  keterangan: string;
  tanggal: string;
  created_at: string;
  kategori_pengeluaran?: {
    nama: string;
  } | null;
}

interface CategoryRecap {
  kategori: Kategori;
  totalNominal: number;
  count: number;
}

export default function AdminPengeluaranPage() {
  const [kategoriList, setKategoriList] = useState<Kategori[]>([]);
  const [pengeluaranList, setPengeluaranList] = useState<PengeluaranRecord[]>(
    []
  );

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Current week for recap calculation (Monday to Sunday)
  const currentWeekMonday = getMonday();
  const currentWeekSunday = addWeeks(currentWeekMonday, 1);

  // Modal State Kategori (Tambah/Edit)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Kategori | null>(null);
  const [categoryNameInput, setCategoryNameInput] = useState("");
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [isSubmittingCategory, setIsSubmittingCategory] = useState(false);

  // Modal State Pengeluaran (Tambah)
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseKategoriId, setExpenseKategoriId] = useState("");
  const [expenseNominalInput, setExpenseNominalInput] = useState("");
  const [expenseTanggalInput, setExpenseTanggalInput] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [expenseKeteranganInput, setExpenseKeteranganInput] = useState("");
  const [expenseErrors, setExpenseErrors] = useState<{
    kategori_id?: string;
    nominal?: string;
    tanggal?: string;
    keterangan?: string;
    general?: string;
  }>({});
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);

  // Fetch Kategori & Pengeluaran
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);

    try {
      const supabase = createClient();

      // Query 1: Fetch Kategori Pengeluaran
      const { data: katData, error: katError } = await supabase
        .from("kategori_pengeluaran")
        .select("id, nama, created_at")
        .order("nama", { ascending: true });

      if (katError) throw katError;
      const categories = katData || [];
      setKategoriList(categories);

      // Set default selected category for modal if available
      if (categories.length > 0 && !expenseKategoriId) {
        setExpenseKategoriId(categories[0].id);
      }

      // Query 2: Fetch Pengeluaran (dengan JOIN kategori_pengeluaran)
      const { data: expData, error: expError } = await supabase
        .from("pengeluaran")
        .select(
          "id, kategori_id, nominal, keterangan, tanggal, created_at, kategori_pengeluaran(nama)"
        )
        .order("tanggal", { ascending: false });

      if (expError) throw expError;

      const formatted: PengeluaranRecord[] = (expData || []).map((item: any) => ({
        ...item,
        nominal: Number(item.nominal),
      }));

      setPengeluaranList(formatted);
    } catch (err: any) {
      setFetchError(err.message || "Gagal memuat data pengeluaran.");
    } finally {
      setIsLoading(false);
    }
  }, [expenseKategoriId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Compute Current Week Recap per Category
  const categoryRecaps: CategoryRecap[] = kategoriList.map((kat) => {
    const expensesInWeek = pengeluaranList.filter(
      (p) =>
        p.kategori_id === kat.id &&
        p.tanggal >= currentWeekMonday &&
        p.tanggal < currentWeekSunday
    );

    const total = expensesInWeek.reduce((sum, item) => sum + item.nominal, 0);

    return {
      kategori: kat,
      totalNominal: total,
      count: expensesInWeek.length,
    };
  });

  const totalExpenseInWeek = categoryRecaps.reduce(
    (sum, c) => sum + c.totalNominal,
    0
  );

  // Kategori Modal Handlers
  const handleOpenAddCategoryModal = () => {
    setEditingCategory(null);
    setCategoryNameInput("");
    setCategoryError(null);
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategoryModal = (kat: Kategori) => {
    setEditingCategory(kat);
    setCategoryNameInput(kat.nama);
    setCategoryError(null);
    setIsCategoryModalOpen(true);
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryNameInput.trim()) {
      setCategoryError("Nama kategori wajib diisi");
      return;
    }

    setCategoryError(null);
    setIsSubmittingCategory(true);

    try {
      const supabase = createClient();
      const namaTrimmed = categoryNameInput.trim();

      if (editingCategory) {
        // Edit Kategori
        const { error } = await supabase
          .from("kategori_pengeluaran")
          .update({ nama: namaTrimmed })
          .eq("id", editingCategory.id);

        if (error) {
          if (error.code === "23505") {
            throw new Error("Kategori dengan nama ini sudah ada");
          }
          throw error;
        }
      } else {
        // Tambah Kategori Baru
        const { error } = await supabase
          .from("kategori_pengeluaran")
          .insert({ nama: namaTrimmed });

        if (error) {
          if (error.code === "23505") {
            throw new Error("Kategori dengan nama ini sudah ada");
          }
          throw error;
        }
      }

      setIsCategoryModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setCategoryError(err.message || "Gagal menyimpan kategori.");
    } finally {
      setIsSubmittingCategory(false);
    }
  };

  // Pengeluaran Modal Handlers
  const handleOpenAddExpenseModal = () => {
    if (kategoriList.length === 0) {
      alert("Silakan buat minimal 1 kategori pengeluaran terlebih dahulu.");
      handleOpenAddCategoryModal();
      return;
    }

    setExpenseKategoriId(kategoriList[0].id);
    setExpenseNominalInput("");
    setExpenseTanggalInput(new Date().toISOString().split("T")[0]);
    setExpenseKeteranganInput("");
    setExpenseErrors({});
    setIsExpenseModalOpen(true);
  };

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: {
      kategori_id?: string;
      nominal?: string;
      tanggal?: string;
      keterangan?: string;
    } = {};

    if (!expenseKategoriId) {
      errors.kategori_id = "Kategori wajib dipilih";
    }

    const nominalNum = parseFloat(
      String(expenseNominalInput).replace(/\./g, "").replace(",", ".")
    );
    if (isNaN(nominalNum) || nominalNum <= 0) {
      errors.nominal = "Nominal harus lebih dari 0";
    }

    if (!expenseTanggalInput) {
      errors.tanggal = "Tanggal wajib diisi";
    }

    if (!expenseKeteranganInput.trim()) {
      errors.keterangan = "Keterangan wajib diisi";
    }

    if (Object.keys(errors).length > 0) {
      setExpenseErrors(errors);
      return;
    }

    setExpenseErrors({});
    setIsSubmittingExpense(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Sesi pengguna tidak ditemukan. Silakan login kembali.");
      }

      // Ensure user exists in public.admin table
      const { data: adminExists } = await supabase
        .from("admin")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (!adminExists) {
        await supabase.from("admin").upsert({
          id: user.id,
          email: user.email || "",
          nama_lengkap: user.user_metadata?.nama_lengkap || "Admin Kas",
          role: "Bendahara",
        });
      }

      const { error } = await supabase.from("pengeluaran").insert({
        kategori_id: expenseKategoriId,
        nominal: nominalNum,
        tanggal: expenseTanggalInput,
        keterangan: expenseKeteranganInput.trim(),
        input_oleh: user.id,
      });

      if (error) throw error;

      setIsExpenseModalOpen(false);
      await fetchData();
    } catch (err: any) {
      setExpenseErrors({
        general: err.message || "Gagal menyimpan pengeluaran.",
      });
    } finally {
      setIsSubmittingExpense(false);
    }
  };

  const filteredPengeluaran = pengeluaranList.filter(
    (p) =>
      p.keterangan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.kategori_pengeluaran?.nama || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Banner */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Pengeluaran & Kategori
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Kelola kategori dan catat transaksi pengeluaran kelompok
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={handleOpenAddCategoryModal}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white text-[#1E293B] border border-[#DBEAFE] hover:bg-[#F8FAFC] text-sm font-semibold rounded-xl transition-colors shrink-0"
          >
            <FolderPlus className="w-4 h-4 text-[#2563EB]" />
            <span>Kategori</span>
          </button>

          <button
            onClick={handleOpenAddExpenseModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pengeluaran</span>
          </button>
        </div>
      </div>

      {/* Section 1: Rekap Minggu Berjalan per Kategori (UC-007) */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DBEAFE]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E293B]">
            <PieChart className="w-4 h-4 text-[#2563EB]" />
            <span>Rekapitulasi Pengeluaran Minggu Ini</span>
            <span className="text-xs text-[#64748B] font-normal">
              ({formatDateIndonesian(currentWeekMonday)} s.d.{" "}
              {formatDateIndonesian(addDays(currentWeekMonday, 6))})
            </span>
          </div>
          <div className="text-sm font-bold text-[#EF4444]">
            Total: {formatRupiah(totalExpenseInWeek)}
          </div>
        </div>

        {kategoriList.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#64748B]">
            Belum ada kategori. Tambah kategori terlebih dahulu untuk melihat rekapitulasi.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {categoryRecaps.map((item) => (
              <div
                key={item.kategori.id}
                className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] space-y-1 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-[#1E293B]">
                    {item.kategori.nama}
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {item.count} transaksi minggu ini
                  </div>
                </div>
                <div className="text-sm font-bold text-[#991B1B]">
                  {formatRupiah(item.totalNominal)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Kelola Kategori Badges (UC-006) */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-3">
        <div className="flex items-center justify-between pb-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E293B]">
            <Tag className="w-4 h-4 text-[#2563EB]" />
            <span>Daftar Kategori Terdaftar ({kategoriList.length})</span>
          </div>

          <button
            onClick={handleOpenAddCategoryModal}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            + Tambah Kategori Baru
          </button>
        </div>

        {kategoriList.length === 0 ? (
          <div className="p-4 bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1D4ED8]">
            <span>
              ⚠️ Belum ada kategori pengeluaran terdaftar. Buat kategori terlebih dahulu!
            </span>
            <button
              onClick={handleOpenAddCategoryModal}
              className="px-3 py-1.5 bg-[#2563EB] text-white rounded-lg font-semibold hover:bg-[#1D4ED8] transition-colors shrink-0"
            >
              Buat Kategori
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {kategoriList.map((kat) => (
              <div
                key={kat.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#EFF6FF] text-[#1D4ED8] rounded-xl text-xs font-semibold border border-[#DBEAFE]"
              >
                <span>{kat.nama}</span>
                <button
                  onClick={() => handleOpenEditCategoryModal(kat)}
                  className="hover:text-[#2563EB] p-0.5 rounded transition-colors"
                  title="Edit Nama Kategori"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3: Daftar Riwayat Transaksi Pengeluaran */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6">
        {/* Search & Refresh */}
        {pengeluaranList.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
            <div className="relative w-full sm:w-72">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari keterangan / kategori..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-[#94A3B8]"
              />
            </div>

            <button
              onClick={fetchData}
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
            <p className="text-sm text-[#64748B]">Memuat riwayat pengeluaran...</p>
          </div>
        ) : fetchError ? (
          /* Error State */
          <div className="p-6 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-[#EF4444] mx-auto" />
            <div className="text-sm font-semibold text-[#991B1B]">{fetchError}</div>
            <button
              onClick={fetchData}
              className="px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : pengeluaranList.length === 0 ? (
          /* Empty State */
          <div className="py-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#F8FAFC] border border-[#DBEAFE] flex items-center justify-center mx-auto text-[#CBD5E1]">
              <Receipt className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#1E293B]">
                Belum ada data pengeluaran
              </h2>
              <p className="text-sm text-[#64748B] max-w-sm mx-auto">
                Catat pengeluaran kelompok seperti beli konsumsi, masak, atau keperluan kebersihan.
              </p>
            </div>
            <button
              onClick={handleOpenAddExpenseModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-xl hover:bg-[#1D4ED8] transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pengeluaran</span>
            </button>
          </div>
        ) : filteredPengeluaran.length === 0 ? (
          /* Search Empty State */
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#1E293B]">
              Data pengeluaran tidak ditemukan
            </p>
            <p className="text-xs text-[#64748B]">
              Tidak ada transaksi yang cocok dengan kata kunci &quot;{searchQuery}&quot;
            </p>
          </div>
        ) : (
          /* Table Pengeluaran */
          <div className="overflow-x-auto border border-[#DBEAFE] rounded-xl">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] border-b border-[#DBEAFE] text-[#1E293B] font-semibold">
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Keterangan</th>
                  <th className="py-3.5 px-4 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DBEAFE] bg-white">
                {filteredPengeluaran.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4 text-xs font-medium text-[#64748B] whitespace-nowrap">
                      {formatDateIndonesian(item.tanggal, true)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#1E293B]">
                      <span className="inline-block px-2.5 py-1 bg-[#FEE2E2] text-[#991B1B] rounded-lg text-xs font-semibold">
                        {item.kategori_pengeluaran?.nama || "Kategori"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#1E293B]">
                      {item.keterangan}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#EF4444]">
                      {formatRupiah(item.nominal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form Kategori (Tambah / Edit) */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => !isSubmittingCategory && setIsCategoryModalOpen(false)}
          />
          <div className="relative bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DBEAFE]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-[#1E293B]">
                  {editingCategory ? "Edit Nama Kategori" : "Tambah Kategori Baru"}
                </h3>
              </div>
              <button
                onClick={() => !isSubmittingCategory && setIsCategoryModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#64748B] hover:text-[#1E293B] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCategorySubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="namaKategori"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Nama Kategori <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="namaKategori"
                  type="text"
                  autoFocus
                  value={categoryNameInput}
                  onChange={(e) => {
                    setCategoryNameInput(e.target.value);
                    if (categoryError) setCategoryError(null);
                  }}
                  placeholder="misal: Masak, Konsumsi, Kebersihan"
                  className={`w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                    categoryError
                      ? "border-[#EF4444] focus:border-[#EF4444]"
                      : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                  }`}
                />
                {categoryError && (
                  <p className="text-xs text-[#EF4444] mt-1">{categoryError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DBEAFE]">
                <button
                  type="button"
                  disabled={isSubmittingCategory}
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-[#1E293B] bg-white border border-[#DBEAFE] rounded-xl hover:bg-[#F8FAFC] transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCategory}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  {isSubmittingCategory ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Kategori</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Form Tambah Pengeluaran */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => !isSubmittingExpense && setIsExpenseModalOpen(false)}
          />
          <div className="relative bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DBEAFE]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-[#1E293B]">
                  Tambah Pengeluaran
                </h3>
              </div>
              <button
                onClick={() => !isSubmittingExpense && setIsExpenseModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#64748B] hover:text-[#1E293B] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* General Error Banner */}
            {expenseErrors.general && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-center gap-2.5 text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                <span>{expenseErrors.general}</span>
              </div>
            )}

            <form onSubmit={handleExpenseSubmit} className="space-y-4" noValidate>
              {/* Kategori Dropdown */}
              <div>
                <label
                  htmlFor="kategoriSelect"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Pilih Kategori <span className="text-[#EF4444]">*</span>
                </label>
                <select
                  id="kategoriSelect"
                  value={expenseKategoriId}
                  onChange={(e) => {
                    setExpenseKategoriId(e.target.value);
                    if (expenseErrors.kategori_id)
                      setExpenseErrors((p) => ({ ...p, kategori_id: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors text-[#1E293B] font-medium ${
                    expenseErrors.kategori_id
                      ? "border-[#EF4444]"
                      : "border-[#DBEAFE] focus:border-[#2563EB]"
                  }`}
                >
                  {kategoriList.map((kat) => (
                    <option key={kat.id} value={kat.id}>
                      {kat.nama}
                    </option>
                  ))}
                </select>
                {expenseErrors.kategori_id && (
                  <p className="text-xs text-[#EF4444] mt-1">
                    {expenseErrors.kategori_id}
                  </p>
                )}
              </div>

              {/* Nominal */}
              <div>
                <label
                  htmlFor="nominal"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Nominal Pengeluaran (Rp) <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <input
                    id="nominal"
                    type="text"
                    inputMode="numeric"
                    value={expenseNominalInput}
                    onChange={(e) => {
                      setExpenseNominalInput(e.target.value);
                      if (expenseErrors.nominal)
                        setExpenseErrors((p) => ({ ...p, nominal: undefined }));
                    }}
                    placeholder="misal: 25000"
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                      expenseErrors.nominal
                        ? "border-[#EF4444] focus:border-[#EF4444]"
                        : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                    }`}
                  />
                </div>
                {expenseErrors.nominal && (
                  <p className="text-xs text-[#EF4444] mt-1">
                    {expenseErrors.nominal}
                  </p>
                )}
              </div>

              {/* Tanggal */}
              <div>
                <label
                  htmlFor="tanggal"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Tanggal Transaksi <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <input
                    id="tanggal"
                    type="date"
                    value={expenseTanggalInput}
                    onChange={(e) => {
                      setExpenseTanggalInput(e.target.value);
                      if (expenseErrors.tanggal)
                        setExpenseErrors((p) => ({ ...p, tanggal: undefined }));
                    }}
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors ${
                      expenseErrors.tanggal
                        ? "border-[#EF4444] focus:border-[#EF4444]"
                        : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                    }`}
                  />
                </div>
                {expenseErrors.tanggal && (
                  <p className="text-xs text-[#EF4444] mt-1">
                    {expenseErrors.tanggal}
                  </p>
                )}
              </div>

              {/* Keterangan */}
              <div>
                <label
                  htmlFor="keterangan"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Keterangan <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute top-3 left-3.5 text-[#94A3B8]">
                    <FileText className="w-4 h-4" />
                  </div>
                  <textarea
                    id="keterangan"
                    rows={2}
                    value={expenseKeteranganInput}
                    onChange={(e) => {
                      setExpenseKeteranganInput(e.target.value);
                      if (expenseErrors.keterangan)
                        setExpenseErrors((p) => ({ ...p, keterangan: undefined }));
                    }}
                    placeholder="misal: Beli sabun & alas lantai"
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                      expenseErrors.keterangan
                        ? "border-[#EF4444] focus:border-[#EF4444]"
                        : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                    }`}
                  />
                </div>
                {expenseErrors.keterangan && (
                  <p className="text-xs text-[#EF4444] mt-1">
                    {expenseErrors.keterangan}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DBEAFE]">
                <button
                  type="button"
                  disabled={isSubmittingExpense}
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-[#1E293B] bg-white border border-[#DBEAFE] rounded-xl hover:bg-[#F8FAFC] transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingExpense}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  {isSubmittingExpense ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Pengeluaran</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
