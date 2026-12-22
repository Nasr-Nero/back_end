import { OffersController } from './offers.controller';
import type { OffersService } from './offers.service';

describe('OffersController', () => {
  it('returns resolved offer rows in the response data', async () => {
    const offers = [{ id: 1, title: 'Mission', city: 'Cotonou', budget: 5000, status: 'OPEN' as const }];
    const offersService = {
      findAll: jest.fn().mockResolvedValue(offers),
    };
    const controller = new OffersController(offersService as unknown as OffersService);

    await expect(controller.getOffers()).resolves.toEqual({
      service: 'TaskD Offers',
      message: 'Liste des offres',
      data: offers,
    });
  });
});
