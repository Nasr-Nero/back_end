import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsPositive } from 'class-validator';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import type { AuthenticatedUser } from '../auth/auth.types';

export interface TaskDApplication {
  id: number;
  offerId: number;
  applicantUserId: number;
  applicantName: string;
  proposedRate: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: Date;
}

export class CreateApplicationDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  offerId!: number;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  proposedRate!: number;
}

interface ApplicationRow {
  id: number;
  offer_id: number;
  applicant_user_id: number;
  applicant_name: string;
  proposed_rate: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  created_at: Date;
}

@Injectable()
export class ApplicationsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(user: AuthenticatedUser): Promise<TaskDApplication[]> {
    const result =
      user.role === 'PROVIDER'
        ? await this.pool.query<ApplicationRow>(
            `SELECT a.id, a.offer_id, a.applicant_user_id,
                    CONCAT(u.first_name, ' ', u.last_name) AS applicant_name,
                    a.proposed_rate, a.status, a.created_at
             FROM applications a
             JOIN auth_users u ON u.id = a.applicant_user_id
             WHERE a.applicant_user_id = $1
             ORDER BY a.created_at DESC`,
            [user.id],
          )
        : await this.pool.query<ApplicationRow>(
            `SELECT a.id, a.offer_id, a.applicant_user_id,
                    CONCAT(u.first_name, ' ', u.last_name) AS applicant_name,
                    a.proposed_rate, a.status, a.created_at
             FROM applications a
             JOIN auth_users u ON u.id = a.applicant_user_id
             JOIN offers o ON o.id = a.offer_id
             WHERE o.owner_user_id = $1
             ORDER BY a.created_at DESC`,
            [user.id],
          );

    return result.rows.map(mapApplication);
  }

  async create(
    input: CreateApplicationDto,
    applicant: AuthenticatedUser,
  ): Promise<TaskDApplication> {
    const offer = await this.pool.query<{ status: string }>(
      'SELECT status FROM offers WHERE id = $1',
      [input.offerId],
    );
    if (!offer.rowCount) {
      throw new NotFoundException(`Offre #${input.offerId} introuvable`);
    }
    if (offer.rows[0].status !== 'OPEN') {
      throw new ConflictException('Cette offre n’accepte plus de candidatures');
    }

    try {
      const result = await this.pool.query<ApplicationRow>(
        `WITH created AS (
           INSERT INTO applications (offer_id, applicant_user_id, proposed_rate)
           VALUES ($1, $2, $3)
           RETURNING id, offer_id, applicant_user_id, proposed_rate, status, created_at
         )
         SELECT c.id, c.offer_id, c.applicant_user_id,
                CONCAT(u.first_name, ' ', u.last_name) AS applicant_name,
                c.proposed_rate, c.status, c.created_at
         FROM created c
         JOIN auth_users u ON u.id = c.applicant_user_id`,
        [input.offerId, applicant.id, input.proposedRate],
      );
      return mapApplication(result.rows[0]);
    } catch (error) {
      if (isPostgresError(error, '23505')) {
        throw new ConflictException('Vous avez déjà candidaté à cette offre');
      }
      throw error;
    }
  }
}

function mapApplication(row: ApplicationRow): TaskDApplication {
  return {
    id: row.id,
    offerId: row.offer_id,
    applicantUserId: row.applicant_user_id,
    applicantName: row.applicant_name,
    proposedRate: row.proposed_rate,
    status: row.status,
    createdAt: row.created_at,
  };
}

function isPostgresError(
  error: unknown,
  code: string,
): error is { code: string } {
  return typeof error === 'object' && error !== null && 'code' in error &&
    (error as { code?: string }).code === code;
}
