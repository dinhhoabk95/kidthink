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
