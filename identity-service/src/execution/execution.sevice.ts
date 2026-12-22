
import { Injectable, NotFoundException } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export type ExecutionStatus =
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED';

export interface TaskDExecution {
  id: number;
  offerId: number;
  assignee: string;
  status: ExecutionStatus;
}

export class CreateExecutionDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  offerId!: number;

  @IsString()
  @IsNotEmpty()
  assignee!: string;
}

export class UpdateExecutionDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  assignee?: string;

  @IsOptional()
  @IsIn(['ASSIGNED', 'IN_PROGRESS', 'COMPLETED'])
  status?: ExecutionStatus;
}

@Injectable()
export class ExecutionService {
  private readonly executions: TaskDExecution[] = [
    {
      id: 1,
      offerId: 2,
      assignee: 'Koffi Mensah',
      status: 'IN_PROGRESS',
    },
  ];

  findAll(): TaskDExecution[] {
    return this.executions;
  }

  findOne(id: number): TaskDExecution {
    const execution = this.executions.find(
      (item) => item.id === id,
    );

    if (!execution) {
      throw new NotFoundException(
        `Exécution #${id} introuvable`,
      );
    }

    return execution;
  }

  create(data: CreateExecutionDto): TaskDExecution {
    const newExecution: TaskDExecution = {
      id:
        this.executions.length > 0
          ? Math.max(...this.executions.map((item) => item.id)) + 1
          : 1,
      offerId: data.offerId,
      assignee: data.assignee,
      status: 'ASSIGNED',
    };

    this.executions.push(newExecution);

    return newExecution;
  }

  update(
    id: number,
    data: UpdateExecutionDto,
  ): TaskDExecution {
    const execution = this.findOne(id);

    if (data.assignee !== undefined) {
      execution.assignee = data.assignee;
    }

    if (data.status !== undefined) {
      execution.status = data.status;
    }

    return execution;
  }

  updateStatus(
    id: number,
    status: ExecutionStatus,
  ): TaskDExecution {
    return this.update(id, { status });
  }
}
