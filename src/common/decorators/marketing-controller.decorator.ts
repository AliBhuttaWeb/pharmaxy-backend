import { Controller } from '@nestjs/common';

import { ROUTES } from '@/common/constants/routes.constants';

export function MarketingController(path: string) {
    return Controller({
        path: `${ROUTES.MARKETING}/${path}`,
        version: '1',
    });
}
