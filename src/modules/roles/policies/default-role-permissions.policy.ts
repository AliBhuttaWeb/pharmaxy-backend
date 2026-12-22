import { ROLES } from '@/common/constants';

import * as permissions from '@/common/constants/permissions';

import { getSpecificPermissions } from '@/modules/permissions/helpers/permissions.helper';

export const DEFAULT_ROLE_PERMISSIONS = {
    // =====================================================
    // SUPER ADMIN
    // =====================================================

    [ROLES.SUPER_ADMIN.name]: getSpecificPermissions(
        // Dashboard
        ...Object.values(permissions.DASHBOARD_PERMISSIONS),

        // Platform management
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_VIEW_LIST,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_VIEW_DELETED,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_RESTORE,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_VIEW_DETAIL,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_UPDATE,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_DELETE,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_UPDATE_STATUS,
        ...Object.values(permissions.BRANCHES_PERMISSIONS),
        ...Object.values(permissions.USERS_PERMISSIONS),

        // Subscription
        ...Object.values(permissions.SUBSCRIPTION_PLANS_PERMISSIONS),

        //Role
        ...Object.values(permissions.ROLES_PERMISSIONS),

        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_VIEW_LIST,
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_VIEW_DETAIL,
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_ASSIGN,

        permissions.SUBSCRIPTION_PAYMENTS_PERMISSIONS.SUBSCRIPTION_PAYMENT_VIEW_LIST,

        permissions.SUBSCRIPTION_PAYMENTS_PERMISSIONS.SUBSCRIPTION_PAYMENT_VIEW_DETAIL,

        // Product catalog
        ...Object.values(permissions.PRODUCTS_PERMISSIONS),

        // Marketing contact / demo requests
        ...Object.values(permissions.CONTACT_REQUESTS_PERMISSIONS),

        permissions.BRANCH_PRODUCT_BATCHES_PERMISSIONS.BRANCH_PRODUCT_BATCH_VIEW_LIST,
        permissions.BRANCH_PRODUCT_BATCHES_PERMISSIONS.BRANCH_PRODUCT_BATCH_VIEW_DETAIL,

        ...Object.values(permissions.CATEGORIES_PERMISSIONS),
        ...Object.values(permissions.DOSAGE_FORMS_PERMISSIONS),
        ...Object.values(permissions.MANUFACTURERS_PERMISSIONS),

        // Support
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_VIEW_LIST,
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_VIEW_DETAIL,
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_ASSIGN,
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_CLOSE,

        ...Object.values(permissions.SUPPORT_TICKET_MESSAGES_PERMISSIONS),

        permissions.SUPPORT_TICKET_ATTACHMENTS_PERMISSIONS.SUPPORT_TICKET_ATTACHMENT_VIEW,

        // Logs
        ...Object.values(permissions.SYSTEM_LOGS_PERMISSIONS),

        // Notifications
        ...Object.values(permissions.NOTIFICATIONS_PERMISSIONS),

        // Payment Providers
        ...Object.values(permissions.PAYMENT_PROVIDERS_PERMISSIONS),

        // Payment Methods
        ...Object.values(permissions.PAYMENT_METHODS_PERMISSIONS),

        // Permissions
        ...Object.values(permissions.PERMISSIONS_PERMISSIONS),
    ),

    // =====================================================
    // PHARMACY ADMIN
    // =====================================================

    [ROLES.PHARMACY_ADMIN.name]: getSpecificPermissions(
        ...Object.values(permissions.DASHBOARD_PERMISSIONS),

        // Pharmacy management
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_CREATE,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_VIEW_DETAIL,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_UPDATE,
        permissions.PHARMACIES_PERMISSIONS.PHARMACY_UPDATE_STATUS,

        // Branch
        ...Object.values(permissions.BRANCHES_PERMISSIONS),

        // Inventory
        ...Object.values(permissions.BRANCH_PRODUCTS_PERMISSIONS),

        ...Object.values(permissions.BRANCH_PRODUCT_BATCHES_PERMISSIONS),

        ...Object.values(permissions.STOCK_ADJUSTMENTS_PERMISSIONS),

        //Staff
        permissions.USERS_PERMISSIONS.USER_VIEW_LIST,
        permissions.USERS_PERMISSIONS.USER_VIEW_DETAIL,
        permissions.USERS_PERMISSIONS.USER_CREATE,
        permissions.USERS_PERMISSIONS.USER_UPDATE,
        permissions.USERS_PERMISSIONS.USER_UPDATE_STATUS,
        permissions.USERS_PERMISSIONS.USER_DELETE,
        permissions.USERS_PERMISSIONS.USER_ASSIGN_ROLE,
        permissions.USERS_PERMISSIONS.USER_UPDATE_PROFILE,
        permissions.USERS_PERMISSIONS.USER_VIEW_PROFILE,

        // Customers
        ...Object.values(permissions.CUSTOMERS_PERMISSIONS),

        // Suppliers
        ...Object.values(permissions.SUPPLIERS_PERMISSIONS),

        // Purchase orders
        ...Object.values(permissions.PURCHASE_ORDERS_PERMISSIONS),

        // POS
        ...Object.values(permissions.POS_PERMISSIONS),

        // Sales
        ...Object.values(permissions.SALES_PERMISSIONS),

        // Returns
        ...Object.values(permissions.RETURNS_PERMISSIONS),

        // Nearby inventory
        ...Object.values(permissions.NEARBY_INVENTORIES_PERMISSIONS),

        // Reports
        ...Object.values(permissions.REPORTS_PERMISSIONS),

        // Settings
        ...Object.values(permissions.SETTINGS_PERMISSIONS),

        // Subscription
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_CREATE,
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_VIEW_DETAIL,
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_CANCEL,
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_RENEW,
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_UPGRADE,
        permissions.SUBSCRIPTIONS_PERMISSIONS.SUBSCRIPTION_DOWNGRADE,

        // Support
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_VIEW_LIST,
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_VIEW_DETAIL,
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_CREATE,
        permissions.SUPPORT_TICKETS_PERMISSIONS.SUPPORT_TICKET_UPDATE,

        ...Object.values(permissions.SUPPORT_TICKET_MESSAGES_PERMISSIONS),

        ...Object.values(permissions.SUPPORT_TICKET_ATTACHMENTS_PERMISSIONS),

        ...Object.values(permissions.NOTIFICATIONS_PERMISSIONS),

        // Payment Providers
        permissions.PAYMENT_PROVIDERS_PERMISSIONS.PAYMENT_PROVIDER_VIEW_LIST,

        //Payment Methods
        permissions.PAYMENT_METHODS_PERMISSIONS.PAYMENT_METHOD_VIEW_LIST,

        // Pharmacy Payment Methods
        ...Object.values(permissions.PHARMACY_PAYMENT_METHODS_PERMISSIONS),

        permissions.CATEGORIES_PERMISSIONS.CATEGORY_VIEW_LIST,
        permissions.DOSAGE_FORMS_PERMISSIONS.DOSAGE_FORM_VIEW_LIST,
        permissions.MANUFACTURERS_PERMISSIONS.MANUFACTURER_VIEW_LIST,

        permissions.PRODUCTS_PERMISSIONS.PRODUCT_VIEW_LIST,
        permissions.PRODUCTS_PERMISSIONS.PRODUCT_VIEW_DETAIL,

        // Hold Orders
        ...Object.values(permissions.HOLD_ORDERS_PERMISSIONS),

        // Roles
        permissions.ROLES_PERMISSIONS.ROLE_VIEW_LIST,
        permissions.ROLES_PERMISSIONS.ROLE_VIEW_DETAIL,
        permissions.ROLES_PERMISSIONS.ROLE_ASSIGN_PERMISSION,
        permissions.ROLES_PERMISSIONS.VIEW_ROLE_PERMISSIONS_LIST,

        // Permissions
        permissions.PERMISSIONS_PERMISSIONS.PERMISSION_VIEW_LIST,

         // Nearby inventory
        ...Object.values(permissions.NEARBY_INVENTORIES_PERMISSIONS),
    ),

    // =====================================================
    // CASHIER
    // =====================================================

    [ROLES.CASHIER.name]: getSpecificPermissions(
        ...Object.values(permissions.DASHBOARD_PERMISSIONS),

        // POS
        ...Object.values(permissions.POS_PERMISSIONS),

        // Sales
        permissions.SALES_PERMISSIONS.SALE_VIEW_LIST,
        permissions.SALES_PERMISSIONS.SALE_VIEW_DETAIL,

        // Customers
        ...Object.values(permissions.CUSTOMERS_PERMISSIONS),

        // Returns
        ...Object.values(permissions.RETURNS_PERMISSIONS),

        // Inventory view
        permissions.BRANCH_PRODUCTS_PERMISSIONS.BRANCH_PRODUCT_VIEW_LIST,

        permissions.BRANCH_PRODUCTS_PERMISSIONS.BRANCH_PRODUCT_VIEW_DETAIL,

        // Stock adjustment
        permissions.STOCK_ADJUSTMENTS_PERMISSIONS.STOCK_ADJUSTMENT_CREATE,

        permissions.STOCK_ADJUSTMENTS_PERMISSIONS.STOCK_ADJUSTMENT_VIEW_LIST,

        permissions.STOCK_ADJUSTMENTS_PERMISSIONS.STOCK_ADJUSTMENT_VIEW_DETAIL,

        ...Object.values(permissions.NEARBY_INVENTORIES_PERMISSIONS),

        ...Object.values(permissions.NOTIFICATIONS_PERMISSIONS),

        // Pharmacy Payment Methods
        permissions.PHARMACY_PAYMENT_METHODS_PERMISSIONS.PHARMACY_PAYMENT_METHOD_VIEW_LIST,

        // Hold Orders
        ...Object.values(permissions.HOLD_ORDERS_PERMISSIONS),

         // Nearby inventory
        permissions.NEARBY_INVENTORIES_PERMISSIONS.NEARBY_INVENTORIES_RESERVE_ITEM,
        permissions.NEARBY_INVENTORIES_PERMISSIONS.NEARBY_INVENTORIES_SEARCH,
        permissions.NEARBY_INVENTORIES_PERMISSIONS.NEARBY_INVENTORIES_VIEW_RESERVATIONS,
        permissions.NEARBY_INVENTORIES_PERMISSIONS.NEARBY_INVENTORIES_VIEW_STORE,

        // Branch
        permissions.BRANCHES_PERMISSIONS.BRANCH_VIEW_LIST,

        permissions.SETTINGS_PERMISSIONS.SETTINGS_VIEW
    ),

    // =====================================================
    // SUPPLIER
    // =====================================================

    [ROLES.SUPPLIER.name]: getSpecificPermissions(
        ...Object.values(permissions.DASHBOARD_PERMISSIONS),

        ...Object.values(permissions.PURCHASE_ORDER_WORKFLOW_PERMISSIONS),

        ...Object.values(permissions.REPORTS_PERMISSIONS),

        ...Object.values(permissions.SETTINGS_PERMISSIONS),

        ...Object.values(permissions.NOTIFICATIONS_PERMISSIONS),
    ),

    // =====================================================
    // USER
    // =====================================================

    [ROLES.USER.name]: getSpecificPermissions(
        ...Object.values(permissions.NOTIFICATIONS_PERMISSIONS),
    ),
} as const;
