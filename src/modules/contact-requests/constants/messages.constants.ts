export const CONTACT_REQUEST_MESSAGES = Object.freeze({
    SUCCESS: {
        CREATED: 'Demo and contact request received. Our team will reach out shortly.',
        UPDATED: 'Contact request updated successfully.',
        DELETED: 'Contact request deleted successfully.',
    },
    ERROR: {
        NOT_FOUND: 'Contact request not found.',
    },
} as const);
