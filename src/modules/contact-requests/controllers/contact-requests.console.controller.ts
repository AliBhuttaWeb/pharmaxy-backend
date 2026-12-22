import { Body, Delete, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
    BypassBranchContext,
    ConsoleController,
    Permissions,
} from '@/common/decorators';
import { CONTACT_REQUESTS_PERMISSIONS } from '@/common/constants/permissions';
import { ContactRequestsService } from '../services/contact-requests.service';
import { ContactRequestQueryDto } from '../dtos/contact-request-query.dto';
import { UpdateContactRequestDto } from '../dtos/update-contact-request.dto';

@ApiTags('Console - Contact & Demo Requests')
@ConsoleController('contact-requests')
@BypassBranchContext()
export class ContactRequestsConsoleController {
    constructor(private readonly contactRequestsService: ContactRequestsService) {}

    @Get()
    @Permissions(CONTACT_REQUESTS_PERMISSIONS.CONTACT_REQUEST_VIEW_LIST.name)
    @ApiOperation({ summary: 'List marketing contact and demo requests (Super Admin)' })
    findMany(@Query() query: ContactRequestQueryDto) {
        return this.contactRequestsService.findMany(query);
    }

    @Get(':id')
    @Permissions(CONTACT_REQUESTS_PERMISSIONS.CONTACT_REQUEST_VIEW_DETAIL.name)
    @ApiOperation({ summary: 'Get details of a contact/demo request' })
    findById(@Param('id', new ParseUUIDPipe()) id: string) {
        return this.contactRequestsService.findById(id);
    }

    @Patch(':id')
    @Permissions(CONTACT_REQUESTS_PERMISSIONS.CONTACT_REQUEST_UPDATE.name)
    @ApiOperation({ summary: 'Update status, read state, or admin notes of a contact request' })
    update(
        @Param('id', new ParseUUIDPipe()) id: string,
        @Body() dto: UpdateContactRequestDto,
    ) {
        return this.contactRequestsService.update(id, dto);
    }

    @Delete(':id')
    @Permissions(CONTACT_REQUESTS_PERMISSIONS.CONTACT_REQUEST_DELETE.name)
    @ApiOperation({ summary: 'Soft delete a contact/demo request' })
    delete(@Param('id', new ParseUUIDPipe()) id: string) {
        return this.contactRequestsService.delete(id);
    }
}
