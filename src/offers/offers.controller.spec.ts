import type { AuthenticatedUser } from '../auth/auth.types';
import { CreateOfferDto } from './dto/create-offer.dto';
import { OffersController } from './offers.controller';
import type { OffersService } from './offers.service';

const CLIENT: AuthenticatedUser = { id: 7, email: 'client@example.com', role: 'CLIENT' };

describe('US-05 Endpoints des offres', () => {
  it('Given offers in the service, When the list endpoint is called, Then the offers are wrapped in the response', async () => {
    const offers = [{ id: 1, title: 'Mission', city: 'Cotonou', budget: 5000, status: 'OPEN' as const }];
    const offersService = { findAll: jest.fn().mockResolvedValue(offers) };
    const controller = new OffersController(offersService as unknown as OffersService);

    const result = await controller.getOffers();

    expect(result).toEqual({ service: 'TaskD Offers', message: 'Liste des offres', data: offers });
  });

  it('Given a valid offer request, When the create endpoint is called, Then the created offer is returned', async () => {
    const created = { id: 2, title: 'Site web', city: 'Lyon', budget: 9000, status: 'OPEN' as const };
    const offersService = { create: jest.fn().mockResolvedValue(created) };
    const controller = new OffersController(offersService as unknown as OffersService);
    const body = { title: 'Site web', city: 'Lyon', budget: 9000 } as CreateOfferDto;

    const result = await controller.createOffer(body, CLIENT);

    expect(result).toEqual({
      service: 'TaskD Offers',
      message: 'Offre créée avec succès',
      data: created,
    });
  });
});
