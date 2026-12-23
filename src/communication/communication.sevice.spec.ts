import { CommunicationService } from './communication.sevice';

describe('US-20 Messagerie des offres', () => {
  it('Given messages, When they are listed, Then the message list is returned', () => {
    const service = new CommunicationService();

    const result = service.findAll();

    expect(result).toHaveLength(1);
  });

  it('Given a valid message, When it is created, Then it is appended to the list', () => {
    const service = new CommunicationService();

    const result = service.create({ offerId: 2, sender: 'Awa', content: 'Bonjour' });

    expect(result).toEqual({ id: 2, offerId: 2, sender: 'Awa', content: 'Bonjour' });
  });
});
