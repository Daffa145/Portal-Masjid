import { AllowedMimeType, LogoSlotDefinition } from "./registry";

export interface LogoValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validasi tipe file, ukuran maksimum, dan dimensi sesuai definisi slot.
 */
export function validateLogoUpload(params: {
  slot: LogoSlotDefinition;
  mimeType: string;
  fileSize: number;
  width?: number;
  height?: number;
}): LogoValidationResult {
  const { slot, mimeType, fileSize, width, height } = params;

  if (!slot.allowedTypes.includes(mimeType as AllowedMimeType)) {
    return {
      valid: false,
      error: `Tipe file '${mimeType}' tidak diizinkan untuk slot '${slot.label}'. Diizinkan: ${slot.allowedTypes.join(", ")}.`,
    };
  }

  if (fileSize <= 0) {
    return { valid: false, error: "File kosong tidak dapat diunggah." };
  }

  if (fileSize > slot.maxFileSizeBytes) {
    const maxMb = (slot.maxFileSizeBytes / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Ukuran file melebihi batas maksimum ${maxMb} MB.`,
    };
  }

  // Untuk file non-SVG, periksa dimensi minimum jika tersedia
  if (mimeType !== "image/svg+xml" && width !== undefined && height !== undefined) {
    if (slot.minWidth && width < slot.minWidth) {
      return {
        valid: false,
        error: `Lebar gambar (${width}px) kurang dari minimum ${slot.minWidth}px untuk slot '${slot.label}'.`,
      };
    }
    if (slot.minHeight && height < slot.minHeight) {
      return {
        valid: false,
        error: `Tinggi gambar (${height}px) kurang dari minimum ${slot.minHeight}px untuk slot '${slot.label}'.`,
      };
    }
    if (slot.maxWidth && width > slot.maxWidth) {
      return {
        valid: false,
        error: `Lebar gambar (${width}px) melebihi maksimum ${slot.maxWidth}px.`,
      };
    }
    if (slot.maxHeight && height > slot.maxHeight) {
      return {
        valid: false,
        error: `Tinggi gambar (${height}px) melebihi maksimum ${slot.maxHeight}px.`,
      };
    }
  }

  return { valid: true };
}

/**
 * Sanitasi SVG di server: menghapus <script>, event handler (on*),
 * <foreignObject>, dan URI javascript:/data:text/html.
 */
export function sanitizeSvg(svgContent: string): string {
  let cleaned = svgContent.trim();

  // Hapus XML processing instructions / DOCTYPE yang berpotensi XXE
  cleaned = cleaned.replace(/<\?xml[\s\S]*?\?>/gi, "");
  cleaned = cleaned.replace(/<!DOCTYPE[\s\S]*?>/gi, "");

  // Hapus tag berbahaya beserta isinya
  cleaned = cleaned.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  cleaned = cleaned.replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject>/gi, "");
  cleaned = cleaned.replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, "");
  cleaned = cleaned.replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, "");
  cleaned = cleaned.replace(/<embed\b[^>]*\/?>/gi, "");
  cleaned = cleaned.replace(/<(animate|animateTransform|animateMotion|set)\b[^>]*\/?>/gi, "");
  cleaned = cleaned.replace(/<use\b[^>]*(?:href|xlink:href)\s*=\s*(?:"\s*(?:https?:|data:)[^"]*"|'\s*(?:https?:|data:)[^']*')[^>]*\/?>/gi, "");

  // Hapus <style> yang mengandung ekspresi berbahaya
  cleaned = cleaned.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (block) =>
    /javascript:|expression\s*\(|@import/i.test(block) ? "" : block
  );

  // Hapus atribut event handler (onload, onclick, onerror, onbegin, dll.)
  cleaned = cleaned.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Hapus javascript:, vbscript:, atau data:text/html / data:image/svg+xml pada href / xlink:href / src
  cleaned = cleaned.replace(
    /(href|xlink:href|src)\s*=\s*(?:"\s*(?:javascript:|vbscript:|data:\s*(?:text\/html|image\/svg\+xml))[^"]*"|'\s*(?:javascript:|vbscript:|data:\s*(?:text\/html|image\/svg\+xml))[^']*')/gi,
    '$1=""'
  );

  return cleaned.trim();
}
