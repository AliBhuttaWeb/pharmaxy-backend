export const CONTACT_REQUEST_MESSAGES = Object.freeze({
    SUCCESS: {
        CREATED: 'Demo and contact request received. Our team will reach out shortly.',
        UPDATED: 'Contact request updated successfully.',
        DELETED: 'Contact request deleted successfully.',
    },
    ERROR: {
        NOT_FOUND: 'Contact request not found.',
        DUPLICATE_TODAY:
            'A demo request with this email has already been submitted today. Our team will reach out shortly.',
    },
} as const);
