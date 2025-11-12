// ==================== UPDATE src/compression/compression.module.ts ====================
import { Module } from '@nestjs/common';
import { CompressionController } from './compression.controller';
import { CompressionService } from './compression.service';
import { PdfService } from './pdf.service';

@Module({
  controllers: [CompressionController],
  providers: [CompressionService, PdfService],
})
export class CompressionModule { }