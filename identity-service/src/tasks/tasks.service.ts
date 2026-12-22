import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import type { AuthenticatedUser } from '../auth/auth.types';
import type { CreateQuizDto, CreateTaskDto } from './tasks.dto';

export interface TaskRecord {
  id: number;
  offerId: number;
  title: string;
  description: string;
  deadline: string;
  skills: string[];
  level: string;
  currency: string;
  budgetMin: number;
  budgetMax: number;
  attachmentIds: string[];
}

interface TaskRow {
  id: number;
  offer_id: number;
  title: string;
  description: string;
  deadline: string;
  skills: string[];
  level: string;
  currency: string;
  budget_min: number;
  budget_max: number;
  attachment_ids: string[];
}

@Injectable()
export class TasksService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async listForOffer(offerId: number): Promise<TaskRecord[]> {
    const result = await this.pool.query<TaskRow>(
      `SELECT id, offer_id, title, description, deadline, skills, level,
              currency, budget_min, budget_max, attachment_ids
       FROM tasks WHERE offer_id = $1 ORDER BY id`,
      [offerId],
    );
    return result.rows.map(mapTask);
  }

  async create(
    offerId: number,
    input: CreateTaskDto,
    user: AuthenticatedUser,
  ): Promise<TaskRecord> {
    if (input.budgetMax < input.budgetMin) {
      throw new ConflictException('Le budget maximum doit être supérieur au minimum');
    }

    const offer = await this.pool.query<{ id: number }>(
      'SELECT id FROM offers WHERE id = $1 AND owner_user_id = $2',
      [offerId, user.id],
    );
    if (!offer.rowCount) {
      throw new NotFoundException(`Offre #${offerId} introuvable`);
    }

    const attachmentIds = input.attachmentIds || [];
    if (attachmentIds.length) {
      const ownedAttachments = await this.pool.query<{ id: string }>(
        `SELECT id FROM uploads
         WHERE owner_user_id = $1 AND id = ANY($2::uuid[])`,
        [user.id, attachmentIds],
      );
      if (ownedAttachments.rowCount !== attachmentIds.length) {
        throw new NotFoundException('Une ou plusieurs pièces jointes sont introuvables');
      }
    }

    const result = await this.pool.query<TaskRow>(
      `INSERT INTO tasks
         (offer_id, title, description, deadline, skills, level, currency,
          budget_min, budget_max, attachment_ids)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, offer_id, title, description, deadline, skills, level,
                 currency, budget_min, budget_max, attachment_ids`,
      [
        offerId,
        input.title,
        input.description,
        input.deadline,
        input.skills,
        input.level,
        input.currency,
        input.budgetMin,
        input.budgetMax,
        attachmentIds,
      ],
    );
    return mapTask(result.rows[0]);
  }

  async createQuiz(taskId: number, input: CreateQuizDto, user: AuthenticatedUser) {
    const task = await this.pool.query<{ id: number }>(
      `SELECT t.id FROM tasks t
       JOIN offers o ON o.id = t.offer_id
       WHERE t.id = $1 AND o.owner_user_id = $2`,
      [taskId, user.id],
    );
    if (!task.rowCount) {
      throw new NotFoundException(`Tâche #${taskId} introuvable`);
    }

    try {
      const result = await this.pool.query<{
        id: number;
        task_id: number;
        title: string;
        questions: CreateQuizDto['questions'];
      }>(
        `INSERT INTO quizzes (task_id, title, questions)
         VALUES ($1, $2, $3)
         RETURNING id, task_id, title, questions`,
        [taskId, input.title, JSON.stringify(input.questions)],
      );
      return result.rows[0];
    } catch (error) {
      if (isPostgresError(error, '23505')) {
        throw new ConflictException('Un quiz existe déjà pour cette tâche');
      }
      throw error;
    }
  }

  async getQuiz(taskId: number) {
    const result = await this.pool.query<{
      id: number;
      task_id: number;
      title: string;
      questions: CreateQuizDto['questions'];
    }>(
      `SELECT id, task_id, title, questions FROM quizzes WHERE task_id = $1`,
      [taskId],
    );
    const quiz = result.rows[0];
    if (!quiz) {
      throw new NotFoundException(`Quiz de la tâche #${taskId} introuvable`);
    }

    return {
      ...quiz,
      questions: quiz.questions.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        options: question.options.map(({ id, label }) => ({ id, label })),
      })),
    };
  }
}

function mapTask(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    offerId: row.offer_id,
    title: row.title,
    description: row.description,
    deadline: row.deadline,
    skills: row.skills,
    level: row.level,
    currency: row.currency,
    budgetMin: row.budget_min,
    budgetMax: row.budget_max,
    attachmentIds: row.attachment_ids,
  };
}

function isPostgresError(
  error: unknown,
  code: string,
): error is { code: string } {
  return typeof error === 'object' && error !== null && 'code' in error &&
    (error as { code?: string }).code === code;
}
