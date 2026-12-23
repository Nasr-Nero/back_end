import { Injectable } from '@nestjs/common';
import { IsIn, IsInt, IsPositive } from 'class-validator';

export interface TaskDPayment {
  id: number;
  offerId: number;
  amount: number;
  method: string;
  status: 'PENDING' | 'PAID';
}

export class CreatePaymentDto {
  @IsInt()
  @IsPositive()
  offerId!: number;

  @IsInt()
  @IsPositive()
  amount!: number;

  @IsIn(['MTN_MOMO', 'MOOV_MONEY', 'CELTIIS_MONEY', 'BANK_CARD'])
  method!: string;
}

@Injectable()
export class PaymentService {
  private readonly payments: TaskDPayment[] = [
    {
      id: 1,
      offerId: 1,
      amount: 5000,
      method: 'MTN Mobile Money',
      status: 'PAID',
    },
  ];

  findAll(): TaskDPayment[] {
    return this.payments;
  }

  create(input: CreatePaymentDto): TaskDPayment {
    const newPayment: TaskDPayment = {
      id: this.payments.length + 1,
      offerId: Number(input.offerId),
      amount: Number(input.amount),
      method: input.method || 'MTN Mobile Money',
      status: 'PAID',
    };
    this.payments.push(newPayment);
    return newPayment;
  }
}