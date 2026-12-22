
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/auth.guards';
import { ExecutionService } from './execution.sevice';

import {
  CreateExecutionDto,
  UpdateExecutionDto,
} from './execution.sevice';

@Controller('executions')
@UseGuards(JwtAuthGuard)
export class ExecutionController {
  constructor(
    private readonly executionService: ExecutionService,
  ) {}

  // Récupérer toutes les exécutions
  @Get()
  findAll() {
    return this.executionService.findAll();
  }

  // Récupérer une exécution par son identifiant
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.executionService.findOne(id);
  }

  // Créer une nouvelle exécution
  @Post()
  create(@Body() data: CreateExecutionDto) {
    return this.executionService.create(data);
  }

  // Modifier une exécution
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateExecutionDto,
  ) {
    return this.executionService.update(id, data);
  }
}

