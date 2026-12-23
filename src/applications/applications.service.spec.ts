import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Pool } from 'pg';
import type { AuthenticatedUser } from '../auth/auth.types';
import { ApplicationsService, CreateApplicationDto } from './applications.service';

const CLIENT: AuthenticatedUser = { id: 7, email: 'client@example.com', role: 'CLIENT' };
const PROVIDER: AuthenticatedUser = { id: 21, email: 'provider@example.com', role: 'PROVIDER' };
const ROW = {
  id: 8,
  offer_id: 3,
  applicant_user_id: 21,
  applicant_name: 'A. Provider',
  proposed_rate: 4000,
  status: 'PENDING' as const,
  created_at: new Date('2026-12-19T12:00:00Z'),
};

describe('US-03 Candidatures aux offres', () => {
  it('Given a provider, When applications are listed, Then only their own applications are mapped', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [ROW] });
    const service = new ApplicationsService({ query } as unknown as Pool);

    const result = await service.findAll(PROVIDER);

    expect(result).toEqual([
      {
        id: 8,
        offerId: 3,
        applicantUserId: 21,
        applicantName: 'A. Provider',
        proposedRate: 4000,
        status: 'PENDING',
        createdAt: ROW.created_at,
      },
    ]);
  });

  it('Given a client, When applications are listed, Then applications for their offers are queried', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [] });
    const service = new ApplicationsService({ query } as unknown as Pool);

    await service.findAll(CLIENT);

    expect(query).toHaveBeenCalledWith(expect.stringContaining('JOIN offers o'), [7]);
  });

  it('Given an open offer, When a provider applies, Then the application is persisted and returned', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ status: 'OPEN' }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [ROW], rowCount: 1 });
    const service = new ApplicationsService({ query } as unknown as Pool);

    const result = await service.create({ offerId: 3, proposedRate: 4000 } as CreateApplicationDto, PROVIDER);

    expect(result).toMatchObject({
      applicantUserId: 21,
      applicantName: 'A. Provider',
      status: 'PENDING',
    });
  });

  it('Given an authenticated provider, When they apply, Then their session id is persisted rather than a supplied name', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ status: 'OPEN' }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [ROW], rowCount: 1 });
    const service = new ApplicationsService({ query } as unknown as Pool);

    await service.create({ offerId: 3, proposedRate: 4000 } as CreateApplicationDto, PROVIDER);

    expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining('applicant_user_id'), [3, 21, 4000]);
  });

  it('Given an unknown offer, When a provider applies, Then the offer is reported as missing', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [], rowCount: 0 });
    const service = new ApplicationsService({ query } as unknown as Pool);

    const promise = service.create({ offerId: 99, proposedRate: 4000 } as CreateApplicationDto, PROVIDER);

    await expect(promise).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a closed offer, When a provider applies, Then a conflict is reported', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [{ status: 'CLOSED' }], rowCount: 1 });
    const service = new ApplicationsService({ query } as unknown as Pool);

    const promise = service.create({ offerId: 3, proposedRate: 4000 } as CreateApplicationDto, PROVIDER);

    await expect(promise).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given an existing application, When the provider applies again, Then a conflict is reported', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ status: 'OPEN' }], rowCount: 1 })
      .mockRejectedValueOnce({ code: '23505' });
    const service = new ApplicationsService({ query } as unknown as Pool);

    const promise = service.create({ offerId: 3, proposedRate: 4000 } as CreateApplicationDto, PROVIDER);

    await expect(promise).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a database failure while applying, When the provider applies, Then the error is propagated', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ status: 'OPEN' }], rowCount: 1 })
      .mockRejectedValueOnce(new Error('insert failed'));
    const service = new ApplicationsService({ query } as unknown as Pool);

    const promise = service.create({ offerId: 3, proposedRate: 4000 } as CreateApplicationDto, PROVIDER);

    await expect(promise).rejects.toThrow('insert failed');
  });
});
