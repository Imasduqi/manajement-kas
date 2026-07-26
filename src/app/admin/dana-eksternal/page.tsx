"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDateIndonesian, formatRupiah } from "@/lib/utils/format";
import {
  TrendingUp,
  Plus,
  Loader2,
  X,
  AlertCircle,
  RefreshCw,
  Search,
  Calendar,
  DollarSign,
  FileText,
  Building,
} from "lucide-react";

interface DanaEksternal {
  id: string;
  sumber: string;
  nominal: number;
  tanggal: string;
  keterangan: string | null;
  created_at: string;
}

export default function AdminDanaEksternalPage() {
  const [danaList, setDanaList] = useState<DanaEksternal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [sumberInput, setSumberInput] = useState("");
  const [nominalInput, setNominalInput] = useState("");
  const [tanggalInput, setTanggalInput] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [keteranganInput, setKeteranganInput] = useState("");

  const [formErrors, setFormErrors] = useState<{
    sumber?: string;
    nominal?: string;
    tanggal?: string;
    general?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDanaEksternal = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("dana_eksternal")
        .select("id, sumber, nominal, tanggal, keterangan, created_at")
        .order("tanggal", { ascending: false });

      if (error) throw error;

      const formatted = (data || []).map((item) => ({
        ...item,
        nominal: Number(item.nominal),
      }));

      setDanaList(formatted);
    } catch (err: any) {
      setFetchError(err.message || "Gagal memuat data dana eksternal.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDanaEksternal();
  }, [fetchDanaEksternal]);

  const handleOpenAddModal = () => {
    setSumberInput("");
    setNominalInput("");
    setTanggalInput(new Date().toISOString().split("T")[0]);
    setKeteranganInput("");
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { sumber?: string; nominal?: string; tanggal?: string } = {};

    if (!sumberInput.trim()) {
      errors.sumber = "Sumber wajib diisi";
    }

    const nominalNum = parseFloat(
      String(nominalInput).replace(/\./g, "").replace(",", ".")
    );
    if (isNaN(nominalNum) || nominalNum <= 0) {
      errors.nominal = "Nominal harus lebih dari 0";
    }

    if (!tanggalInput) {
      errors.tanggal = "Tanggal wajib diisi";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);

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

      const { error } = await supabase.from("dana_eksternal").insert({
        sumber: sumberInput.trim(),
        nominal: nominalNum,
        tanggal: tanggalInput,
        keterangan: keteranganInput.trim() || null,
        input_oleh: user.id,
      });

      if (error) throw error;

      setIsAddModalOpen(false);
      await fetchDanaEksternal();
    } catch (err: any) {
      setFormErrors({ general: err.message || "Gagal menyimpan dana eksternal." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredDana = danaList.filter(
    (d) =>
      d.sumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.keterangan || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalDanaNominal = danaList.reduce((sum, d) => sum + d.nominal, 0);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Banner */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Dana Eksternal
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Catat pendanaan atau donasi dari luar kas anggota kelompok
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-[#64748B]">Total Dana Terpenuhi</div>
            <div className="text-lg font-bold text-[#10B981]">
              {formatRupiah(totalDanaNominal)}
            </div>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Dana</span>
          </button>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6">
        {/* Search & Refresh */}
        {danaList.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
            <div className="relative w-full sm:w-72">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari sumber / keterangan..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-[#94A3B8]"
              />
            </div>

            <button
              onClick={fetchDanaEksternal}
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
            <p className="text-sm text-[#64748B]">Memuat data dana eksternal...</p>
          </div>
        ) : fetchError ? (
          /* Error State */
          <div className="p-6 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-[#EF4444] mx-auto" />
            <div className="text-sm font-semibold text-[#991B1B]">{fetchError}</div>
            <button
              onClick={fetchDanaEksternal}
              className="px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : danaList.length === 0 ? (
          /* Empty State (Design System Compliant) */
          <div className="py-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#F8FAFC] border border-[#DBEAFE] flex items-center justify-center mx-auto text-[#CBD5E1]">
              <TrendingUp className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#1E293B]">
                Belum ada data dana eksternal
              </h2>
              <p className="text-sm text-[#64748B] max-w-sm mx-auto">
                Catat donasi atau bantuan dana luar agar keuangan kelompok tercatat transparan.
              </p>
            </div>
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-xl hover:bg-[#1D4ED8] transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Dana Eksternal</span>
            </button>
          </div>
        ) : filteredDana.length === 0 ? (
          /* Filter Search Empty */
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#1E293B]">
              Data tidak ditemukan
            </p>
            <p className="text-xs text-[#64748B]">
              Tidak ada record yang cocok dengan kata kunci &quot;{searchQuery}&quot;
            </p>
          </div>
        ) : (
          /* Table Dana Eksternal */
          <div className="overflow-x-auto border border-[#DBEAFE] rounded-xl">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] border-b border-[#DBEAFE] text-[#1E293B] font-semibold">
                  <th className="py-3.5 px-4">Tanggal Terima</th>
                  <th className="py-3.5 px-4">Sumber Dana</th>
                  <th className="py-3.5 px-4">Nominal</th>
                  <th className="py-3.5 px-4 hidden sm:table-cell">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DBEAFE] bg-white">
                {filteredDana.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4 text-xs font-medium text-[#64748B] whitespace-nowrap">
                      {formatDateIndonesian(item.tanggal, true)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#1E293B]">
                      {item.sumber}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#10B981]">
                      {formatRupiah(item.nominal)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64748B] hidden sm:table-cell">
                      {item.keterangan || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form Tambah Dana Eksternal */}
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
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-[#1E293B]">
                  Tambah Dana Eksternal
                </h3>
              </div>
              <button
                onClick={() => !isSubmitting && setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#64748B] hover:text-[#1E293B] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form General Error */}
            {formErrors.general && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-center gap-2.5 text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                <span>{formErrors.general}</span>
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4" noValidate>
              {/* Sumber Dana */}
              <div>
                <label
                  htmlFor="sumber"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Sumber Dana <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                    <Building className="w-4 h-4" />
                  </div>
                  <input
                    id="sumber"
                    type="text"
                    autoFocus
                    value={sumberInput}
                    onChange={(e) => {
                      setSumberInput(e.target.value);
                      if (formErrors.sumber)
                        setFormErrors((p) => ({ ...p, sumber: undefined }));
                    }}
                    placeholder="misal: Donatur H. Ahmad / Dana Hibah"
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                      formErrors.sumber
                        ? "border-[#EF4444] focus:border-[#EF4444]"
                        : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                    }`}
                  />
                </div>
                {formErrors.sumber && (
                  <p className="text-xs text-[#EF4444] mt-1">{formErrors.sumber}</p>
                )}
              </div>

              {/* Nominal */}
              <div>
                <label
                  htmlFor="nominal"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Nominal (Rp) <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <input
                    id="nominal"
                    type="text"
                    inputMode="numeric"
                    value={nominalInput}
                    onChange={(e) => {
                      setNominalInput(e.target.value);
                      if (formErrors.nominal)
                        setFormErrors((p) => ({ ...p, nominal: undefined }));
                    }}
                    placeholder="misal: 500000"
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors placeholder:text-[#94A3B8] ${
                      formErrors.nominal
                        ? "border-[#EF4444] focus:border-[#EF4444]"
                        : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                    }`}
                  />
                </div>
                {formErrors.nominal && (
                  <p className="text-xs text-[#EF4444] mt-1">{formErrors.nominal}</p>
                )}
              </div>

              {/* Tanggal Terima */}
              <div>
                <label
                  htmlFor="tanggal"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Tanggal Received <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <input
                    id="tanggal"
                    type="date"
                    value={tanggalInput}
                    onChange={(e) => {
                      setTanggalInput(e.target.value);
                      if (formErrors.tanggal)
                        setFormErrors((p) => ({ ...p, tanggal: undefined }));
                    }}
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border rounded-lg outline-none transition-colors ${
                      formErrors.tanggal
                        ? "border-[#EF4444] focus:border-[#EF4444]"
                        : "border-[#DBEAFE] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                    }`}
                  />
                </div>
                {formErrors.tanggal && (
                  <p className="text-xs text-[#EF4444] mt-1">{formErrors.tanggal}</p>
                )}
              </div>

              {/* Keterangan */}
              <div>
                <label
                  htmlFor="keterangan"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Keterangan (Opsional)
                </label>
                <div className="relative">
                  <div className="absolute top-3 left-3.5 text-[#94A3B8]">
                    <FileText className="w-4 h-4" />
                  </div>
                  <textarea
                    id="keterangan"
                    rows={2}
                    value={keteranganInput}
                    onChange={(e) => setKeteranganInput(e.target.value)}
                    placeholder="Catatan tambahan sumber dana"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-[#94A3B8]"
                  />
                </div>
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
                    <span>Simpan Dana</span>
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
