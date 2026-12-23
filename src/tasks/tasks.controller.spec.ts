import type { AuthenticatedUser } from '../auth/auth.types';
import { TasksController } from './tasks.controller';
import type { TasksService } from './tasks.service';
import type { CreateQuizDto, CreateTaskDto } from './tasks.dto';

const CLIENT: AuthenticatedUser = { id: 7, email: 'client@example.com', role: 'CLIENT' };
const TASK = {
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
};

describe('US-08 Endpoints des tâches et quiz', () => {
  it('Given tasks in the service, When tasks are listed for an offer, Then the service result is returned', () => {
    const service = { listForOffer: jest.fn().mockReturnValue([TASK]) };
    const controller = new TasksController(service as unknown as TasksService);

    const result = controller.listForOffer(3);

    expect(result).toEqual([TASK]);
  });

  it('Given a task request, When the create endpoint is called, Then the service creates the task', () => {
    const service = { create: jest.fn().mockReturnValue(TASK) };
    const controller = new TasksController(service as unknown as TasksService);
    const input = { title: 'Intégration' } as CreateTaskDto;

    const result = controller.create(3, input, CLIENT);

    expect(result).toEqual(TASK);
  });

  it('Given a quiz request, When the quiz create endpoint is called, Then the service creates the quiz', () => {
    const quiz = { id: 9, task_id: 4, title: 'Quiz', questions: [] };
    const service = { createQuiz: jest.fn().mockReturnValue(quiz) };
    const controller = new TasksController(service as unknown as TasksService);
    const input = { title: 'Quiz' } as CreateQuizDto;

    const result = controller.createQuiz(4, input, CLIENT);

    expect(result).toEqual(quiz);
  });

  it('Given a task quiz, When the quiz endpoint is called, Then the service result is returned', () => {
    const quiz = { id: 9, task_id: 4, title: 'Quiz', questions: [] };
    const service = { getQuiz: jest.fn().mockReturnValue(quiz) };
    const controller = new TasksController(service as unknown as TasksService);

    const result = controller.getQuiz(4);

    expect(result).toEqual(quiz);
  });
});
