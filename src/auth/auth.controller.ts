import {
  Body,
  Controller,
  Get,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from './auth.decorators';
import { JwtAuthGuard } from './auth.guards';
import { LoginDto, RegisterDto } from './auth.dto';
import { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';

const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

function getSessionCookieName(): string {
  return process.env.SESSION_COOKIE_NAME || 'taskd_session';
}

function isSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE !== undefined) {
    return process.env.COOKIE_SECURE === 'true';
  }
  return process.env.NODE_ENV === 'production';
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(
    @Body() input: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const user = await this.authService.register(input);
    this.setSessionCookie(response, this.authService.createToken(user));
    return { user };
  }

  @Post('login')
  async login(
    @Body() input: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const user = await this.authService.login(input);
    this.setSessionCookie(response, this.authService.createToken(user));
    return { user };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getCurrentUser(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) response: Response) {
    const secure = isSecureCookie();
    response.clearCookie(getSessionCookieName(), {
      httpOnly: true,
      secure,
      sameSite: secure ? 'none' : 'lax',
      path: '/',
    });
    return { message: 'Session fermée' };
  }

  private setSessionCookie(response: Response, token: string): void {
    const secure = isSecureCookie();
    response.cookie(getSessionCookieName(), token, {
      httpOnly: true,
      secure,
      sameSite: secure ? 'none' : 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_MS,
    });
  }
}
