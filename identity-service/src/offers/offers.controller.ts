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
import { CreateOfferDto } from './dto/create-offer.dto';
import { OffersService } from './offers.service';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Get()
  async getOffers() {
    return {
      service: 'TaskD Offers',
      message: 'Liste des offres',
      data: await this.offersService.findAll(),
    };
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CLIENT')
  async createOffer(
    @Body() body: CreateOfferDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      service: 'TaskD Offers',
      message: 'Offre créée avec succès',
      data: await this.offersService.create(body, user.id),
    };
  }
}
