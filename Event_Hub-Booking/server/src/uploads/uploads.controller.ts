import { Controller, HttpStatus, Post, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { mkdirSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { diskStorage } from 'multer';

import { AppError } from '../common/errors.js';
import { config } from '../config.js';

export const uploadRoot = resolve(config.uploadDir);
mkdirSync(uploadRoot, { recursive: true });

/**
 * Tải tệp lên (ảnh, tệp đính kèm, ghi âm trong chat; ảnh sự kiện/avatar).
 * multipart/form-data, trường "file". Trả về URL công khai để gửi kèm tin nhắn.
 * Chạy thật nhiều máy chủ: thay bằng S3/MinIO (presigned URL).
 */
@Controller('uploads')
export class UploadsController {
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadRoot,
        filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).slice(0, 10).toLowerCase()}`),
      }),
      limits: { fileSize: config.maxUploadMb * 1024 * 1024 },
    }),
  )
  upload(@UploadedFile() file: Express.Multer.File | undefined, @Req() req: Request) {
    if (!file) throw new AppError('errors.badRequest', HttpStatus.BAD_REQUEST);
    const base = config.publicUrl || `${req.protocol}://${req.get('host')}`;
    return {
      url: `${base}/uploads/${file.filename}`,
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
    };
  }
}
