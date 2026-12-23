import { NotFoundException } from '@nestjs/common';
import { ExecutionService } from './execution.sevice';

describe('US-18 Exécution des missions', () => {
  it('Given executions, When they are listed, Then the execution list is returned', () => {
    const service = new ExecutionService();

    const result = service.findAll();

    expect(result).toHaveLength(1);
  });

  it('Given an existing execution, When it is found by id, Then it is returned', () => {
    const service = new ExecutionService();

    const result = service.findOne(1);

    expect(result.assignee).toBe('Koffi Mensah');
  });

  it('Given an unknown execution, When it is found by id, Then a not found error is raised', () => {
    const service = new ExecutionService();
    let caught: unknown;

    try {
      service.findOne(99);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(NotFoundException);
  });

  it('Given existing executions, When an execution is created, Then the next id is assigned', () => {
    const service = new ExecutionService();

    const result = service.create({ offerId: 2, assignee: 'Awa Diallo' });

    expect(result).toEqual({ id: 2, offerId: 2, assignee: 'Awa Diallo', status: 'ASSIGNED' });
  });

  it('Given no existing executions, When an execution is created, Then the first id is assigned', () => {
    const service = new ExecutionService();
    (service as unknown as { executions: unknown[] }).executions = [];

    const result = service.create({ offerId: 2, assignee: 'Awa Diallo' });

    expect(result.id).toBe(1);
  });

  it('Given an execution update, When it is applied, Then the fields are updated', () => {
    const service = new ExecutionService();

    const result = service.update(1, { assignee: 'Awa Diallo', status: 'COMPLETED' });

    expect(result).toMatchObject({ assignee: 'Awa Diallo', status: 'COMPLETED' });
  });

  it('Given a status update, When it is applied, Then the execution status changes', () => {
    const service = new ExecutionService();

    const result = service.updateStatus(1, 'ASSIGNED');

    expect(result.status).toBe('ASSIGNED');
  });
});
