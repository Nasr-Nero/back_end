import type { Pool } from 'pg';
import { OffersService } from './offers.service';

describe('US-06 Gestion des offres', () => {
  it('Given offers in the database, When they are listed, Then all rows are returned', async () => {
    const rows = [{ id: 1, title: 'Mission', city: 'Cotonou', budget: 5000, status: 'OPEN' as const }];
    const query = jest.fn().mockResolvedValueOnce({ rows });
    const service = new OffersService({ query } as unknown as Pool);

    const result = await service.findAll();

    expect(result).toEqual(rows);
  });

  it('Given valid offer data, When the offer is created, Then the created row is returned', async () => {
    const created = { id: 2, title: 'Site web', city: 'Lyon', budget: 9000, status: 'OPEN' as const };
    const query = jest.fn().mockResolvedValueOnce({ rows: [created] });
    const service = new OffersService({ query } as unknown as Pool);

    const result = await service.create({ title: 'Site web', city: 'Lyon', budget: 9000 }, 7);

    expect(result).toEqual(created);
  });

  it('Given valid offer data, When the offer is created, Then it is persisted with the owner id', async () => {
    const created = { id: 2, title: 'Site web', city: 'Lyon', budget: 9000, status: 'OPEN' as const };
    const query = jest.fn().mockResolvedValueOnce({ rows: [created] });
    const service = new OffersService({ query } as unknown as Pool);

    await service.create({ title: 'Site web', city: 'Lyon', budget: 9000 }, 7);

    expect(query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO offers'), ['Site web', 'Lyon', 9000, 7]);
  });
});
