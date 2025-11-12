import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { CompressionResult } from './interfaces/compression-result.interface';

@Injectable()
export class CompressionService {
  private readonly logger = new Logger(CompressionService.name);
  private readonly maxFileSize = 10 * 1024 * 1024; // 10MB
  private readonly allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  async compressImage(
    file: Express.Multer.File,
    quality?: number,
    format?: 'jpeg' | 'png' | 'webp',
  ): Promise<CompressionResult> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException('File size exceeds 10MB limit');
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only JPEG, PNG, and WebP are allowed');
    }

    try {
      const originalSize = file.size;
      let sharpInstance = sharp(file.buffer);

      const metadata = await sharpInstance.metadata();
      const outputFormat = format || this.detectFormat(file.mimetype);
      const finalQuality = quality || this.getOptimalQuality(outputFormat, originalSize);

      switch (outputFormat) {
        case 'jpeg':
          sharpInstance = sharpInstance.jpeg({ quality: finalQuality, progressive: true, mozjpeg: true });
          break;
        case 'png':
          sharpInstance = sharpInstance.png({
            quality: finalQuality,
            compressionLevel: 9,
            palette: true
          });
          break;
        case 'webp':
          sharpInstance = sharpInstance.webp({ quality: finalQuality, effort: 6 });
          break;
      }

      const compressedBuffer = await sharpInstance.toBuffer();
      const compressedSize = compressedBuffer.length;

      // Return original if compressed is larger
      if (compressedSize >= originalSize) {
        this.logger.warn(`Image already optimal, returning original`);
        return {
          originalSize,
          compressedSize: originalSize,
          compressionRatio: '0.00%',
          format: outputFormat,
          buffer: file.buffer,
          mimeType: file.mimetype,
        };
      }

      const ratio = ((1 - compressedSize / originalSize) * 100).toFixed(2);

      return {
        originalSize,
        compressedSize,
        compressionRatio: `${ratio}%`,
        format: outputFormat,
        buffer: compressedBuffer,
        mimeType: `image/${outputFormat}`,
      };
    } catch (error) {
      throw new BadRequestException(`Compression failed: ${error.message}`);
    }
  }

  private detectFormat(mimetype: string): 'jpeg' | 'png' | 'webp' {
    if (mimetype.includes('png')) return 'png';
    if (mimetype.includes('webp')) return 'webp';
    return 'jpeg';
  }

  private getOptimalQuality(format: string, fileSize: number): number {
    // Auto-optimize quality based on file size
    if (fileSize > 5 * 1024 * 1024) return 75; // >5MB: aggressive
    if (fileSize > 2 * 1024 * 1024) return 80; // >2MB: moderate
    return 85; // <2MB: light compression
  }
}