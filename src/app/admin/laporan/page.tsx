"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getMonday, formatDateIndonesian, formatRupiah } from "@/lib/utils/format";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FileSpreadsheet,
  FileText,
  Calendar,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Coins,
  TrendingUp,
  Receipt,
  FileDown,
} from "lucide-react";

export default function AdminLaporanPage() {
  // Default range: Beginning of current month to today
  const todayStr = new Date().toISOString().split("T")[0];
  const firstDayOfMonth = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
  )
    .toISOString()
    .split("T")[0];

  const [periodeMulai, setPeriodeMulai] = useState<string>(firstDayOfMonth);
  const [periodeSelesai, setPeriodeSelesai] = useState<string>(todayStr);
  const [formatType, setFormatType] = useState<"EXCEL" | "PDF">("EXCEL");

  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setWarningMessage(null);
    setSuccessMessage(null);

    // Validation 1: Range validation
    if (periodeSelesai < periodeMulai) {
      setErrorMessage("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }

    setIsExporting(true);

    try {
      const supabase = createClient();

      // Query 1: Data Kas
      const { data: kasData, error: kasError } = await supabase
        .from("kas")
        .select("nominal, tanggal_minggu, keterangan, anggota(nama)")
        .gte("tanggal_minggu", getMonday(new Date(periodeMulai)))
        .lte("tanggal_minggu", periodeSelesai)
        .order("tanggal_minggu", { ascending: true });

      if (kasError) throw kasError;

      // Query 2: Data Dana Eksternal
      const { data: danaData, error: danaError } = await supabase
        .from("dana_eksternal")
        .select("sumber, nominal, tanggal, keterangan")
        .gte("tanggal", periodeMulai)
        .lte("tanggal", periodeSelesai)
        .order("tanggal", { ascending: true });

      if (danaError) throw danaError;

      // Query 3: Data Pengeluaran
      const { data: pengeluaranData, error: pengeluaranError } = await supabase
        .from("pengeluaran")
        .select("nominal, tanggal, keterangan, kategori_pengeluaran(nama)")
        .gte("tanggal", periodeMulai)
        .lte("tanggal", periodeSelesai)
        .order("tanggal", { ascending: true });

      if (pengeluaranError) throw pengeluaranError;

      const formattedKas = (kasData || []).map((k: any) => ({
        nama_anggota: k.anggota?.nama || "Anggota",
        tanggal_minggu: k.tanggal_minggu,
        nominal: Number(k.nominal),
        keterangan: k.keterangan || "-",
      }));

      const formattedDana = (danaData || []).map((d: any) => ({
        sumber: d.sumber,
        tanggal: d.tanggal,
        nominal: Number(d.nominal),
        keterangan: d.keterangan || "-",
      }));

      const formattedPengeluaran = (pengeluaranData || []).map((p: any) => ({
        kategori: p.kategori_pengeluaran?.nama || "Kategori",
        tanggal: p.tanggal,
        nominal: Number(p.nominal),
        keterangan: p.keterangan,
      }));

      const totalKas = formattedKas.reduce((sum, item) => sum + item.nominal, 0);
      const totalDana = formattedDana.reduce((sum, item) => sum + item.nominal, 0);
      const totalPengeluaran = formattedPengeluaran.reduce(
        (sum, item) => sum + item.nominal,
        0
      );
      const saldoNetPeriod = totalKas + totalDana - totalPengeluaran;

      const totalRecords =
        formattedKas.length + formattedDana.length + formattedPengeluaran.length;

      // Validation 2: Empty data check
      if (totalRecords === 0) {
        setWarningMessage("Tidak ada data pada periode ini.");
        setIsExporting(false);
        return;
      }

      const fileName = `Laporan_Kasku_${periodeMulai}_${periodeSelesai}`;

      if (formatType === "EXCEL") {
        // Generate EXCEL Workbook using SheetJS
        const wb = XLSX.utils.book_new();

        // Sheet 1: Ringkasan Saldo
        const summaryData = [
          ["LAPORAN KEUANGAN KASKU"],
          [
            `Periode: ${formatDateIndonesian(
              periodeMulai
            )} s.d. ${formatDateIndonesian(periodeSelesai)}`,
          ],
          [],
          ["Kategori Ringkasan", "Jumlah (Rp)"],
          ["Total Kas Anggota", totalKas],
          ["Total Dana Eksternal", totalDana],
          ["Total Pengeluaran", totalPengeluaran],
          ["Saldo Net Periode Ini", saldoNetPeriod],
        ];
        const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan Saldo");

        // Sheet 2: Detail Kas Anggota
        if (formattedKas.length > 0) {
          const kasRows = formattedKas.map((k, idx) => ({
            No: idx + 1,
            "Tanggal Minggu": k.tanggal_minggu,
            "Nama Anggota": k.nama_anggota,
            "Nominal (Rp)": k.nominal,
            Keterangan: k.keterangan,
          }));
          const wsKas = XLSX.utils.json_to_sheet(kasRows);
          XLSX.utils.book_append_sheet(wb, wsKas, "Detail Kas Anggota");
        }

        // Sheet 3: Detail Dana Eksternal
        if (formattedDana.length > 0) {
          const danaRows = formattedDana.map((d, idx) => ({
            No: idx + 1,
            "Tanggal Received": d.tanggal,
            "Sumber Dana": d.sumber,
            "Nominal (Rp)": d.nominal,
            Keterangan: d.keterangan,
          }));
          const wsDana = XLSX.utils.json_to_sheet(danaRows);
          XLSX.utils.book_append_sheet(wb, wsDana, "Detail Dana Eksternal");
        }

        // Sheet 4: Detail Pengeluaran
        if (formattedPengeluaran.length > 0) {
          const expRows = formattedPengeluaran.map((p, idx) => ({
            No: idx + 1,
            "Tanggal Transaksi": p.tanggal,
            Kategori: p.kategori,
            "Nominal (Rp)": p.nominal,
            Keterangan: p.keterangan,
          }));
          const wsExp = XLSX.utils.json_to_sheet(expRows);
          XLSX.utils.book_append_sheet(wb, wsExp, "Detail Pengeluaran");
        }

        XLSX.writeFile(wb, `${fileName}.xlsx`);
      } else {
        // Generate PDF using jsPDF & autoTable
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

        // Document Title Header
        doc.setFontSize(18);
        doc.setTextColor(37, 99, 235); // Primary Blue
        doc.text("LAPORAN KEUANGAN KASKU", 14, 20);

        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `Periode: ${formatDateIndonesian(
            periodeMulai
          )} s.d. ${formatDateIndonesian(periodeSelesai)}`,
          14,
          26
        );

        let startY = 34;

        // Table 1: Ringkasan Saldo
        autoTable(doc, {
          startY,
          head: [["Komponen Ringkasan", "Total Nominal"]],
          body: [
            ["Total Kas Anggota", formatRupiah(totalKas)],
            ["Total Dana Eksternal", formatRupiah(totalDana)],
            ["Total Pengeluaran", formatRupiah(totalPengeluaran)],
            ["Saldo Bersih Periode Ini", formatRupiah(saldoNetPeriod)],
          ],
          theme: "striped",
          headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: "bold" },
          styles: { fontSize: 9 },
        });

        startY = (doc as any).lastAutoTable.finalY + 10;

        // Table 2: Detail Kas Anggota
        if (formattedKas.length > 0) {
          doc.setFontSize(11);
          doc.setTextColor(30, 41, 59);
          doc.text("1. Detail Kas Anggota", 14, startY);

          autoTable(doc, {
            startY: startY + 4,
            head: [["No", "Minggu", "Nama Anggota", "Nominal", "Keterangan"]],
            body: formattedKas.map((k, i) => [
              i + 1,
              k.tanggal_minggu,
              k.nama_anggota,
              formatRupiah(k.nominal),
              k.keterangan,
            ]),
            theme: "grid",
            headStyles: { fillColor: [37, 99, 235] },
            styles: { fontSize: 8.5 },
          });

          startY = (doc as any).lastAutoTable.finalY + 10;
        }

        // Table 3: Detail Dana Eksternal
        if (formattedDana.length > 0) {
          doc.setFontSize(11);
          doc.setTextColor(30, 41, 59);
          doc.text("2. Detail Dana Eksternal", 14, startY);

          autoTable(doc, {
            startY: startY + 4,
            head: [["No", "Tanggal", "Sumber Dana", "Nominal", "Keterangan"]],
            body: formattedDana.map((d, i) => [
              i + 1,
              d.tanggal,
              d.sumber,
              formatRupiah(d.nominal),
              d.keterangan,
            ]),
            theme: "grid",
            headStyles: { fillColor: [16, 185, 129] },
            styles: { fontSize: 8.5 },
          });

          startY = (doc as any).lastAutoTable.finalY + 10;
        }

        // Table 4: Detail Pengeluaran
        if (formattedPengeluaran.length > 0) {
          doc.setFontSize(11);
          doc.setTextColor(30, 41, 59);
          doc.text("3. Detail Pengeluaran", 14, startY);

          autoTable(doc, {
            startY: startY + 4,
            head: [["No", "Tanggal", "Kategori", "Nominal", "Keterangan"]],
            body: formattedPengeluaran.map((p, i) => [
              i + 1,
              p.tanggal,
              p.kategori,
              formatRupiah(p.nominal),
              p.keterangan,
            ]),
            theme: "grid",
            headStyles: { fillColor: [239, 68, 68] },
            styles: { fontSize: 8.5 },
          });
        }

        doc.save(`${fileName}.pdf`);
      }

      setSuccessMessage(
        `Laporan berhasil di-export ke format ${formatType} (${totalRecords} catatan transaksi).`
      );
    } catch (err: any) {
      setErrorMessage(
        err.message || "Gagal membuat laporan. Silakan periksa koneksi dan coba lagi."
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header Banner */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8">
        <div className="flex items-center gap-3.5 mb-2">
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Export Laporan Keuangan
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Unduh rekapitulasi data kas, dana eksternal, dan pengeluaran ke PDF atau Excel
            </p>
          </div>
        </div>
      </div>

      {/* Main Export Card Form */}
      <div className="bg-white border border-[#DBEAFE] rounded-xl box-shadow-soft p-6 sm:p-8 space-y-6">
        <h2 className="text-base font-bold text-[#1E293B] border-b border-[#DBEAFE] pb-3">
          Konfigurasi Laporan
        </h2>

        {/* Warning Banner */}
        {warningMessage && (
          <div className="p-4 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl flex items-start gap-3 text-xs sm:text-sm text-[#92400E] font-medium">
            <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Perhatian:</div>
              <div>{warningMessage}</div>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {errorMessage && (
          <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-center justify-between gap-3 text-xs sm:text-sm text-[#991B1B] font-medium">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={handleExport}
              className="px-3 py-1.5 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors shrink-0"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Success Banner */}
        {successMessage && (
          <div className="p-4 bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl flex items-center gap-3 text-xs sm:text-sm text-[#1D4ED8] font-semibold">
            <CheckCircle2 className="w-5 h-5 text-[#2563EB] shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleExport} className="space-y-6" noValidate>
          {/* Rentang Periode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="periodeMulai"
                className="block text-xs font-semibold text-[#1E293B] mb-1.5"
              >
                Tanggal Periode Mulai <span className="text-[#EF4444]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                  <Calendar className="w-4 h-4" />
                </div>
                <input
                  id="periodeMulai"
                  type="date"
                  value={periodeMulai}
                  onChange={(e) => setPeriodeMulai(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="periodeSelesai"
                className="block text-xs font-semibold text-[#1E293B] mb-1.5"
              >
                Tanggal Periode Selesai <span className="text-[#EF4444]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94A3B8]">
                  <Calendar className="w-4 h-4" />
                </div>
                <input
                  id="periodeSelesai"
                  type="date"
                  value={periodeSelesai}
                  onChange={(e) => setPeriodeSelesai(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#DBEAFE] rounded-lg outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                />
              </div>
            </div>
          </div>

          {/* Format Export Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-2">
              Pilih Format Export File <span className="text-[#EF4444]">*</span>
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFormatType("EXCEL")}
                className={`p-4 rounded-xl border flex items-center gap-3.5 transition-all text-left ${
                  formatType === "EXCEL"
                    ? "bg-[#EFF6FF] border-[#2563EB] ring-2 ring-[#2563EB]/20 text-[#2563EB]"
                    : "bg-[#F8FAFC] border-[#DBEAFE] text-[#1E293B] hover:bg-white"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    formatType === "EXCEL"
                      ? "bg-[#2563EB] text-white"
                      : "bg-white text-[#10B981] border border-[#DBEAFE]"
                  }`}
                >
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold">Excel (.xlsx)</div>
                  <div className="text-xs text-[#64748B]">Multi-sheet spreadsheet</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormatType("PDF")}
                className={`p-4 rounded-xl border flex items-center gap-3.5 transition-all text-left ${
                  formatType === "PDF"
                    ? "bg-[#EFF6FF] border-[#2563EB] ring-2 ring-[#2563EB]/20 text-[#2563EB]"
                    : "bg-[#F8FAFC] border-[#DBEAFE] text-[#1E293B] hover:bg-white"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    formatType === "PDF"
                      ? "bg-[#2563EB] text-white"
                      : "bg-white text-[#EF4444] border border-[#DBEAFE]"
                  }`}
                >
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold">Dokumen PDF (.pdf)</div>
                  <div className="text-xs text-[#64748B]">Format cetak rapi</div>
                </div>
              </button>
            </div>
          </div>

          {/* Document Preview Info */}
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] space-y-2 text-xs text-[#64748B]">
            <div className="font-bold text-[#1E293B]">Cakupan Laporan Yang Dihasilkan:</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#2563EB]" />
                <span>Kas Mingguan Anggota</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#10B981]" />
                <span>Dana Eksternal (Donasi)</span>
              </div>
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#EF4444]" />
                <span>Pengeluaran per Kategori</span>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 py-3 px-5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50 shadow-sm"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Mengeksport Laporan...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-5 h-5" />
                  <span>Download Laporan ({formatType})</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
