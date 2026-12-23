import { ConflictException, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { createHmac, scryptSync } from 'node:crypto';
import type { Pool } from 'pg';
import { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';

const TEST_SECRET = 'test-secret-with-more-than-32-bytes-long';
const PROVIDER: AuthenticatedUser = {
  id: 12,
  email: 'provider@example.com',
  role: 'PROVIDER',
};
const storedPassword = (password: string) =>
  `salt:${scryptSync(password, 'salt', 64).toString('hex')}`;

describe('US-02 Authentification des comptes', () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalNodeEnv = process.env.NODE_ENV;
  let authService: AuthService;
  let query: jest.Mock;

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.NODE_ENV = 'test';
    query = jest.fn();
    authService = new AuthService({ query } as unknown as Pool);
  });

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  it('Given a signed token, When it is verified, Then the authenticated user is returned', () => {
    const token = authService.createToken(PROVIDER);

    const result = authService.verifyToken(token);

    expect(result).toEqual(PROVIDER);
  });

  it('Given a token with a changed payload, When it is verified, Then it is rejected', async () => {
    const token = authService.createToken(PROVIDER);
    const [header, payload, signature] = token.split('.');
    const changedPayload = `${payload.slice(0, -1)}${payload.endsWith('a') ? 'b' : 'a'}`;
    const tamperedToken = `${header}.${changedPayload}.${signature}`;

    const promise = Promise.resolve().then(() => authService.verifyToken(tamperedToken));

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given a malformed token, When it is verified, Then it is rejected', async () => {
    const malformedToken = 'not.a-valid-token';

    const promise = Promise.resolve().then(() => authService.verifyToken(malformedToken));

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given an expired token, When it is verified, Then it is rejected', () => {
    const token = authService.createToken(PROVIDER);
    const now = Date.now();
    const dateSpy = jest.spyOn(Date, 'now').mockReturnValue(now + 8 * 24 * 60 * 60 * 1000);
    let caught: unknown;

    try {
      authService.verifyToken(token);
    } catch (error) {
      caught = error;
    }

    dateSpy.mockRestore();
    expect(caught).toBeInstanceOf(UnauthorizedException);
  });

  it('Given a correctly signed token with invalid claims, When it is verified, Then it is rejected', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ sub: 'invalid', email: 'a@b.c', role: 'CLIENT', exp: 9999999999 })).toString('base64url');
    const signature = createHmac('sha256', TEST_SECRET).update(`${header}.${payload}`).digest('base64url');
    const token = `${header}.${payload}.${signature}`;

    const promise = Promise.resolve().then(() => authService.verifyToken(token));

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given a token signed without a configured secret, When signing is attempted, Then it fails', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    const serviceWithoutSecret = new AuthService({} as Pool);
    let caught: unknown;

    try {
      serviceWithoutSecret.createToken(PROVIDER);
    } catch (error) {
      caught = error;
    }

    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = TEST_SECRET;
    expect(caught).toBeInstanceOf(InternalServerErrorException);
  });

  it('Given valid registration data, When the user registers, Then the created account is returned', async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 5, email: 'awa@example.com', role: 'CLIENT' }] });

    const result = await authService.register({
      firstName: 'Awa',
      lastName: 'Diallo',
      email: 'awa@example.com',
      phone: '+22900000000',
      profession: 'Dev',
      password: 'password123',
    });

    expect(result).toEqual({ id: 5, email: 'awa@example.com', role: 'CLIENT' });
  });

  it('Given registration without a role, When the user registers, Then the CLIENT role is persisted', async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 6, email: 'kofi@example.com', role: 'CLIENT' }] });

    await authService.register({
      firstName: 'Kofi',
      lastName: 'Mensah',
      email: 'kofi@example.com',
      phone: '+22900000001',
      profession: 'Designer',
      password: 'password123',
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO auth_users'),
      expect.arrayContaining(['Kofi', 'CLIENT']),
    );
  });

  it('Given an already used email, When the user registers, Then a conflict is reported', async () => {
    query.mockRejectedValueOnce({ code: '23505' });

    const promise = authService.register({
      firstName: 'Awa',
      lastName: 'Diallo',
      email: 'awa@example.com',
      phone: '+22900000000',
      profession: 'Dev',
      password: 'password123',
    });

    await expect(promise).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a database failure during registration, When the user registers, Then the error is propagated', async () => {
    query.mockRejectedValueOnce(new Error('database down'));

    const promise = authService.register({
      firstName: 'Awa',
      lastName: 'Diallo',
      email: 'awa@example.com',
      phone: '+22900000000',
      profession: 'Dev',
      password: 'password123',
    });

    await expect(promise).rejects.toThrow('database down');
  });

  it('Given valid credentials, When the user logs in, Then the account is returned', async () => {
    query.mockResolvedValueOnce({
      rows: [{ id: 12, email: 'provider@example.com', role: 'PROVIDER', password_hash: storedPassword('password123') }],
    });

    const result = await authService.login({ identifier: 'provider@example.com', password: 'password123' });

    expect(result).toEqual(PROVIDER);
  });

  it('Given an unknown account, When the user logs in, Then the login is rejected', async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const promise = authService.login({ identifier: 'unknown@example.com', password: 'password123' });

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given a wrong password, When the user logs in, Then the login is rejected', async () => {
    query.mockResolvedValueOnce({
      rows: [{ id: 12, email: 'provider@example.com', role: 'PROVIDER', password_hash: storedPassword('password123') }],
    });

    const promise = authService.login({ identifier: 'provider@example.com', password: 'wrongpassword' });

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given a malformed stored password hash, When the user logs in, Then the login is rejected', async () => {
    query.mockResolvedValueOnce({
      rows: [{ id: 12, email: 'provider@example.com', role: 'PROVIDER', password_hash: 'broken' }],
    });

    const promise = authService.login({ identifier: 'provider@example.com', password: 'password123' });

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
