import { Module } from '@nestjs/common';

import { ContactRequestsMarketingController } from './controllers/contact-requests.marketing.controller';
import { ContactRequestsConsoleController } from './controllers/contact-requests.console.controller';
import { ContactRequestsService } from './services/contact-requests.service';
import { ContactRequestsRepository } from './repositories/contact-requests.repository';

@Module({
    controllers: [ContactRequestsMarketingController, ContactRequestsConsoleController],
    providers: [ContactRequestsService, ContactRequestsRepository],
    exports: [ContactRequestsService],
})
export class ContactRequestsModule {}
