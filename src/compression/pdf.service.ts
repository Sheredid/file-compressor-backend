import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PDFDocument } from 'pdf-lib';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';
import { PdfCompressionResult } from './interfaces/compression-result.interface';

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly maxFileSize = 20 * 1024 * 1024; // 20MB
  private readonly tempDir = path.join(process.cwd(), 'temp');
  private ghostscriptAvailable: boolean | null = null;

  constructor() {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
    this.checkGhostscript();
  }

  private checkGhostscript(): boolean {
    if (this.ghostscriptAvailable !== null) {
      return this.ghostscriptAvailable;
    }

    try {
      const gsCommand = process.platform === 'win32' ? 'gswin64c' : 'gs';
      execSync(`${gsCommand} --version`, { stdio: 'ignore' });
      this.ghostscriptAvailable = true;
      this.logger.log(`✅ Ghostscript detected (${gsCommand})`);
      return true;
    } catch {
      this.ghostscriptAvailable = false;
      this.logger.warn('⚠️  Ghostscript not found - Using basic compression');
      return false;
    }
  }

  async compressPdf(
    file: Express.Multer.File,
    quality: 'low' | 'medium' | 'high' = 'medium',
  ): Promise<PdfCompressionResult> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException('File size exceeds 20MB limit');
    }

    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Invalid file type. Only PDF files are allowed');
    }

    try {
      const originalSize = file.size;
      let compressedBuffer: Buffer;

      if (this.checkGhostscript()) {
        try {
          compressedBuffer = await this.compressWithGhostscript(file, quality);
          this.logger.log(`✅ Compressed [${quality}]: ${this.formatBytes(originalSize)} → ${this.formatBytes(compressedBuffer.length)}`);
        } catch (error) {
          this.logger.error(`Ghostscript failed: ${error.message}`);
          compressedBuffer = await this.compressWithPdfLib(file);
        }
      } else {
        compressedBuffer = await this.compressWithPdfLib(file);
      }

      const pdfDoc = await PDFDocument.load(file.buffer, {
        ignoreEncryption: true,
      });
      const pageCount = pdfDoc.getPageCount();

      const compressedSize = compressedBuffer.length;
      const ratio = originalSize > compressedSize
        ? ((1 - compressedSize / originalSize) * 100).toFixed(2)
        : '0.00';

      return {
        originalSize,
        compressedSize,
        compressionRatio: `${ratio}%`,
        buffer: compressedBuffer,
        pageCount,
        mimeType: 'application/pdf',
      };
    } catch (error) {
      throw new BadRequestException(`PDF compression failed: ${error.message}`);
    }
  }

  private async compressWithGhostscript(
    file: Express.Multer.File,
    quality: 'low' | 'medium' | 'high',
  ): Promise<Buffer> {
    const timestamp = Date.now();
    const inputPath = path.join(this.tempDir, `input-${timestamp}.pdf`);
    const outputPath = path.join(this.tempDir, `output-${timestamp}.pdf`);

    try {
      fs.writeFileSync(inputPath, file.buffer);

      const qualitySettings = {
        low: { preset: '/screen', dpi: 72 },      // Smallest - web only
        medium: { preset: '/screen', dpi: 100 },  // Balanced - email/web
        high: { preset: '/ebook', dpi: 150 },     // Better quality - print OK
      };

      const config = qualitySettings[quality];
      const gsCommand = process.platform === 'win32' ? 'gswin64c' : 'gs';

      const command = `${gsCommand} -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=${config.preset} -dNOPAUSE -dQUIET -dBATCH -dCompressFonts=true -dDetectDuplicateImages=true -dDownsampleColorImages=true -dDownsampleGrayImages=true -dDownsampleMonoImages=true -dColorImageResolution=${config.dpi} -dGrayImageResolution=${config.dpi} -dMonoImageResolution=${config.dpi} -dColorImageDownsampleType=/Bicubic -dGrayImageDownsampleType=/Bicubic -dAutoRotatePages=/None -sOutputFile="${outputPath}" "${inputPath}"`;

      execSync(command, { stdio: 'pipe' });

      if (!fs.existsSync(outputPath)) {
        throw new Error('Compression output not created');
      }

      const compressedBuffer = fs.readFileSync(outputPath);

      if (compressedBuffer.length >= file.buffer.length) {
        this.logger.warn('⚠️  Compressed >= original, returning original');
        return file.buffer;
      }

      return compressedBuffer;
    } finally {
      try {
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      } catch (cleanupError) {
        this.logger.warn(`Cleanup failed: ${cleanupError.message}`);
      }
    }
  }

  private async compressWithPdfLib(file: Express.Multer.File): Promise<Buffer> {
    const pdfDoc = await PDFDocument.load(file.buffer, {
      ignoreEncryption: true,
    });

    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setProducer('');
    pdfDoc.setCreator('');

    const compressedBuffer = await pdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });

    this.logger.warn('⚠️  Using basic compression (limited)');
    return Buffer.from(compressedBuffer);
  }

  private formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
}