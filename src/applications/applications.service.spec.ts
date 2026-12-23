import { ConflictException } from '@nestjs/common';
import type { Pool } from 'pg';
import { ApplicationsService, CreateApplicationDto } from './applications.service';

describe('ApplicationsService', () => {
  it('persists the authenticated provider ID rather than a client-supplied name', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ status: 'OPEN' }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 8,
            offer_id: 3,
            applicant_user_id: 21,
            applicant_name: 'A. Provider',
            proposed_rate: 4000,
            status: 'PENDING',
            created_at: new Date('2026-12-19T12:00:00Z'),
          },
        ],
        rowCount: 1,
      });
    const service = new ApplicationsService({ query } as unknown as Pool);

    await expect(
      service.create(
        { offerId: 3, proposedRate: 4000 } as CreateApplicationDto,
        { id: 21, email: 'provider@example.com', role: 'PROVIDER' },
      ),
    ).resolves.toMatchObject({
      applicantUserId: 21,
      applicantName: 'A. Provider',
      status: 'PENDING',
    });
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('applicant_user_id'),
      [3, 21, 4000],
    );
  });

  it('rejects a duplicate application for the same offer', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ status: 'OPEN' }], rowCount: 1 })
      .mockRejectedValueOnce({ code: '23505' });
    const service = new ApplicationsService({ query } as unknown as Pool);

    await expect(
      service.create(
        { offerId: 3, proposedRate: 4000 } as CreateApplicationDto,
        { id: 21, email: 'provider@example.com', role: 'PROVIDER' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
