export const MAX_FINANCE_AMOUNT = 100_000_000_000; // 100 miliar
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_TX = 3;

export const ALLOWED_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export function validateFinanceAmount(amount: number): { valid: boolean; error?: string } {
  if (!Number.isInteger(amount) || amount <= 0) {
    return { valid: false, error: "Jumlah harus berupa bilangan bulat lebih dari 0." };
  }
  if (amount > MAX_FINANCE_AMOUNT) {
    return { valid: false, error: "Jumlah melebihi batas maksimum Rp 100 miliar." };
  }
  return { valid: true };
}

export function formatPublicDonorName(donorName: string, donorPublic: boolean): string {
  if (donorPublic && donorName.trim().length > 0) {
    return donorName.trim();
  }
  return "Hamba Allah";
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
