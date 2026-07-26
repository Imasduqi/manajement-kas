"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  getMonday,
  addWeeks,
  formatDateIndonesian,
  formatRupiah,
} from "@/lib/utils/format";
import {
  Coins,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Clock,
  UserPlus,
  Loader2,
  X,
  Edit3,
  RefreshCw,
  AlertCircle,
  FileText,
} from "lucide-react";

interface Anggota {
  id: string;
  nama: string;
}

interface KasRecord {
  id: string;
  anggota_id: string;
  tanggal_minggu: string;
  nominal: number;
  keterangan: string | null;
  input_oleh: string;
}

interface MemberKasStatus {
  anggota: Anggota;
  kasRecord: KasRecord | null;
  isPaid: boolean;
}

export default function AdminKasPage() {
  const [currentWeekMonday, setCurrentWeekMonday] = useState<string>(() =>
    getMonday()
  );

  const [memberStatuses, setMemberStatuses] = useState<MemberKasStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Modal State for Cash Input / Correction
  const [selectedMember, setSelectedMember] = useState<MemberKasStatus | null>(
    null
  );
  const [nominalInput, setNominalInput] = useState<string>("10000");
  const [keteranganInput, setKeteranganInput] = useState<string>("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Member & Cash Status for currentWeekMonday
  const fetchKasData = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);

    try {
      const supabase = createClient();

      // Query 1: Fetch all members
      const { data: members, error: membersError } = await supabase
        .from("anggota")
        .select("id, nama")
        .order("nama", { ascending: true });

      if (membersError) throw membersError;

      // Query 2: Fetch kas records for this monday
      const { data: kasRecords, error: kasError } = await supabase
        .from("kas")
        .select("id, anggota_id, tanggal_minggu, nominal, keterangan, input_oleh")
        .eq("tanggal_minggu", currentWeekMonday);

      if (kasError) throw kasError;

      const kasMap = new Map<string, KasRecord>();
      (kasRecords || []).forEach((r) => {
        kasMap.set(r.anggota_id, {
          ...r,
          nominal: Number(r.nominal),
        });
      });

      const combined: MemberKasStatus[] = (members || []).map((anggota) => {
        const record = kasMap.get(anggota.id) || null;
        return {
          anggota,
          kasRecord: record,
          isPaid: !!record,
        };
      });

      setMemberStatuses(combined);
    } catch (err: any) {
      setFetchError(err.message || "Gagal memuat data kas mingguan.");
    } finally {
      setIsLoading(false);
    }
  }, [currentWeekMonday]);

  useEffect(() => {
    fetchKasData();
  }, [fetchKasData]);

  // Open modal for pay or edit
  const handleOpenModal = (item: MemberKasStatus) => {
    setSelectedMember(item);
    setModalError(null);
    if (item.isPaid && item.kasRecord) {
      setNominalInput(String(item.kasRecord.nominal));
      setKeteranganInput(item.kasRecord.keterangan || "");
    } else {
      setNominalInput("10000");
      setKeteranganInput("");
    }
  };

  // Submit Cash Form (Insert or Update)
  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;

    const nominalNum = parseFloat(
      String(nominalInput).replace(/\./g, "").replace(",", ".")
    );
    if (isNaN(nominalNum) || nominalNum <= 0) {
      setModalError("Nominal harus lebih dari 0");
      return;
    }

    setModalError(null);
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

      if (selectedMember.isPaid && selectedMember.kasRecord) {
        // Update record yang sudah ada
        const { error } = await supabase
          .from("kas")
          .update({
            nominal: nominalNum,
            keterangan: keteranganInput.trim() || null,
            input_oleh: user.id,
          })
          .eq("id", selectedMember.kasRecord.id);

        if (error) throw error;
      } else {
        // Insert record baru
        const { error } = await supabase.from("kas").insert({
          anggota_id: selectedMember.anggota.id,
          tanggal_minggu: currentWeekMonday,
          nominal: nominalNum,
          keterangan: keteranganInput.trim() || null,
          input_oleh: user.id,
        });

        if (error) {
          if (error.code === "23505") {
            throw new Error(
              "Data kas anggota ini sudah diinput admin lain, silakan refresh."
            );
          }
          throw error;
        }
      }

      setSelectedMember(null);
      await fetchKasData();
    } catch (err: any) {
      setModalError(err.message || "Gagal menyimpan data kas.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevWeek = () => {
    setCurrentWeekMonday((prev) => addWeeks(prev, -1));
  };

  const handleNextWeek = () => {
    setCurrentWeekMonday((prev) => addWeeks(prev, 1));
  };

  const handleCurrentWeek = () => {
    setCurrentWeekMonday(getMonday());
  };

  const totalPaidCount = memberStatuses.filter((m) => m.isPaid).length;
  const totalNominal = memberStatuses.reduce(
    (sum, m) => sum + (m.kasRecord?.nominal || 0),
    0
  );

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Page */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Input Kas Mingguan
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Catat status bayar dan nominal kas per anggota per minggu
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-[#64748B]">Total Terkumpul Minggu Ini</div>
            <div className="text-lg font-bold text-[#2563EB]">
              {formatRupiah(totalNominal)}
            </div>
          </div>
          <button
            onClick={fetchKasData}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] hover:bg-[#EFF6FF] text-[#64748B] hover:text-[#2563EB] transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Week Navigator Card */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevWeek}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#1E293B] bg-[#F8FAFC] border border-[#DBEAFE] rounded-xl hover:bg-[#EFF6FF] hover:text-[#2563EB] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden xs:inline">Minggu Lalu</span>
          </button>

          <button
            onClick={handleNextWeek}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#1E293B] bg-[#F8FAFC] border border-[#DBEAFE] rounded-xl hover:bg-[#EFF6FF] hover:text-[#2563EB] transition-colors"
          >
            <span className="hidden xs:inline">Minggu Depan</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          {currentWeekMonday !== getMonday() && (
            <button
              onClick={handleCurrentWeek}
              className="px-3 py-2 text-xs font-semibold text-[#2563EB] bg-[#EFF6FF] rounded-xl hover:bg-[#DBEAFE] transition-colors"
            >
              Minggu Ini
            </button>
          )}
        </div>

        {/* Selected Monday Date Label */}
        <div className="flex items-center gap-2.5 text-[#1E293B] font-bold text-sm sm:text-base">
          <Calendar className="w-5 h-5 text-[#2563EB]" />
          <span>Minggu, {formatDateIndonesian(currentWeekMonday)}</span>
        </div>
      </div>

      {/* Main List Container */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6">
        {/* Loading State */}
        {isLoading ? (
          <div className="py-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin mx-auto" />
            <p className="text-sm text-[#64748B]">Memuat status kas anggota...</p>
          </div>
        ) : fetchError ? (
          /* Error State */
          <div className="p-6 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-[#EF4444] mx-auto" />
            <div className="text-sm font-semibold text-[#991B1B]">{fetchError}</div>
            <button
              onClick={fetchKasData}
              className="px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : memberStatuses.length === 0 ? (
          /* Empty State if No Members Exist */
          <div className="py-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#F8FAFC] border border-[#DBEAFE] flex items-center justify-center mx-auto text-[#CBD5E1]">
              <Coins className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#1E293B]">
                Belum Ada Anggota Terdaftar
              </h2>
              <p className="text-sm text-[#64748B] max-w-sm mx-auto">
                Tambahkan anggota terlebih dahulu sebelum mencatat kas mingguan.
              </p>
            </div>
            <Link
              href="/admin/anggota"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-xl hover:bg-[#1D4ED8] transition-colors shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>Kelola Data Anggota</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Bar */}
            <div className="flex items-center justify-between px-1 text-xs text-[#64748B] font-semibold border-b border-[#DBEAFE] pb-3">
              <div>
                Progress Bayar:{" "}
                <span className="text-[#2563EB] font-bold">
                  {totalPaidCount} / {memberStatuses.length} Anggota
                </span>
              </div>
              <div>
                Total:{" "}
                <span className="text-[#10B981] font-bold">
                  {formatRupiah(totalNominal)}
                </span>
              </div>
            </div>

            {/* List Members Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
              {memberStatuses.map((item) => (
                <div
                  key={item.anggota.id}
                  onClick={() => handleOpenModal(item)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    item.isPaid
                      ? "bg-white border-[#DBEAFE] hover:border-[#10B981] hover:shadow-xs"
                      : "bg-[#F8FAFC] border-[#DBEAFE] hover:border-[#2563EB] hover:bg-white hover:shadow-xs"
                  }`}
                >
                  <div className="space-y-1 overflow-hidden">
                    <div className="font-semibold text-sm text-[#1E293B] truncate">
                      {item.anggota.nama}
                    </div>

                    {item.isPaid ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#065F46]">
                          {formatRupiah(item.kasRecord!.nominal)}
                        </span>
                        {item.kasRecord?.keterangan && (
                          <span className="text-xs text-[#64748B] truncate max-w-[120px]" title={item.kasRecord.keterangan}>
                            ({item.kasRecord.keterangan})
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-[#92400E]">
                        Klik untuk mencatat pembayaran
                      </div>
                    )}
                  </div>

                  {/* Status Badge (Design System Compliant) */}
                  <div className="shrink-0">
                    {item.isPaid ? (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#D1FAE5] text-[#065F46] rounded-full text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Sudah Bayar</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FEF3C7] text-[#92400E] rounded-full text-xs font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Belum Bayar</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal Form Input / Edit Kas */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => !isSubmitting && setSelectedMember(null)}
          />
          <div className="relative bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DBEAFE]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  {selectedMember.isPaid ? (
                    <Edit3 className="w-4 h-4" />
                  ) : (
                    <Coins className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1E293B]">
                    {selectedMember.isPaid
                      ? "Koreksi Payment Kas"
                      : "Catat Payment Kas"}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {selectedMember.anggota.nama} •{" "}
                    {formatDateIndonesian(currentWeekMonday)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => !isSubmitting && setSelectedMember(null)}
                className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#64748B] hover:text-[#1E293B] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Error Banner */}
            {modalError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-center gap-2.5 text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleModalSubmit} className="space-y-4" noValidate>
              {/* Field Nominal */}
              <div>
                <label
                  htmlFor="nominal"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Nominal (Rp) <span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-xs font-bold text-[#64748B]">
                    Rp
                  </div>
                  <input
                    id="nominal"
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={nominalInput}
                    onChange={(e) => {
                      setNominalInput(e.target.value);
                      if (modalError) setModalError(null);
                    }}
                    placeholder="10000"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                  />
                </div>
                <p className="text-[11px] text-[#64748B] mt-1">
                  Nominal bebas (dukung kelebihan bayar).
                </p>
              </div>

              {/* Field Keterangan (Opsional) */}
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
                    placeholder="Catatan tambahan saat bayar (misal: bayar double)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DBEAFE]">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setSelectedMember(null)}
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
                    <span>
                      {selectedMember.isPaid ? "Simpan Perubahan" : "Simpan Bayar"}
                    </span>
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
