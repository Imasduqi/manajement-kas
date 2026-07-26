/**
 * Mengambil tanggal hari Senin dari minggu acuan dalam format YYYY-MM-DD
 */
export function getMonday(date: Date | string = new Date()): string {
  let d: Date;
  if (typeof date === "string") {
    const [year, month, day] = date.split("-").map(Number);
    d = new Date(year, month - 1, day);
  } else {
    d = new Date(date);
  }
  const day = d.getDay();
  // Di JavaScript: Minggu = 0, Senin = 1, ..., Sabtu = 6.
  // Selisih ke Senin: Jika Minggu (0) maka -6, jika bukan maka (1 - day)
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${dayOfMonth}`;
}

/**
 * Menambah atau mengurangi hari dari tanggal YYYY-MM-DD
 */
export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + days);

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dm = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dm}`;
}

/**
 * Menambah atau mengurangi minggu dari tanggal YYYY-MM-DD
 */
export function addWeeks(dateStr: string, weeks: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + weeks * 7);

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dm = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dm}`;
}

/**
 * Memformat string YYYY-MM-DD menjadi format bahasa Indonesia
 * Contoh: "2026-07-20" -> "20 Juli 2026" atau "Senin, 20 Juli 2026"
 */
export function formatDateIndonesian(
  dateStr: string,
  includeDay: boolean = false
): string {
  if (!dateStr) return "-";
  const dateOnly = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (isNaN(date.getTime())) return dateStr;

  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(includeDay ? { weekday: "long" } : {}),
  };

  return new Intl.DateTimeFormat("id-ID", options).format(date);
}

/**
 * Memformat angka nominal menjadi mata uang Rupiah
 * Contoh: 10000 -> "Rp 10.000"
 */
export function formatRupiah(amount: number): string {
  if (isNaN(amount)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
