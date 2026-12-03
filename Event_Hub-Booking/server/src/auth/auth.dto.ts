import { IsEmail, IsIn, IsOptional, IsString, Length, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @MinLength(1) @MaxLength(80) name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(6) @MaxLength(100) password: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() @MinLength(1) password: string;
}

export class VerifyOtpDto {
  @IsEmail() email: string;
  @IsString() @Length(4, 4) code: string;
}

export class ResendOtpDto {
  @IsEmail() email: string;
  @IsOptional() @IsIn(['signup', 'reset']) purpose?: 'signup' | 'reset';
}

export class ForgotPasswordDto {
  @IsEmail() email: string;
}

export class ResetPasswordDto {
  @IsEmail() email: string;
  @IsString() @Length(4, 4) code: string;
  @IsString() @MinLength(6) @MaxLength(100) password: string;
}

export class SocialDto {
  @IsIn(['google', 'facebook']) provider: 'google' | 'facebook';
  /** Token của nhà cung cấp (chưa kiểm tra ở bản demo, xem README). */
  @IsOptional() @IsString() token?: string;
}

export class RefreshDto {
  @IsString() refreshToken: string;
}
