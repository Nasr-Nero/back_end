import { CommunicationController } from './communication.controller';
import type { CommunicationService, CreateMessageDto } from './communication.sevice';

const MESSAGE = { id: 1, offerId: 1, sender: 'Moufidatou Abdoulaye', content: 'Bonjour' };

describe('US-21 Endpoints de communication', () => {
  it('Given messages in the service, When the list endpoint is called, Then messages are wrapped in the response', () => {
    const service = { findAll: jest.fn().mockReturnValue([MESSAGE]) };
    const controller = new CommunicationController(service as unknown as CommunicationService);

    const result = controller.getMessages();

    expect(result).toEqual({ service: 'TaskD Communication', data: [MESSAGE] });
  });

  it('Given a message request, When the send endpoint is called, Then the created message is wrapped in the response', () => {
    const service = { create: jest.fn().mockReturnValue(MESSAGE) };
    const controller = new CommunicationController(service as unknown as CommunicationService);
    const body = { offerId: 1, sender: 'Awa', content: 'Bonjour' } as CreateMessageDto;

    const result = controller.sendMessage(body);

    expect(result).toEqual({
      service: 'TaskD Communication',
      message: 'Message envoyé avec succès',
      data: MESSAGE,
    });
  });
});
