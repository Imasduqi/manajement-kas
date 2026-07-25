"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDateIndonesian, formatRupiah } from "@/lib/utils/format";
import {
  Calendar,
  Filter,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

interface Anggota {
  id: string;
  nama: string;
}

interface RiwayatKasItem {
  id: string;
  anggota_id: string;
  tanggal_minggu: string;
  nominal: number;
  keterangan: string | null;
  created_at: string;
  anggota?: {
    nama: string;
  } | null;
}

export default function PublicRiwayatKasPage() {
  const [anggotaList, setAnggotaList] = useState<Anggota[]>([]);
  const [riwayatList, setRiwayatList] = useState<RiwayatKasItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters
  const [selectedAnggotaId, setSelectedAnggotaId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);

    try {
      const supabase = createClient();

      // Query 1: Daftar Anggota untuk filter dropdown
      const { data: members, error: membersError } = await supabase
        .from("anggota")
        .select("id, nama")
        .order("nama", { ascending: true });

      if (membersError) throw membersError;
      setAnggotaList(members || []);

      // Query 2: Riwayat Kas urut minggu terbaru
      const { data: kasData, error: kasError } = await supabase
        .from("kas")
        .select("id, anggota_id, tanggal_minggu, nominal, keterangan, created_at, anggota(nama)")
        .order("tanggal_minggu", { ascending: false });

      if (kasError) throw kasError;

      const formatted: RiwayatKasItem[] = (kasData || []).map((item: any) => ({
        ...item,
        nominal: Number(item.nominal),
      }));

      setRiwayatList(formatted);
    } catch (err: any) {
      setFetchError(err.message || "Gagal memuat riwayat kas.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Apply filters
  const filteredRiwayat = riwayatList.filter((item) => {
    const matchesAnggota =
      selectedAnggotaId === "ALL" || item.anggota_id === selectedAnggotaId;

    const memberName = item.anggota?.nama || "";
    const matchesSearch =
      memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.keterangan || "").toLowerCase().includes(searchQuery.toLowerCase());

    return matchesAnggota && matchesSearch;
  });

  const totalFilteredNominal = filteredRiwayat.reduce(
    (sum, r) => sum + r.nominal,
    0
  );

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header Banner */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8">
        <div className="flex items-center gap-3.5 mb-2">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Riwayat Kas Mingguan
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Transparansi histori pembayaran kas per anggota per minggu
            </p>
          </div>
        </div>
      </div>

      {/* Main Table & Filter Card */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 space-y-6">
        {/* Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#DBEAFE]">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 max-w-2xl">
            {/* Filter Dropdown Anggota */}
            <div className="relative min-w-[200px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                <Filter className="w-4 h-4" />
              </div>
              <select
                value={selectedAnggotaId}
                onChange={(e) => setSelectedAnggotaId(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] appearance-none font-medium text-[#1E293B]"
              >
                <option value="ALL">Semua Anggota ({anggotaList.length})</option>
                {anggotaList.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-[#94A3B8] text-xs">
                ▼
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari anggota / keterangan..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-[#94A3B8]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 text-xs">
            <div className="text-[#64748B]">
              Total Catatan:{" "}
              <span className="font-bold text-[#1E293B]">
                {filteredRiwayat.length} Transaksi
              </span>
            </div>
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#64748B] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:text-[#2563EB] rounded-lg border border-[#DBEAFE] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="py-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin mx-auto" />
            <p className="text-sm text-[#64748B]">Memuat riwayat kas...</p>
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
        ) : riwayatList.length === 0 ? (
          /* Empty State (Design System Compliant) */
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#F8FAFC] border border-[#DBEAFE] flex items-center justify-center mx-auto text-[#CBD5E1]">
              <Users className="w-8 h-8" />
            </div>
            <h2 className="text-base font-semibold text-[#1E293B]">
              Belum Ada Data Riwayat Kas
            </h2>
            <p className="text-sm text-[#64748B] max-w-sm mx-auto">
              Pembayaran kas mingguan yang diinput admin akan otomatis muncul di halaman transparansi ini.
            </p>
          </div>
        ) : filteredRiwayat.length === 0 ? (
          /* Empty Filter State */
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#1E293B]">
              Tidak ada data yang cocok
            </p>
            <p className="text-xs text-[#64748B]">
              Coba ganti filter anggota atau hilangkan kata kunci pencarian.
            </p>
          </div>
        ) : (
          /* Table Riwayat Kas */
          <div className="space-y-4">
            <div className="overflow-x-auto border border-[#DBEAFE] rounded-xl">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-[#EFF6FF] border-b border-[#DBEAFE] text-[#1E293B] font-semibold">
                    <th className="py-3.5 px-4">Minggu Pembayaran</th>
                    <th className="py-3.5 px-4">Nama Anggota</th>
                    <th className="py-3.5 px-4">Nominal</th>
                    <th className="py-3.5 px-4 hidden sm:table-cell">Keterangan</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DBEAFE] bg-white">
                  {filteredRiwayat.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-medium text-[#1E293B] whitespace-nowrap">
                        {formatDateIndonesian(item.tanggal_minggu, true)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#1E293B]">
                        {item.anggota?.nama || "Anggota"}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#2563EB]">
                        {formatRupiah(item.nominal)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748B] hidden sm:table-cell">
                        {item.keterangan || "-"}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#D1FAE5] text-[#065F46] rounded-full text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Sudah Bayar</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Total Footer Summary */}
            <div className="flex items-center justify-between p-4 bg-[#F8FAFC] border border-[#DBEAFE] rounded-xl text-sm font-semibold text-[#1E293B]">
              <span>Total Terkumpul (Filtered)</span>
              <span className="text-[#10B981] font-bold text-base">
                {formatRupiah(totalFilteredNominal)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
