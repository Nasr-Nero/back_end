import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Pool } from 'pg';
import type { AuthenticatedUser } from '../auth/auth.types';
import { TasksService } from './tasks.service';
import type { CreateQuizDto, CreateTaskDto } from './tasks.dto';

const CLIENT: AuthenticatedUser = { id: 7, email: 'client@example.com', role: 'CLIENT' };
const TASK_ROW = {
  id: 4,
  offer_id: 3,
  title: 'Intégration',
  description: 'Intégrer la page',
  deadline: '2027-01-10',
  skills: ['React'],
  level: 'Confirmé',
  currency: 'XOF',
  budget_min: 1000,
  budget_max: 2000,
  attachment_ids: [],
};
const TASK_INPUT = {
  title: 'Intégration',
  description: 'Intégrer la page',
  deadline: '2027-01-10',
  skills: ['React'],
  level: 'Confirmé',
  currency: 'XOF',
  budgetMin: 1000,
  budgetMax: 2000,
} satisfies CreateTaskDto;
const QUIZ_ROW = {
  id: 9,
  task_id: 4,
  title: 'Quiz React',
  questions: [
    {
      id: 'q1',
      prompt: 'Question ?',
      options: [
        { id: 'a', label: 'Oui', correct: true },
        { id: 'b', label: 'Non', correct: false },
      ],
    },
  ],
};

describe('US-07 Tâches et quiz des offres', () => {
  it('Given tasks in the database, When they are listed for an offer, Then they are mapped to API records', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [TASK_ROW] });
    const service = new TasksService({ query } as unknown as Pool);

    const result = await service.listForOffer(3);

    expect(result).toEqual([
      {
        id: 4,
        offerId: 3,
        title: 'Intégration',
        description: 'Intégrer la page',
        deadline: '2027-01-10',
        skills: ['React'],
        level: 'Confirmé',
        currency: 'XOF',
        budgetMin: 1000,
        budgetMax: 2000,
        attachmentIds: [],
      },
    ]);
  });

  it('Given a maximum budget below the minimum, When a task is created, Then a conflict is reported', async () => {
    const query = jest.fn();
    const service = new TasksService({ query } as unknown as Pool);

    const promise = service.create(3, { ...TASK_INPUT, budgetMax: 500 }, CLIENT);

    await expect(promise).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given an offer owned by someone else, When a task is created, Then the offer is reported as missing', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [], rowCount: 0 });
    const service = new TasksService({ query } as unknown as Pool);

    const promise = service.create(3, TASK_INPUT, CLIENT);

    await expect(promise).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an unknown attachment, When a task is created with it, Then the attachments are reported as missing', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: 3 }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [], rowCount: 0 });
    const service = new TasksService({ query } as unknown as Pool);

    const promise = service.create(3, { ...TASK_INPUT, attachmentIds: ['00000000-0000-4000-8000-000000000001'] }, CLIENT);

    await expect(promise).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given valid task data with attachments, When a task is created, Then the created record is returned', async () => {
    const attachmentId = '00000000-0000-4000-8000-000000000001';
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: 3 }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [{ id: attachmentId }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [{ ...TASK_ROW, attachment_ids: [attachmentId] }] });
    const service = new TasksService({ query } as unknown as Pool);

    const result = await service.create(3, { ...TASK_INPUT, attachmentIds: [attachmentId] }, CLIENT);

    expect(result.attachmentIds).toEqual([attachmentId]);
  });

  it('Given valid task data without attachments, When a task is created, Then the owner is persisted', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: 3 }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [TASK_ROW] });
    const service = new TasksService({ query } as unknown as Pool);

    await service.create(3, TASK_INPUT, CLIENT);

    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('INSERT INTO tasks'),
      [3, 'Intégration', 'Intégrer la page', '2027-01-10', ['React'], 'Confirmé', 'XOF', 1000, 2000, []],
    );
  });

  it('Given a task owned by someone else, When a quiz is created, Then the task is reported as missing', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [], rowCount: 0 });
    const service = new TasksService({ query } as unknown as Pool);
    const quizInput = { title: 'Quiz', questions: QUIZ_ROW.questions } as CreateQuizDto;

    const promise = service.createQuiz(4, quizInput, CLIENT);

    await expect(promise).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a valid quiz request, When the quiz is created, Then the saved quiz is returned', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: 4 }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [QUIZ_ROW] });
    const service = new TasksService({ query } as unknown as Pool);
    const quizInput = { title: 'Quiz React', questions: QUIZ_ROW.questions } as CreateQuizDto;

    const result = await service.createQuiz(4, quizInput, CLIENT);

    expect(result).toEqual(QUIZ_ROW);
  });

  it('Given an existing quiz for the task, When the quiz is created again, Then a conflict is reported', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: 4 }], rowCount: 1 })
      .mockRejectedValueOnce({ code: '23505' });
    const service = new TasksService({ query } as unknown as Pool);
    const quizInput = { title: 'Quiz React', questions: QUIZ_ROW.questions } as CreateQuizDto;

    const promise = service.createQuiz(4, quizInput, CLIENT);

    await expect(promise).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a database failure while creating a quiz, When the quiz is created, Then the error is propagated', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: 4 }], rowCount: 1 })
      .mockRejectedValueOnce(new Error('insert failed'));
    const service = new TasksService({ query } as unknown as Pool);
    const quizInput = { title: 'Quiz React', questions: QUIZ_ROW.questions } as CreateQuizDto;

    const promise = service.createQuiz(4, quizInput, CLIENT);

    await expect(promise).rejects.toThrow('insert failed');
  });

  it('Given no quiz for a task, When the quiz is requested, Then the quiz is reported as missing', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [] });
    const service = new TasksService({ query } as unknown as Pool);

    const promise = service.getQuiz(4);

    await expect(promise).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a quiz for a task, When the quiz is requested, Then correct answers are stripped from the options', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [QUIZ_ROW] });
    const service = new TasksService({ query } as unknown as Pool);

    const result = await service.getQuiz(4);

    expect(result.questions).toEqual([
      { id: 'q1', prompt: 'Question ?', options: [{ id: 'a', label: 'Oui' }, { id: 'b', label: 'Non' }] },
    ]);
  });
});
