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
  Wallet,
  Coins,
  TrendingUp,
  Receipt,
  Users,
  CheckCircle2,
  Clock,
  PieChart,
  Loader2,
  AlertCircle,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

interface Anggota {
  id: string;
  nama: string;
}

interface KasRecord {
  anggota_id: string;
  nominal: number;
}

interface MemberStatus {
  anggota: Anggota;
  kasRecord: KasRecord | null;
  isPaid: boolean;
}

interface Kategori {
  id: string;
  nama: string;
}

interface CategoryExpenseRecap {
  kategori: Kategori;
  totalNominal: number;
}

export default function PublicDashboardPage() {
  const currentWeekMonday = getMonday();
  const currentWeekSunday = addWeeks(currentWeekMonday, 1);

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Financial Totals
  const [totalKasAnggota, setTotalKasAnggota] = useState(0);
  const [totalDanaEksternal, setTotalDanaEksternal] = useState(0);
  const [totalPengeluaranAllTime, setTotalPengeluaranAllTime] = useState(0);

  // Member Payment Status (Current Week)
  const [memberStatuses, setMemberStatuses] = useState<MemberStatus[]>([]);

  // Expense Recap (Current Week)
  const [expenseRecaps, setExpenseRecaps] = useState<CategoryExpenseRecap[]>([]);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);

    try {
      const supabase = createClient();

      // Query 1: Total All-time Kas Anggota
      const { data: allKas, error: kasError } = await supabase
        .from("kas")
        .select("nominal");
      if (kasError) throw kasError;
      const sumKas = (allKas || []).reduce((acc, r) => acc + Number(r.nominal), 0);
      setTotalKasAnggota(sumKas);

      // Query 2: Total All-time Dana Eksternal
      const { data: allDana, error: danaError } = await supabase
        .from("dana_eksternal")
        .select("nominal");
      if (danaError) throw danaError;
      const sumDana = (allDana || []).reduce(
        (acc, r) => acc + Number(r.nominal),
        0
      );
      setTotalDanaEksternal(sumDana);

      // Query 3: Total All-time Pengeluaran
      const { data: allExpense, error: expenseError } = await supabase
        .from("pengeluaran")
        .select("nominal");
      if (expenseError) throw expenseError;
      const sumExpense = (allExpense || []).reduce(
        (acc, r) => acc + Number(r.nominal),
        0
      );
      setTotalPengeluaranAllTime(sumExpense);

      // Query 4: Member Status for Current Week
      const { data: members, error: membersError } = await supabase
        .from("anggota")
        .select("id, nama")
        .order("nama", { ascending: true });
      if (membersError) throw membersError;

      const { data: weekKas, error: weekKasError } = await supabase
        .from("kas")
        .select("anggota_id, nominal")
        .eq("tanggal_minggu", currentWeekMonday);
      if (weekKasError) throw weekKasError;

      const weekKasMap = new Map<string, KasRecord>();
      (weekKas || []).forEach((k) => {
        weekKasMap.set(k.anggota_id, {
          anggota_id: k.anggota_id,
          nominal: Number(k.nominal),
        });
      });

      const memberCombined: MemberStatus[] = (members || []).map((m) => {
        const kRecord = weekKasMap.get(m.id) || null;
        return {
          anggota: m,
          kasRecord: kRecord,
          isPaid: !!kRecord,
        };
      });
      setMemberStatuses(memberCombined);

      // Query 5: Expenses per Category for Current Week
      const { data: categories, error: categoriesError } = await supabase
        .from("kategori_pengeluaran")
        .select("id, nama")
        .order("nama", { ascending: true });
      if (categoriesError) throw categoriesError;

      const { data: weekExpenses, error: weekExpError } = await supabase
        .from("pengeluaran")
        .select("kategori_id, nominal")
        .gte("tanggal", currentWeekMonday)
        .lt("tanggal", currentWeekSunday);
      if (weekExpError) throw weekExpError;

      const categoryTotalMap = new Map<string, number>();
      (weekExpenses || []).forEach((e) => {
        const current = categoryTotalMap.get(e.kategori_id) || 0;
        categoryTotalMap.set(e.kategori_id, current + Number(e.nominal));
      });

      const recaps: CategoryExpenseRecap[] = (categories || []).map((cat) => ({
        kategori: cat,
        totalNominal: categoryTotalMap.get(cat.id) || 0,
      }));

      setExpenseRecaps(recaps);
    } catch (err: any) {
      setFetchError(err.message || "Gagal memuat data dashboard transparansi.");
    } finally {
      setIsLoading(false);
    }
  }, [currentWeekMonday, currentWeekSunday]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Calculations
  const totalSaldoKas =
    totalKasAnggota + totalDanaEksternal - totalPengeluaranAllTime;

  const paidMembersCount = memberStatuses.filter((m) => m.isPaid).length;
  const totalMembersCount = memberStatuses.length;
  const paymentPercentage =
    totalMembersCount > 0
      ? Math.round((paidMembersCount / totalMembersCount) * 100)
      : 0;

  const totalIncomeSources = totalKasAnggota + totalDanaEksternal;
  const kasPercentage =
    totalIncomeSources > 0
      ? Math.round((totalKasAnggota / totalIncomeSources) * 100)
      : 0;
  const danaPercentage =
    totalIncomeSources > 0 ? 100 - kasPercentage : 0;

  const currentWeekTotalExpenses = expenseRecaps.reduce(
    (sum, r) => sum + r.totalNominal,
    0
  );

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header Banner */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 bg-[#EFF6FF] text-[#2563EB] text-xs font-bold rounded-full mb-2 border border-[#DBEAFE]">
            Transparansi Keuangan Real-Time
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">
            Dashboard Transparansi Kasku
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
            Pantau total saldo kas, status pembayaran kas anggota per minggu, serta perincian sumber dana dan pengeluaran secara terbuka.
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#64748B] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:text-[#2563EB] rounded-xl border border-[#DBEAFE] transition-colors self-start sm:self-auto shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="py-24 text-center space-y-3 bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft">
          <Loader2 className="w-10 h-10 text-[#2563EB] animate-spin mx-auto" />
          <p className="text-sm text-[#64748B]">Memuat dashboard transparansi...</p>
        </div>
      ) : fetchError ? (
        /* Error State */
        <div className="p-8 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-center space-y-3 box-shadow-soft">
          <AlertCircle className="w-10 h-10 text-[#EF4444] mx-auto" />
          <div className="text-base font-semibold text-[#991B1B]">
            {fetchError}
          </div>
          <button
            onClick={fetchDashboardData}
            className="px-5 py-2.5 bg-[#2563EB] text-white text-xs font-semibold rounded-xl hover:bg-[#1D4ED8] transition-colors shadow-sm"
          >
            Coba Lagi
          </button>
        </div>
      ) : (
        <>
          {/* Section 1: Hero Total Saldo Kas (Highlight Besar) */}
          <div className="bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white rounded-2xl p-6 sm:p-8 shadow-lg space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/20 pb-6">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-blue-100 uppercase tracking-wider mb-1">
                  Total Saldo Kas Terkini
                </div>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight">
                  {formatRupiah(totalSaldoKas)}
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/20 text-xs font-medium">
                <Wallet className="w-4 h-4 text-blue-200" />
                <span>Status Saldo Kas Kelompok</span>
              </div>
            </div>

            {/* Financial Breakdown Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Kas Anggota */}
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
                <div className="flex items-center justify-between text-xs text-blue-100 mb-1">
                  <span>Kas Anggota</span>
                  <ArrowUpRight className="w-4 h-4 text-emerald-300" />
                </div>
                <div className="text-lg sm:text-xl font-bold">
                  {formatRupiah(totalKasAnggota)}
                </div>
              </div>

              {/* Dana Eksternal */}
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
                <div className="flex items-center justify-between text-xs text-blue-100 mb-1">
                  <span>Dana Eksternal</span>
                  <ArrowUpRight className="w-4 h-4 text-emerald-300" />
                </div>
                <div className="text-lg sm:text-xl font-bold">
                  {formatRupiah(totalDanaEksternal)}
                </div>
              </div>

              {/* Total Pengeluaran */}
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
                <div className="flex items-center justify-between text-xs text-blue-100 mb-1">
                  <span>Total Pengeluaran</span>
                  <ArrowDownRight className="w-4 h-4 text-rose-300" />
                </div>
                <div className="text-lg sm:text-xl font-bold">
                  {formatRupiah(totalPengeluaranAllTime)}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Status Bayar Anggota Minggu Berjalan */}
          <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DBEAFE]">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#1E293B]">
                    Status Pembayaran Minggu Ini
                  </h2>
                  <span className="px-2.5 py-0.5 text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] rounded-full border border-[#DBEAFE]">
                    {formatDateIndonesian(currentWeekMonday)} s.d.{" "}
                    {formatDateIndonesian(addDays(currentWeekMonday, 6))}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Daftar pembayaran kas seluruh anggota untuk minggu berjalan
                </p>
              </div>

              {/* Progress Summary */}
              {totalMembersCount > 0 && (
                <div className="text-right">
                  <div className="text-xs font-bold text-[#2563EB]">
                    {paidMembersCount} dari {totalMembersCount} Anggota (
                    {paymentPercentage}%)
                  </div>
                  <div className="w-36 h-2 bg-[#EFF6FF] border border-[#DBEAFE] rounded-full overflow-hidden mt-1 ml-auto">
                    <div
                      className="h-full bg-[#10B981] transition-all duration-300"
                      style={{ width: `${paymentPercentage}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Member Payment Cards Grid */}
            {totalMembersCount === 0 ? (
              /* Empty State Anggota */
              <div className="py-12 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#F8FAFC] border border-[#DBEAFE] flex items-center justify-center mx-auto text-[#CBD5E1]">
                  <Users className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-semibold text-[#1E293B]">
                  Belum ada data anggota
                </h3>
                <p className="text-xs text-[#64748B]">
                  Data anggota dan status pembayaran kas belum diinput oleh admin.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {memberStatuses.map((item) => (
                  <div
                    key={item.anggota.id}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                      item.isPaid
                        ? "bg-white border-[#DBEAFE]"
                        : "bg-[#F8FAFC] border-[#DBEAFE]"
                    }`}
                  >
                    <div className="space-y-0.5 overflow-hidden">
                      <div className="font-semibold text-sm text-[#1E293B] truncate">
                        {item.anggota.nama}
                      </div>

                      {item.isPaid ? (
                        <div className="text-xs font-bold text-[#065F46]">
                          Nominal: {formatRupiah(item.kasRecord!.nominal)}
                        </div>
                      ) : (
                        <div className="text-xs text-[#92400E]">Belum Lunas</div>
                      )}
                    </div>

                    {/* Status Badge */}
                    <div className="shrink-0">
                      {item.isPaid ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#D1FAE5] text-[#065F46] rounded-full text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Sudah Bayar</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FEF3C7] text-[#92400E] rounded-full text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Belum Bayar</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 3 & 4: Breakdown Sumber Dana & Breakdown Pengeluaran */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Section 3: Breakdown Sumber Dana */}
            <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#DBEAFE]">
                <TrendingUp className="w-5 h-5 text-[#2563EB]" />
                <div>
                  <h3 className="text-base font-bold text-[#1E293B]">
                    Breakdown Sumber Dana
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Perbandingan kas anggota vs donasi/pendanaan eksternal
                  </p>
                </div>
              </div>

              {totalIncomeSources === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  Belum ada data dana masuk
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Visual Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-[#1E293B]">
                      <span>Kas Anggota ({kasPercentage}%)</span>
                      <span>Dana Eksternal ({danaPercentage}%)</span>
                    </div>
                    <div className="w-full h-3 bg-[#EFF6FF] rounded-full overflow-hidden flex border border-[#DBEAFE]">
                      <div
                        className="bg-[#2563EB] h-full transition-all"
                        style={{ width: `${kasPercentage}%` }}
                      />
                      <div
                        className="bg-[#10B981] h-full transition-all"
                        style={{ width: `${danaPercentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Cards */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                        <Coins className="w-3.5 h-3.5" />
                        <span>Kas Anggota</span>
                      </div>
                      <div className="text-sm sm:text-base font-bold text-[#1E293B]">
                        {formatRupiah(totalKasAnggota)}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#D1FAE5]/40 border border-[#D1FAE5] space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#065F46]">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>Dana Eksternal</span>
                      </div>
                      <div className="text-sm sm:text-base font-bold text-[#1E293B]">
                        {formatRupiah(totalDanaEksternal)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Section 4: Breakdown Pengeluaran per Kategori (Minggu Berjalan) */}
            <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#DBEAFE]">
                <div className="flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-[#2563EB]" />
                  <div>
                    <h3 className="text-base font-bold text-[#1E293B]">
                      Pengeluaran Minggu Ini
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Breakdown pengeluaran per kategori
                    </p>
                  </div>
                </div>
                <div className="text-xs font-bold text-[#EF4444]">
                  {formatRupiah(currentWeekTotalExpenses)}
                </div>
              </div>

              {expenseRecaps.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  Belum ada kategori pengeluaran terdaftar
                </div>
              ) : (
                <div className="space-y-2.5">
                  {expenseRecaps.map((item) => (
                    <div
                      key={item.kategori.id}
                      className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-[#1E293B]">
                        {item.kategori.nama}
                      </span>
                      <span className="font-bold text-[#991B1B]">
                        {formatRupiah(item.totalNominal)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
