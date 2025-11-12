import { IsInt, IsOptional, Min, Max, IsIn } from 'class-validator';
import { Transform } from 'class-transformer';

export class CompressImageDto {
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @Max(100)
  quality?: number = 80;

  @IsOptional()
  @IsIn(['jpeg', 'png', 'webp'])
  format?: 'jpeg' | 'png' | 'webp';
}

export class CompressPdfDto {
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  quality?: 'low' | 'medium' | 'high' = 'medium';
}