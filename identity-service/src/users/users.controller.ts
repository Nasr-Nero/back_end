import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Roles } from '../auth/auth.decorators';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guards';
import { CreateUserDto, UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getUsers() {
    return {
      service: 'TaskD Users',
      data: await this.usersService.findAll(),
    };
  }

  @Post()
  @Roles('CLIENT')
  async createUser(@Body() body: CreateUserDto) {
    return {
      service: 'TaskD Users',
      message: 'Utilisateur créé avec succès',
      data: await this.usersService.create(body),
    };
  }
}