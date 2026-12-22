import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  IsDateString,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsDateString()
  deadline!: string;

  @IsArray()
  @IsString({ each: true })
  skills!: string[];

  @IsIn(['Débutant', 'Intermédiaire', 'Confirmé', 'Expert'])
  level!: string;

  @IsIn(['XOF', 'EUR', 'USD'])
  currency!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  budgetMin!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  budgetMax!: number;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  attachmentIds?: string[];
}

export class QuizOptionDto {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsBoolean()
  correct!: boolean;
}

export class QuizQuestionDto {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  prompt!: string;

  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => QuizOptionDto)
  options!: QuizOptionDto[];
}

export class CreateQuizDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionDto)
  questions!: QuizQuestionDto[];
}
