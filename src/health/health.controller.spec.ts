import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { Pool } from 'pg';
import { HealthController } from './health.controller';

describe('US-09 Santé du service', () => {
  it('Given a reachable database, When the health endpoint is called, Then the service reports ok', async () => {
    const pool = { query: jest.fn().mockResolvedValueOnce({ rows: [] }) };
    const controller = new HealthController(pool as unknown as Pool);

    const result = await controller.check();

    expect(result).toEqual({ status: 'ok', database: 'ok' });
  });

  it('Given an unreachable database, When the health endpoint is called, Then the service reports unavailable', async () => {
    const pool = { query: jest.fn().mockRejectedValueOnce(new Error('connection refused')) };
    const controller = new HealthController(pool as unknown as Pool);
    const loggerSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const promise = controller.check();

    loggerSpy.mockRestore();
    await expect(promise).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
