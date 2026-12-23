import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth.guards';
import {
  CommunicationService,
  CreateMessageDto,
} from './communication.sevice';

@Controller('communication')
@UseGuards(JwtAuthGuard)
export class CommunicationController {
  constructor(private readonly communicationService: CommunicationService) {}

  @Get()
  getMessages() {
    return {
      service: 'TaskD Communication',
      data: this.communicationService.findAll(),
    };
  }

  @Post()
  sendMessage(@Body() body: CreateMessageDto) {
    return {
      service: 'TaskD Communication',
      message: 'Message envoyé avec succès',
      data: this.communicationService.create(body),
    };
  }
}