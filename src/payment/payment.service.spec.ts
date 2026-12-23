import { PaymentService } from './payment.service';

describe('US-16 Paiements', () => {
  it('Given existing payments, When they are listed, Then the payment list is returned', () => {
    const service = new PaymentService();

    const result = service.findAll();

    expect(result).toHaveLength(1);
  });

  it('Given a payment request, When the payment is created, Then a paid payment is appended', () => {
    const service = new PaymentService();

    const result = service.create({ offerId: 2, amount: 7000, method: 'MOOV_MONEY' });

    expect(result).toEqual({ id: 2, offerId: 2, amount: 7000, method: 'MOOV_MONEY', status: 'PAID' });
  });

  it('Given a payment request without a method, When the payment is created, Then the default method is used', () => {
    const service = new PaymentService();

    const result = service.create({ offerId: 2, amount: 7000, method: '' });

    expect(result.method).toBe('MTN Mobile Money');
  });
});
