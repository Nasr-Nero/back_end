
import {
  IsInt,
  IsIn,
  IsPositive,
} from 'class-validator';

export class CreatePaymentDto {
  @IsInt()
  @IsPositive()
  offerId!: number;

  @IsInt()
  @IsPositive()
  amountFcfa!: number;

  @IsIn([
    'MTN_MOMO',
    'MOOV_MONEY',
    'CELTIIS_MONEY',
    'BANK_CARD',
  ])
  method!: 'MTN_MOMO' | 'MOOV_MONEY' | 'CELTIIS_MONEY' | 'BANK_CARD';
}


