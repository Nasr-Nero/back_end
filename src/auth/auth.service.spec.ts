import { UnauthorizedException } from '@nestjs/common';
import type { Pool } from 'pg';
import { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';

describe('AuthService', () => {
  const originalSecret = process.env.JWT_SECRET;
  let authService: AuthService;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret-with-more-than-32-bytes-long';
    authService = new AuthService({} as Pool);
  });

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  it('verifies tokens it signs', () => {
    const user: AuthenticatedUser = {
      id: 12,
      email: 'provider@example.com',
      role: 'PROVIDER',
    };

    expect(authService.verifyToken(authService.createToken(user))).toEqual(user);
  });

  it('rejects a token whose payload was changed', () => {
    const token = authService.createToken({
      id: 12,
      email: 'provider@example.com',
      role: 'PROVIDER',
    });
    const [header, payload, signature] = token.split('.');
    const changedPayload = `${payload.slice(0, -1)}${payload.endsWith('a') ? 'b' : 'a'}`;

    expect(() =>
      authService.verifyToken(`${header}.${changedPayload}.${signature}`),
    ).toThrow(UnauthorizedException);
  });
});
