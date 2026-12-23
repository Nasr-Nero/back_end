import {
  Global,
  Inject,
  Injectable,
  Module,
  OnApplicationShutdown,
} from '@nestjs/common';
import { Pool } from 'pg';

export const PG_POOL = Symbol('PG_POOL');
const INITIAL_SCHEMA_MIGRATION = '001_initial_schema';

@Injectable()
class DatabasePoolShutdown implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: async () => {
        const pool = process.env.DATABASE_URL
          ? new Pool({ connectionString: process.env.DATABASE_URL })
          : new Pool({
              host: process.env.DB_HOST || process.env.DATABASE_HOST || '127.0.0.1',
              port: Number(process.env.DB_PORT || process.env.DATABASE_PORT) || 5432,
              user:
                process.env.DB_USER ||
                process.env.DATABASE_USER ||
                process.env.POSTGRES_USER ||
                'postgres',
              password:
                process.env.DB_PASSWORD ||
                process.env.DATABASE_PASSWORD ||
                process.env.POSTGRES_PASSWORD ||
                'postgres',
              database:
                process.env.DB_NAME ||
                process.env.DATABASE_NAME ||
                process.env.POSTGRES_DB ||
                'taskd',
            });

        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query('SELECT pg_advisory_xact_lock($1)', [482903]);
          await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
              migration_id VARCHAR(120) PRIMARY KEY,
              applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
          `);
          const migration = await client.query(
            'SELECT 1 FROM schema_migrations WHERE migration_id = $1',
            [INITIAL_SCHEMA_MIGRATION],
          );

          if (!migration.rowCount) {
            await client.query(`
            CREATE TABLE IF NOT EXISTS users (
              id SERIAL PRIMARY KEY,
              full_name VARCHAR(255) NOT NULL,
              phone VARCHAR(40) NOT NULL,
              role VARCHAR(30) NOT NULL DEFAULT 'CLIENT',
              city VARCHAR(120) NOT NULL
            );

            CREATE TABLE IF NOT EXISTS auth_users (
              id SERIAL PRIMARY KEY,
              first_name VARCHAR(120) NOT NULL,
              last_name VARCHAR(120) NOT NULL,
              email VARCHAR(255) NOT NULL UNIQUE,
              phone VARCHAR(40) NOT NULL,
              profession VARCHAR(160) NOT NULL,
              password_hash TEXT NOT NULL,
              role VARCHAR(20) NOT NULL CHECK (role IN ('CLIENT', 'PROVIDER')),
              created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS offers (
              id SERIAL PRIMARY KEY,
              title VARCHAR(255) NOT NULL,
              city VARCHAR(120) NOT NULL,
              budget INTEGER NOT NULL CHECK (budget > 0),
              status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
              owner_user_id INTEGER REFERENCES auth_users(id) ON DELETE SET NULL,
              created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            ALTER TABLE offers
              ADD COLUMN IF NOT EXISTS owner_user_id INTEGER
              REFERENCES auth_users(id) ON DELETE SET NULL;

            CREATE TABLE IF NOT EXISTS tasks (
              id SERIAL PRIMARY KEY,
              offer_id INTEGER NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
              title VARCHAR(255) NOT NULL,
              description TEXT NOT NULL,
              deadline DATE NOT NULL,
              skills TEXT[] NOT NULL DEFAULT '{}',
              level VARCHAR(30) NOT NULL,
              currency VARCHAR(3) NOT NULL,
              budget_min INTEGER NOT NULL CHECK (budget_min > 0),
              budget_max INTEGER NOT NULL CHECK (budget_max >= budget_min),
              attachment_ids UUID[] NOT NULL DEFAULT '{}',
              created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS quizzes (
              id SERIAL PRIMARY KEY,
              task_id INTEGER NOT NULL UNIQUE REFERENCES tasks(id) ON DELETE CASCADE,
              title VARCHAR(255) NOT NULL,
              questions JSONB NOT NULL,
              created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS applications (
              id SERIAL PRIMARY KEY,
              offer_id INTEGER NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
              applicant_user_id INTEGER NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
              proposed_rate INTEGER NOT NULL CHECK (proposed_rate > 0),
              status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
              created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
              UNIQUE (offer_id, applicant_user_id)
            );

            CREATE TABLE IF NOT EXISTS uploads (
              id UUID PRIMARY KEY,
              owner_user_id INTEGER NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
              storage_name VARCHAR(80) NOT NULL UNIQUE,
              original_name VARCHAR(255) NOT NULL,
              mime_type VARCHAR(120) NOT NULL,
              size_bytes INTEGER NOT NULL,
              created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
          `);
            await client.query(
              'INSERT INTO schema_migrations (migration_id) VALUES ($1)',
              [INITIAL_SCHEMA_MIGRATION],
            );
          }
          await client.query('COMMIT');
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally {
          client.release();
        }

        return pool;
      },
    },
    DatabasePoolShutdown,
  ],
  exports: [PG_POOL],
})
export class DatabaseModule {}