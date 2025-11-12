// ==================== UPDATE src/compression/interfaces/compression-result.interface.ts ====================
export interface CompressionResult {
  originalSize: number;
  compressedSize: number;
  compressionRatio: string;
  format: string;
  buffer: Buffer;
  mimeType: string;
}

export interface PdfCompressionResult {
  originalSize: number;
  compressedSize: number;
  compressionRatio: string;
  buffer: Buffer;
  pageCount: number;
  mimeType: string;
}