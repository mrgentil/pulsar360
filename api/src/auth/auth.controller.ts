import { Body, Controller, Get, HttpCode, Param, Patch, Post, Put, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { CurrentUser, type AuthUser } from '../common/current-user';
import { AuthService, type OAuthProfile } from './auth.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { OnboardingDto, ProfileDto } from './dto/profile.dto';
import { OAuthGuard } from './oauth.guard';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtRolesGuard } from './jwt-roles.guard';
import { JwtAuthGuard } from './jwt.guard';
import { Roles } from './roles.decorator';

type OAuthRequest = { user: OAuthProfile; query: Record<string, unknown> };

const perMinute = (limit: number) => Throttle({ default: { limit, ttl: 60_000 } });

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @perMinute(5)
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @perMinute(10)
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @perMinute(20)
  @Get('verify-email')
  verifyEmail(@Query('token') token: string) {
    return this.auth.verifyEmail(String(token ?? ''));
  }

  @perMinute(3)
  @Post('resend')
  resend(@Body() dto: ForgotPasswordDto) {
    return this.auth.resend(dto.email);
  }

  @perMinute(3)
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @perMinute(10)
  @HttpCode(200)
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.password);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @perMinute(20)
  @Patch('me')
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: ProfileDto) {
    return this.auth.updateProfile(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @perMinute(10)
  @HttpCode(200)
  @Post('onboarding')
  onboarding(@CurrentUser() user: AuthUser, @Body() dto: OnboardingDto) {
    return this.auth.onboarding(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @Post('logout')
  logout(@CurrentUser() user: AuthUser) {
    return this.auth.logout(user);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @Post('refresh')
  refresh(@CurrentUser() user: AuthUser) {
    return this.auth.refresh(user);
  }

  @Get('google')
  @UseGuards(OAuthGuard('google'))
  googleAuth() {
    /* redirection vers Google */
  }

  @Get('google/callback')
  @UseGuards(OAuthGuard('google'))
  googleCallback(@Req() req: OAuthRequest, @Res() res: Response) {
    return this.finishOAuth(req, res);
  }

  @Get('facebook')
  @UseGuards(OAuthGuard('facebook'))
  facebookAuth() {
    /* redirection vers Facebook */
  }

  @Get('facebook/callback')
  @UseGuards(OAuthGuard('facebook'))
  facebookCallback(@Req() req: OAuthRequest, @Res() res: Response) {
    return this.finishOAuth(req, res);
  }

  private async finishOAuth(req: OAuthRequest, res: Response) {
    const token = await this.auth.oauthLogin(req.user, this.auth.readIntent(req.query.state));
    const front = (process.env.FRONT_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
    // Après le # : le navigateur ne l'envoie ni au serveur, ni aux journaux, ni aux sites suivants
    return res.redirect(`${front}/auth/social/callback#token=${encodeURIComponent(token)}`);
  }

  // Administration de la plateforme. Le rôle OWNER d'un utilisateur est celui de la plateforme,
  // à ne pas confondre avec son rôle dans une marque (Member.role).
  @Get('users')
  @UseGuards(JwtRolesGuard)
  @Roles('OWNER')
  getAllUsers() {
    return this.auth.getAllUsers();
  }

  @Put('users/:id/role')
  @UseGuards(JwtRolesGuard)
  @Roles('OWNER')
  updateUserRole(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('role') role: string) {
    return this.auth.updateUserRole(user.id, id, role);
  }
}
