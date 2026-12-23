import type { AuthenticatedUser } from '../auth/auth.types';
import { ApplicationsController } from './applications.controller';
import type { ApplicationsService, CreateApplicationDto } from './applications.service';

const PROVIDER: AuthenticatedUser = { id: 21, email: 'provider@example.com', role: 'PROVIDER' };
const APPLICATION = {
  id: 8,
  offerId: 3,
  applicantUserId: 21,
  applicantName: 'A. Provider',
  proposedRate: 4000,
  status: 'PENDING' as const,
  createdAt: new Date('2026-12-19T12:00:00Z'),
};

describe('US-04 Endpoints de candidature', () => {
  it('Given applications in the service, When the list endpoint is called, Then the applications are wrapped in the response', async () => {
    const service = { findAll: jest.fn().mockResolvedValue([APPLICATION]) };
    const controller = new ApplicationsController(service as unknown as ApplicationsService);

    const result = await controller.getApplications(PROVIDER);

    expect(result).toEqual({ service: 'TaskD Applications', data: [APPLICATION] });
  });

  it('Given a valid application request, When the create endpoint is called, Then the created application is returned', async () => {
    const service = { create: jest.fn().mockResolvedValue(APPLICATION) };
    const controller = new ApplicationsController(service as unknown as ApplicationsService);
    const body = { offerId: 3, proposedRate: 4000 } as CreateApplicationDto;

    const result = await controller.createApplication(body, PROVIDER);

    expect(result).toEqual({
      service: 'TaskD Applications',
      message: 'Candidature enregistrée avec succès',
      data: APPLICATION,
    });
  });
});
