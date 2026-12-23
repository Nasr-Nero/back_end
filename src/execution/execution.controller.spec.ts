import { ExecutionController } from './execution.controller';
import type { CreateExecutionDto, ExecutionService, UpdateExecutionDto } from './execution.sevice';

const EXECUTION = { id: 1, offerId: 2, assignee: 'Koffi Mensah', status: 'IN_PROGRESS' as const };

describe('US-19 Endpoints d exécution', () => {
  it('Given executions in the service, When the list endpoint is called, Then the executions are returned', () => {
    const service = { findAll: jest.fn().mockReturnValue([EXECUTION]) };
    const controller = new ExecutionController(service as unknown as ExecutionService);

    const result = controller.findAll();

    expect(result).toEqual([EXECUTION]);
  });

  it('Given an execution id, When the detail endpoint is called, Then the execution is returned', () => {
    const service = { findOne: jest.fn().mockReturnValue(EXECUTION) };
    const controller = new ExecutionController(service as unknown as ExecutionService);

    const result = controller.findOne(1);

    expect(result).toEqual(EXECUTION);
  });

  it('Given an execution request, When the create endpoint is called, Then the created execution is returned', () => {
    const service = { create: jest.fn().mockReturnValue(EXECUTION) };
    const controller = new ExecutionController(service as unknown as ExecutionService);
    const data = { offerId: 2, assignee: 'Koffi Mensah' } as CreateExecutionDto;

    const result = controller.create(data);

    expect(result).toEqual(EXECUTION);
  });

  it('Given an update request, When the update endpoint is called, Then the updated execution is returned', () => {
    const service = { update: jest.fn().mockReturnValue(EXECUTION) };
    const controller = new ExecutionController(service as unknown as ExecutionService);
    const data = { status: 'COMPLETED' } as UpdateExecutionDto;

    const result = controller.update(1, data);

    expect(result).toEqual(EXECUTION);
  });
});
