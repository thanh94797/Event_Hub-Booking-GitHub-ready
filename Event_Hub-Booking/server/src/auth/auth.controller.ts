import { Body, Controller, HttpCode, Post } from '@nestjs/common';

import { Public } from '../common/public.decorator.js';
import { AuthService } from './auth.service.js';
import { ForgotPasswordDto, LoginDto, RefreshDto, RegisterDto, ResendOtpDto, ResetPasswordDto, SocialDto, VerifyOtpDto } from './auth.dto.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() b: RegisterDto) {
    return this.auth.register(b.name, b.email, b.password);
  }

  @Post('verify-otp') @HttpCode(200)
  verify(@Body() b: VerifyOtpDto) {
    return this.auth.verifySignup(b.email, b.code);
  }

  @Post('resend-otp') @HttpCode(200)
  resend(@Body() b: ResendOtpDto) {
    return this.auth.resendOtp(b.email, b.purpose);
  }

  @Post('login') @HttpCode(200)
  login(@Body() b: LoginDto) {
    return this.auth.login(b.email, b.password);
  }

  @Post('social') @HttpCode(200)
  social(@Body() b: SocialDto) {
    return this.auth.social(b.provider);
  }

  @Post('forgot-password') @HttpCode(200)
  forgot(@Body() b: ForgotPasswordDto) {
    return this.auth.forgotPassword(b.email);
  }

  @Post('reset-password') @HttpCode(200)
  reset(@Body() b: ResetPasswordDto) {
    return this.auth.resetPassword(b.email, b.code, b.password);
  }

  @Post('refresh') @HttpCode(200)
  refresh(@Body() b: RefreshDto) {
    return this.auth.refresh(b.refreshToken);
  }

  @Post('logout') @HttpCode(200)
  logout(@Body() b: RefreshDto) {
    return this.auth.logout(b.refreshToken);
  }
}
