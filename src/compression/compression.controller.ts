import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  Query,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { CompressionService } from './compression.service';
import { PdfService } from './pdf.service';
import { CompressImageDto, CompressPdfDto } from './dto/compress.dto';
import { multerConfig, multerPdfConfig } from '../config/multer.config';

@Controller('api/compress')
export class CompressionController {
  constructor(
    private readonly compressionService: CompressionService,
    private readonly pdfService: PdfService,
  ) { }

  @Post('image')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('file', multerConfig))
  async compressImage(
    @UploadedFile() file: Express.Multer.File,
    @Query() dto: CompressImageDto,
    @Res() res: Response,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const result = await this.compressionService.compressImage(
      file,
      dto.quality,
      dto.format,
    );

    res.setHeader('Content-Type', result.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="compressed-${Date.now()}.${result.format}"`,
    );
    res.setHeader('X-Original-Size', result.originalSize.toString());
    res.setHeader('X-Compressed-Size', result.compressedSize.toString());
    res.setHeader('X-Compression-Ratio', result.compressionRatio);
    res.setHeader('X-Saved-Bytes', (result.originalSize - result.compressedSize).toString());

    return res.send(result.buffer);
  }

  @Post('pdf')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('file', multerPdfConfig))
  async compressPdf(
    @UploadedFile() file: Express.Multer.File,
    @Query() dto: CompressPdfDto,
    @Res() res: Response,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const result = await this.pdfService.compressPdf(file, dto.quality);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="compressed-${Date.now()}.pdf"`,
    );
    res.setHeader('X-Original-Size', result.originalSize.toString());
    res.setHeader('X-Compressed-Size', result.compressedSize.toString());
    res.setHeader('X-Compression-Ratio', result.compressionRatio);
    res.setHeader('X-Page-Count', result.pageCount.toString());
    res.setHeader('X-Saved-Bytes', (result.originalSize - result.compressedSize).toString());

    return res.send(result.buffer);
  }
}