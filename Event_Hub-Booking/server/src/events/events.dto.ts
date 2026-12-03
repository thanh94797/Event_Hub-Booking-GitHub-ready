import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const CATEGORIES = ['sports', 'music', 'food', 'art'] as const;
export type CategoryKey = (typeof CATEGORIES)[number];

const toList = ({ value }: { value: unknown }) =>
  Array.isArray(value) ? value : typeof value === 'string' && value ? value.split(',').map((s) => s.trim()).filter(Boolean) : undefined;

/** Bộ lọc danh sách sự kiện: khớp màn Search + Filter của app. */
export class ListEventsQuery {
  /** Từ khóa: tìm trong tên, địa điểm, địa chỉ (cả tiếng Việt lẫn tiếng Anh, không phân biệt dấu) */
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  /** Danh mục, phân tách bằng dấu phẩy: music,food */
  @IsOptional() @Transform(toList) @IsArray() @IsIn(CATEGORIES, { each: true }) categories?: CategoryKey[];
  /** Bắt đầu từ (ISO) — app tính sẵn theo múi giờ máy cho "Hôm nay/Ngày mai/Tuần này/Chọn ngày" */
  @IsOptional() @IsDateString() from?: string;
  /** Bắt đầu trước (ISO, không bao gồm) */
  @IsOptional() @IsDateString() to?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) priceMin?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) priceMax?: number;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() organizerId?: string;
  /** true: chỉ sự kiện chưa kết thúc */
  @IsOptional() @Transform(({ value }) => value === true || value === 'true' || value === '1') @IsBoolean() upcoming?: boolean;
  @IsOptional() @IsIn(['date', 'price', 'popular', 'newest']) sort?: 'date' | 'price' | 'popular' | 'newest';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(500) limit?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) offset?: number;
}

export class CreateEventDto {
  @IsString() @MinLength(3) @MaxLength(150) title: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsIn(CATEGORIES) category: CategoryKey;
  @IsDateString() start: string;
  /** Mặc định: bắt đầu + 3 giờ (giống app) */
  @IsOptional() @IsDateString() end?: string;
  @IsString() @MinLength(1) @MaxLength(200) venue: string;
  @IsString() @MinLength(1) @MaxLength(300) address: string;
  @IsInt() @Min(0) @Max(100_000_000) price: number;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() @MaxLength(500) thumb?: string;
  @IsOptional() @IsString() @MaxLength(500) cover?: string;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1023) mapX?: number;
  @IsOptional() @IsInt() @Min(0) @Max(889) mapY?: number;
  @IsOptional() @IsNumber() lat?: number;
  @IsOptional() @IsNumber() lng?: number;
}

export class UpdateEventDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(150) title?: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsOptional() @IsIn(CATEGORIES) category?: CategoryKey;
  @IsOptional() @IsDateString() start?: string;
  @IsOptional() @IsDateString() end?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(200) venue?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(300) address?: string;
  @IsOptional() @IsInt() @Min(0) @Max(100_000_000) price?: number;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() @MaxLength(500) thumb?: string;
  @IsOptional() @IsString() @MaxLength(500) cover?: string;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
}

export class InviteDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @IsString({ each: true }) userIds: string[];
}

export class ReviewDto {
  @IsInt() @Min(1) @Max(5) rating: number;
  @IsString() @MinLength(1) @MaxLength(2000) content: string;
}

