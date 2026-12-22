import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guards';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CreateQuizDto, CreateTaskDto } from './tasks.dto';
import { TasksService } from './tasks.service';

@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('offers/:offerId/tasks')
  listForOffer(@Param('offerId', ParseIntPipe) offerId: number) {
    return this.tasksService.listForOffer(offerId);
  }

  @Post('offers/:offerId/tasks')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENT')
  create(
    @Param('offerId', ParseIntPipe) offerId: number,
    @Body() input: CreateTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.create(offerId, input, user);
  }

  @Post('tasks/:taskId/quiz')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENT')
  createQuiz(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Body() input: CreateQuizDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tasksService.createQuiz(taskId, input, user);
  }

  @Get('tasks/:taskId/quiz')
  getQuiz(@Param('taskId', ParseIntPipe) taskId: number) {
    return this.tasksService.getQuiz(taskId);
  }
}
