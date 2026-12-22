import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Roles } from '../auth/auth.decorators';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guards';
import { CreatePaymentDto, PaymentService } from './payment.service';

@Controller('payment')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get()
  getPayments() {
    return {
      service: 'TaskD Payment',
      data: this.paymentService.findAll(),
    };
  }

  @Post()
  createPayment(@Body() body: CreatePaymentDto) {
    return {
      service: 'TaskD Payment',
      message: 'Paiement enregistré avec succès',
      data: this.paymentService.create(body),
    };
  }
}