import { Module } from '@nestjs/common';
import { ExecutionController } from './execution.controller';
import { ExecutionService } from './execution.sevice'

@Module({
  controllers: [ExecutionController],
  providers: [ExecutionService],
})
export class ExecutionModule {}