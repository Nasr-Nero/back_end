import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { JwtAuthGuard, RolesGuard } from './auth.guards';
import type { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';

const USER: AuthenticatedUser = { id: 12, email: 'provider@example.com', role: 'PROVIDER' };
const contextFor = (request: Record<string, unknown>): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => undefined,
    getClass: () => undefined,
  }) as unknown as ExecutionContext;

describe('US-11 Protection des routes authentifiées', () => {
  const originalCookieName = process.env.SESSION_COOKIE_NAME;

  afterAll(() => {
    if (originalCookieName === undefined) {
      delete process.env.SESSION_COOKIE_NAME;
    } else {
      process.env.SESSION_COOKIE_NAME = originalCookieName;
    }
  });

  it('Given a request without a session cookie, When the JWT guard runs, Then authentication is required', () => {
    const authService = { verifyToken: jest.fn() };
    const guard = new JwtAuthGuard(authService as unknown as AuthService);
    const context = contextFor({ headers: {} });
    let caught: unknown;

    try {
      guard.canActivate(context);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(UnauthorizedException);
  });

  it('Given a valid session cookie, When the JWT guard runs, Then the authenticated user is attached to the request', () => {
    const authService = { verifyToken: jest.fn().mockReturnValue(USER) };
    const guard = new JwtAuthGuard(authService as unknown as AuthService);
    const request: Record<string, unknown> = { headers: { cookie: 'other=1; taskd_session=signed' } };

    guard.canActivate(contextFor(request));

    expect(request.user).toEqual(USER);
  });

  it('Given a custom session cookie name, When the JWT guard runs, Then the custom cookie token is verified', () => {
    process.env.SESSION_COOKIE_NAME = 'custom_session';
    const authService = { verifyToken: jest.fn().mockReturnValue(USER) };
    const guard = new JwtAuthGuard(authService as unknown as AuthService);
    const request: Record<string, unknown> = { headers: { cookie: 'custom_session=custom-token' } };

    guard.canActivate(contextFor(request));

    expect(authService.verifyToken).toHaveBeenCalledWith('custom-token');
  });

  it('Given a route without role metadata, When the roles guard runs, Then access is allowed', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(undefined) };
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const result = guard.canActivate(contextFor({}));

    expect(result).toBe(true);
  });

  it('Given a required client role and a client user, When the roles guard runs, Then access is allowed', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['CLIENT']) };
    const guard = new RolesGuard(reflector as unknown as Reflector);
    const request = { user: { id: 7, email: 'client@example.com', role: 'CLIENT' } };

    const result = guard.canActivate(contextFor(request));

    expect(result).toBe(true);
  });

  it('Given a required client role and no user, When the roles guard runs, Then access is forbidden', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['CLIENT']) };
    const guard = new RolesGuard(reflector as unknown as Reflector);
    let caught: unknown;

    try {
      guard.canActivate(contextFor({}));
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ForbiddenException);
  });

  it('Given a required client role and a provider user, When the roles guard runs, Then access is forbidden', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['CLIENT']) };
    const guard = new RolesGuard(reflector as unknown as Reflector);
    let caught: unknown;

    try {
      guard.canActivate(contextFor({ user: USER }));
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ForbiddenException);
  });
});
