import { Injectable } from '@nestjs/common';
import { IsInt, IsNotEmpty, IsPositive, IsString } from 'class-validator';

export interface TaskDMessage {
  id: number;
  offerId: number;
  sender: string;
  content: string;
}

export class CreateMessageDto {
  @IsInt()
  @IsPositive()
  offerId!: number;

  @IsString()
  @IsNotEmpty()
  sender!: string;

  @IsString()
  @IsNotEmpty()
  content!: string;
}

@Injectable()
export class CommunicationService {
  private readonly messages: TaskDMessage[] = [
    {
      id: 1,
      offerId: 1,
      sender: 'Moufidatou Abdoulaye',
      content: 'Bonjour, je suis disponible pour la livraison dès maintenant.',
    },
  ];

  findAll(): TaskDMessage[] {
    return this.messages;
  }

  create(input: CreateMessageDto): TaskDMessage {
    const newMessage: TaskDMessage = {
      id: this.messages.length + 1,
      offerId: Number(input.offerId),
      sender: input.sender,
      content: input.content,
    };
    this.messages.push(newMessage);
    return newMessage;
  }
}