import { describe, expect, it } from "vitest";
import {
  formatPublicDonorName,
  MAX_FINANCE_AMOUNT,
  validateFinanceAmount,
} from "@/lib/finance/validation";

describe("validateFinanceAmount", () => {
  it("menolak jumlah 0, negatif, atau desimal", () => {
    expect(validateFinanceAmount(0).valid).toBe(false);
    expect(validateFinanceAmount(-5000).valid).toBe(false);
    expect(validateFinanceAmount(100.5).valid).toBe(false);
  });

  it("menolak jumlah melebihi batas maksimum", () => {
    expect(validateFinanceAmount(MAX_FINANCE_AMOUNT + 1).valid).toBe(false);
  });

  it("menerima bilangan bulat positif dalam batas wajar", () => {
    expect(validateFinanceAmount(250000).valid).toBe(true);
  });
});

describe("formatPublicDonorName", () => {
  it("menyamarkan nama donatur menjadi Hamba Allah jika tidak diizinkan tampil", () => {
    expect(formatPublicDonorName("Budi Santoso", false)).toBe("Hamba Allah");
    expect(formatPublicDonorName("", true)).toBe("Hamba Allah");
  });

  it("menampilkan nama donatur jika diizinkan tampil dan tidak kosong", () => {
    expect(formatPublicDonorName("Budi Santoso", true)).toBe("Budi Santoso");
  });
});
