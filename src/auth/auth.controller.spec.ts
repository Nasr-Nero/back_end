import type { Response } from 'express';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import type { LoginDto, RegisterDto } from './auth.dto';
import type { AuthenticatedUser } from './auth.types';

const USER: AuthenticatedUser = { id: 12, email: 'provider@example.com', role: 'PROVIDER' };

describe('US-10 Endpoints d authentification', () => {
  const originalCookieSecure = process.env.COOKIE_SECURE;
  const originalCookieName = process.env.SESSION_COOKIE_NAME;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
    createToken: jest.Mock;
  };
  let controller: AuthController;
  let response: { cookie: jest.Mock; clearCookie: jest.Mock };

  beforeEach(() => {
    delete process.env.COOKIE_SECURE;
    delete process.env.SESSION_COOKIE_NAME;
    authService = {
      register: jest.fn().mockResolvedValue(USER),
      login: jest.fn().mockResolvedValue(USER),
      createToken: jest.fn().mockReturnValue('signed-token'),
    };
    controller = new AuthController(authService as unknown as AuthService);
    response = { cookie: jest.fn(), clearCookie: jest.fn() };
  });

  afterAll(() => {
    if (originalCookieSecure === undefined) {
      delete process.env.COOKIE_SECURE;
    } else {
      process.env.COOKIE_SECURE = originalCookieSecure;
    }
    if (originalCookieName === undefined) {
      delete process.env.SESSION_COOKIE_NAME;
    } else {
      process.env.SESSION_COOKIE_NAME = originalCookieName;
    }
  });

  it('Given a registration request, When the endpoint is called, Then the session cookie is set', async () => {
    const input = {} as RegisterDto;

    await controller.register(input, response as unknown as Response);

    expect(response.cookie).toHaveBeenCalledWith(
      'taskd_session',
      'signed-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', secure: false, path: '/' }),
    );
  });

  it('Given valid credentials, When login succeeds, Then the authenticated user is returned', async () => {
    const credentials = {} as LoginDto;

    const result = await controller.login(credentials, response as unknown as Response);

    expect(result).toEqual({ user: USER });
  });

  it('Given an authenticated request, When the current user endpoint is called, Then the request user is returned', () => {
    const user = USER;

    const result = controller.getCurrentUser(user);

    expect(result).toEqual({ user: USER });
  });

  it('Given no explicit cookie setting, When logout is called, Then the session cookie is cleared with lax options', () => {
    const fakeResponse = response as unknown as Response;

    const result = controller.logout(fakeResponse);

    expect({ result, call: response.clearCookie.mock.calls[0] }).toEqual({
      result: { message: 'Session fermée' },
      call: [
        'taskd_session',
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', secure: false, path: '/' }),
      ],
    });
  });

  it('Given secure cookies enabled, When logout is called, Then the cookie is cleared with secure and none options', () => {
    process.env.COOKIE_SECURE = 'true';

    controller.logout(response as unknown as Response);

    expect(response.clearCookie).toHaveBeenCalledWith(
      'taskd_session',
      expect.objectContaining({ httpOnly: true, sameSite: 'none', secure: true, path: '/' }),
    );
  });

  it('Given a custom session cookie name, When logout is called, Then the custom cookie is cleared', () => {
    process.env.SESSION_COOKIE_NAME = 'custom_session';

    controller.logout(response as unknown as Response);

    expect(response.clearCookie).toHaveBeenCalledWith('custom_session', expect.any(Object));
  });
});
