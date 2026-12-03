import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class OpenConversationDto {
  /** Người muốn nhắn tin (vd. người tổ chức) */
  @IsString() userId: string;
}

export class SendMessageDto {
  @IsIn(['text', 'image', 'file', 'voice']) kind: 'text' | 'image' | 'file' | 'voice';
  @IsOptional() @IsString() @MaxLength(5000) text?: string;
  /** URL tệp đã tải lên qua POST /uploads */
  @IsOptional() @IsString() @MaxLength(1000) uri?: string;
  @IsOptional() @IsString() @MaxLength(255) fileName?: string;
  @IsOptional() @IsInt() @Min(0) fileSize?: number;
  @IsOptional() @IsString() @MaxLength(255) mimeType?: string;
  @IsOptional() @IsInt() @Min(0) width?: number;
  @IsOptional() @IsInt() @Min(0) height?: number;
  @IsOptional() @IsInt() @Min(0) duration?: number;
  @IsOptional() @IsString() replyToId?: string;
  @IsOptional() @IsString() @MaxLength(300) replyPreview?: string;
  /** Id tạm phía app, server trả lại để app thay tin nhắn "đang gửi" */
  @IsOptional() @IsString() @MaxLength(100) clientId?: string;
}

export class CallLogDto {
  @IsIn(['voice', 'video']) callType: 'voice' | 'video';
  /** Thời lượng (giây); 0 = cuộc gọi nhỡ */
  @IsInt() @Min(0) duration: number;
}
