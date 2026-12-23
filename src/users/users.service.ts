import { Inject, Injectable } from '@nestjs/common';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

export interface TaskDUser {
  id: number;
  fullName: string;
  phone: string;
  role: 'CLIENT' | 'PROVIDER';
  city: string;
}

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsOptional()
  @IsIn(['CLIENT', 'PROVIDER'])
  role?: 'CLIENT' | 'PROVIDER';

  @IsString()
  @IsNotEmpty()
  city!: string;
}

@Injectable()
export class UsersService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(): Promise<TaskDUser[]> {
    const result = await this.pool.query<{
      id: number;
      full_name: string;
      phone: string;
      role: 'CLIENT' | 'PROVIDER';
      city: string;
    }>('SELECT id, full_name, phone, role, city FROM users ORDER BY id ASC');

    return result.rows.map(mapUser);
  }

  async create(input: CreateUserDto): Promise<TaskDUser> {
    const result = await this.pool.query<{
      id: number;
      full_name: string;
      phone: string;
      role: 'CLIENT' | 'PROVIDER';
      city: string;
    }>(
      `INSERT INTO users (full_name, phone, role, city)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, phone, role, city`,
      [input.fullName, input.phone, input.role || 'CLIENT', input.city],
    );

    return mapUser(result.rows[0]);
  }
}

function mapUser(row: {
  id: number;
  full_name: string;
  phone: string;
  role: 'CLIENT' | 'PROVIDER';
  city: string;
}): TaskDUser {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    role: row.role,
    city: row.city,
  };
}