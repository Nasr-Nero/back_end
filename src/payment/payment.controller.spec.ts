import { PaymentController } from './payment.controller';
import type { CreatePaymentDto, PaymentService } from './payment.service';

const PAYMENT = { id: 1, offerId: 1, amount: 5000, method: 'MTN Mobile Money', status: 'PAID' as const };

describe('US-17 Endpoints de paiement', () => {
  it('Given payments in the service, When the list endpoint is called, Then payments are wrapped in the response', () => {
    const service = { findAll: jest.fn().mockReturnValue([PAYMENT]) };
    const controller = new PaymentController(service as unknown as PaymentService);

    const result = controller.getPayments();

    expect(result).toEqual({ service: 'TaskD Payment', data: [PAYMENT] });
  });

  it('Given a payment request, When the create endpoint is called, Then the created payment is wrapped in the response', () => {
    const service = { create: jest.fn().mockReturnValue(PAYMENT) };
    const controller = new PaymentController(service as unknown as PaymentService);
    const body = { offerId: 1, amount: 5000, method: 'MTN_MOMO' } as CreatePaymentDto;

    const result = controller.createPayment(body);

    expect(result).toEqual({
      service: 'TaskD Payment',
      message: 'Paiement enregistré avec succès',
      data: PAYMENT,
    });
  });
});
