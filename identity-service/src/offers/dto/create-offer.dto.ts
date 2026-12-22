
import { Type } from 'class-transformer';
import {
  IsString,
  IsInt,
  IsNotEmpty,
  IsPositive,
} from 'class-validator';

export class CreateOfferDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  budget!: number;
}
