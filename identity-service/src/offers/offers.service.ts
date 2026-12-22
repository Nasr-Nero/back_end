import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

export interface TaskDOffer {
  id: number;
  title: string;
  city: string;
  budget: number;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
}

export class CreateOfferDto {
  title: string;
  city: string;
  budget: number;
}

@Injectable()
export class OffersService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(): Promise<TaskDOffer[]> {
    const result = await this.pool.query<TaskDOffer>(
      'SELECT id, title, city, budget, status FROM offers ORDER BY id ASC',
    );
    return result.rows;
  }

  async create(input: CreateOfferDto, ownerUserId: number): Promise<TaskDOffer> {
    const result = await this.pool.query<TaskDOffer>(
      `INSERT INTO offers (title, city, budget, owner_user_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, city, budget, status`,
      [input.title, input.city, Number(input.budget), ownerUserId],
    );
    return result.rows[0];
  }
}
