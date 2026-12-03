import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Lỗi nghiệp vụ trả về khóa i18n của app (vd. "errors.noAccount"),
 * để app dịch theo ngôn ngữ đang chọn.
 */
export class AppError extends HttpException {
  constructor(key: string, status: HttpStatus = HttpStatus.BAD_REQUEST, params?: Record<string, string | number>) {
    super({ statusCode: status, message: key, params }, status);
  }
}
