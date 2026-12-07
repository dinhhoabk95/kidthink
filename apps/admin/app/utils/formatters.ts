export function formatDate(isoStr: string | null | undefined): string {
  if (!isoStr) {
    return "—";
  }
  try {
    return new Date(isoStr).toLocaleString("vi-VN");
  } catch {
    return isoStr;
  }
}

export function formatVnd(amount: number): string {
  return `${Number(amount || 0).toLocaleString("vi-VN")} ₫`;
}

export function formatDateShort(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return isoDate;
  }
}

export function formatDateTimeShort(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoDate;
  }
}
