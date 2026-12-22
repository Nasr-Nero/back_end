import {
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import type { LoginDto, RegisterDto } from './auth.dto';
import type { AccountRole, AuthenticatedUser } from './auth.types';

const scrypt = promisify(scryptCallback);
const TOKEN_LIFETIME_SECONDS = 60 * 60 * 24 * 7;

interface AuthAccountRow {
  id: number;
  email: string;
  role: AccountRole;
  password_hash: string;
}

interface TokenPayload {
  sub: number;
  email: string;
  role: AccountRole;
  exp: number;
}

@Injectable()
export class AuthService {
  private readonly jwtSecret =
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production' ? undefined : randomBytes(32));

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async register(input: RegisterDto): Promise<AuthenticatedUser> {
    const passwordHash = await this.hashPassword(input.password);
    try {
      const result = await this.pool.query<AuthAccountRow>(
        `INSERT INTO auth_users
          (first_name, last_name, email, phone, profession, password_hash, role)
         VALUES ($1, $2, LOWER($3), $4, $5, $6, $7)
         RETURNING id, email, role`,
        [
          input.firstName,
          input.lastName,
          input.email,
          input.phone,
          input.profession,
          passwordHash,
          input.role || 'CLIENT',
        ],
      );

      const row = result.rows[0];
      return { id: row.id, email: row.email, role: row.role };
    } catch (error) {
      if (isPostgresError(error, '23505')) {
        throw new ConflictException('Cette adresse e-mail est déjà utilisée');
      }
      throw error;
    }
  }

  async login(input: LoginDto): Promise<AuthenticatedUser> {
    const result = await this.pool.query<AuthAccountRow>(
      `SELECT id, email, role, password_hash
       FROM auth_users
       WHERE email = LOWER($1)`,
      [input.identifier],
    );

    const account = result.rows[0];
    if (!account || !(await this.verifyPassword(input.password, account.password_hash))) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    return { id: account.id, email: account.email, role: account.role };
  }

  createToken(user: AuthenticatedUser): string {
    const now = Math.floor(Date.now() / 1000);
    const header = encodeBase64Url({ alg: 'HS256', typ: 'JWT' });
    const payload = encodeBase64Url({
      sub: user.id,
      email: user.email,
      role: user.role,
      iat: now,
      exp: now + TOKEN_LIFETIME_SECONDS,
    });
    const unsignedToken = `${header}.${payload}`;
    return `${unsignedToken}.${this.sign(unsignedToken)}`;
  }

  verifyToken(token: string): AuthenticatedUser {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Session invalide');
    }

    const unsignedToken = `${parts[0]}.${parts[1]}`;
    const expectedSignature = Buffer.from(this.sign(unsignedToken));
    const actualSignature = Buffer.from(parts[2]);
    if (
      expectedSignature.length !== actualSignature.length ||
      !timingSafeEqual(expectedSignature, actualSignature)
    ) {
      throw new UnauthorizedException('Session invalide');
    }

    try {
      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64url').toString('utf8'),
      ) as TokenPayload;
      if (
        !Number.isInteger(payload.sub) ||
        typeof payload.email !== 'string' ||
        !['CLIENT', 'PROVIDER'].includes(payload.role) ||
        !Number.isInteger(payload.exp) ||
        payload.exp <= Math.floor(Date.now() / 1000)
      ) {
        throw new UnauthorizedException('Session expirée ou invalide');
      }
      return { id: payload.sub, email: payload.email, role: payload.role };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Session invalide');
    }
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${derivedKey.toString('hex')}`;
  }

  private async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) {
      return false;
    }

    const storedKey = Buffer.from(keyHex, 'hex');
    const candidateKey = (await scrypt(password, salt, storedKey.length)) as Buffer;
    return (
      storedKey.length === candidateKey.length &&
      timingSafeEqual(storedKey, candidateKey)
    );
  }

  private sign(value: string): string {
    if (!this.jwtSecret) {
      throw new InternalServerErrorException(
        'JWT_SECRET doit être configuré pour activer l’authentification',
      );
    }
    return createHmac('sha256', this.jwtSecret).update(value).digest('base64url');
  }
}

function encodeBase64Url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function isPostgresError(
  error: unknown,
  code: string,
): error is { code: string } {
  return typeof error === 'object' && error !== null && 'code' in error &&
    (error as { code?: string }).code === code;
}
