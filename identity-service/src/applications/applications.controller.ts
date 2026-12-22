import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guards';
import type { AuthenticatedUser } from '../auth/auth.types';
import {
  ApplicationsService,
  CreateApplicationDto,
} from './applications.service';

@Controller('applications')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT', 'PROVIDER')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Get()
  async getApplications(@CurrentUser() user: AuthenticatedUser) {
    return {
      service: 'TaskD Applications',
      data: await this.applicationsService.findAll(user),
    };
  }

  @Post()
  @Roles('PROVIDER')
  async createApplication(
    @Body() body: CreateApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      service: 'TaskD Applications',
      message: 'Candidature enregistrée avec succès',
      data: await this.applicationsService.create(body, user),
    };
  }
}
