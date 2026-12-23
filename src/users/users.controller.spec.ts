import { UsersController } from './users.controller';
import type { CreateUserDto, UsersService } from './users.service';

const USER = { id: 1, fullName: 'Awa Diallo', phone: '+22900000000', role: 'CLIENT' as const, city: 'Cotonou' };

describe('US-15 Endpoints des utilisateurs', () => {
  it('Given users in the service, When the list endpoint is called, Then users are wrapped in the response', async () => {
    const service = { findAll: jest.fn().mockResolvedValue([USER]) };
    const controller = new UsersController(service as unknown as UsersService);

    const result = await controller.getUsers();

    expect(result).toEqual({ service: 'TaskD Users', data: [USER] });
  });

  it('Given a valid user request, When the create endpoint is called, Then the created user is returned', async () => {
    const service = { create: jest.fn().mockResolvedValue(USER) };
    const controller = new UsersController(service as unknown as UsersService);
    const body = { fullName: 'Awa Diallo', phone: '+22900000000', city: 'Cotonou' } as CreateUserDto;

    const result = await controller.createUser(body);

    expect(result).toEqual({
      service: 'TaskD Users',
      message: 'Utilisateur créé avec succès',
      data: USER,
    });
  });
});
