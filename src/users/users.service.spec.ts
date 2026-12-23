import type { Pool } from 'pg';
import { UsersService } from './users.service';

const USER_ROW = {
  id: 1,
  full_name: 'Awa Diallo',
  phone: '+22900000000',
  role: 'CLIENT' as const,
  city: 'Cotonou',
};

describe('US-14 Gestion des utilisateurs', () => {
  it('Given users in the database, When they are listed, Then rows are mapped to API users', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [USER_ROW] });
    const service = new UsersService({ query } as unknown as Pool);

    const result = await service.findAll();

    expect(result).toEqual([
      { id: 1, fullName: 'Awa Diallo', phone: '+22900000000', role: 'CLIENT', city: 'Cotonou' },
    ]);
  });

  it('Given user data without a role, When the user is created, Then the CLIENT role is used', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [USER_ROW] });
    const service = new UsersService({ query } as unknown as Pool);

    await service.create({ fullName: 'Awa Diallo', phone: '+22900000000', city: 'Cotonou' });

    expect(query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO users'), [
      'Awa Diallo',
      '+22900000000',
      'CLIENT',
      'Cotonou',
    ]);
  });

  it('Given user data with a role, When the user is created, Then the chosen role is persisted', async () => {
    const providerRow = { ...USER_ROW, role: 'PROVIDER' as const };
    const query = jest.fn().mockResolvedValueOnce({ rows: [providerRow] });
    const service = new UsersService({ query } as unknown as Pool);

    const result = await service.create({
      fullName: 'Awa Diallo',
      phone: '+22900000000',
      role: 'PROVIDER',
      city: 'Cotonou',
    });

    expect(result.role).toBe('PROVIDER');
  });
});
