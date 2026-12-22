import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';

import envValidationSchema from '@/config/env-validation.config';
import appConfig from '@/config/app.config';
import { APP_GUARD } from '@nestjs/core';

import { MaintenanceGuard, JwtAuthGuard, PermissionsGuard } from '@common/guards';
import { PrismaModule } from '@/database/prisma/prisma.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { OtpModule } from '@/modules/otp/otp.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { UsersModule } from './modules/users/users.module';
import { PharmaciesModule } from './modules/pharmacies/pharmacies.module';
import { BranchesModule } from './modules/branches/branches.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { ManufacturersModule } from './modules/manufacturers/manufacturers.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { DosageFormsModule } from './modules/dosage-forms/dosage-forms.module';
import { ProductsModule } from './modules/products/products.module';
import { BranchProductsModule } from './modules/branch-products/branch-products.module';
import { PurchaseOrdersModule } from './modules/purchase-orders/purchase-orders.module';
import { CustomersModule } from './modules/customers/customers.module';
import { PosModule } from './modules/pos/pos.module';
import { HoldOrdersModule } from './modules/hold-orders/hold-orders.module';
import { ReturnsModule } from './modules/returns/returns.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { SubscriptionPlansModule } from './modules/subscription-plans/subscription-plans.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { CommonModule } from './common/common.module';
import { PharmacyPaymentMethodsModule } from './modules/pharmacy-payment-methods/pharmacy-payment-methods.module';
import { PaymentMethodsModule } from './modules/payment-methods/payment-methods.module';
import { SettingsModule } from './modules/settings/settings.module';
import { SupportTicketsModule } from './modules/support-tickets/support-tickets.module';
import { SystemLogsModule } from './modules/system-logs/system-logs.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { NearbyInventoriesModule } from './modules/nearby-inventories/nearby-inventories.module';
import { ContactRequestsModule } from './modules/contact-requests/contact-requests.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [appConfig],
            validationSchema: envValidationSchema,
            expandVariables: true,
            cache: true,
        }),
        ThrottlerModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => [
                {
                    ttl: config.getOrThrow<number>('throttler.ttl'),
                    limit: config.getOrThrow<number>('throttler.limit'),
                },
            ],
        }),
        PrismaModule,
        AuthModule,
        OtpModule,
        RolesModule,
        PermissionsModule,
        UsersModule,
        PharmaciesModule,
        BranchesModule,
        SuppliersModule,
        ManufacturersModule,
        CategoriesModule,
        DosageFormsModule,
        ProductsModule,
        BranchProductsModule,
        PurchaseOrdersModule,
        CustomersModule,
        PosModule,
        HoldOrdersModule,
        ReturnsModule,
        DashboardModule,
        SubscriptionPlansModule,
        SubscriptionsModule,
        CommonModule,
        PharmacyPaymentMethodsModule,
        PaymentMethodsModule,
        SettingsModule,
        SupportTicketsModule,
        SystemLogsModule,
        InvoicesModule,
        NearbyInventoriesModule,
        ContactRequestsModule,
    ],
    providers: [
        {
            provide: APP_GUARD,
            useClass: MaintenanceGuard,
        },
        {
            provide: APP_GUARD,
            useClass: ThrottlerGuard,
        },
        {
            provide: APP_GUARD,
            useClass: JwtAuthGuard,
        },
        {
            provide: APP_GUARD,
            useClass: PermissionsGuard,
        },
    ],
})
export class AppModule {}
