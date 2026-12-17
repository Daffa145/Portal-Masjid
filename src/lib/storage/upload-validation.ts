const DANGEROUS_DOUBLE_EXT_REGEX =
  /\.(?:php\d*|phtml|phar|js|mjs|cjs|ts|jsx|tsx|html?|xhtml|svg|exe|dll|bat|cmd|sh|ps1|py|rb|pl|cgi|asp|aspx|jsp)\.[^.]+$/i;

export function hasDangerousDoubleExtension(filename: string): boolean {
  const base = filename.split(/[/\\]/).pop() ?? "";
  return DANGEROUS_DOUBLE_EXT_REGEX.test(base.trim());
}

/**
 * Memverifikasi isi biner (magic bytes) file agar sesuai dengan MIME type yang diklaim.
 */
export function validateFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;

  switch (mimeType) {
    case "image/png":
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/webp":
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "application/pdf":
      return buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    case "image/svg+xml": {
      if (buffer.includes(0x00)) return false;
      const text = buffer.toString("utf-8").trim();
      return /<svg[\s>]/i.test(text) && /<\/svg>/i.test(text);
    }
    default:
      return false;
  }
}
