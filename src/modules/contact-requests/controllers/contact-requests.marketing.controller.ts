import { Body, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { MarketingController, Public } from '@/common/decorators';
import { CreateContactRequestDto } from '../dtos/create-contact-request.dto';
import { ContactRequestsService } from '../services/contact-requests.service';

@ApiTags('Marketing - Contact & Demo Requests')
@MarketingController('contact')
export class ContactRequestsMarketingController {
    constructor(private readonly contactRequestsService: ContactRequestsService) {}

    @Post()
    @Public()
    @ApiOperation({ summary: 'Submit a public Contact Us / Book a Demo request' })
    create(@Body() dto: CreateContactRequestDto) {
        return this.contactRequestsService.create(dto);
    }
}
