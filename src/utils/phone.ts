export const DEFAULT_STORE_PHONE = '573125241200';

/**
 * Formats any raw input phone string into clean WhatsApp wa.me phone number format.
 * Prepends Colombia country code (57) if a 10-digit mobile starting with 3 is provided.
 */
export const getCleanWhatsAppPhone = (phoneStr?: string): string => {
  if (!phoneStr) return DEFAULT_STORE_PHONE;
  const digits = phoneStr.replace(/\D/g, '');
  if (!digits) return DEFAULT_STORE_PHONE;
  
  // Standard 10-digit Colombian mobile number starting with 3 (e.g. 3125241200)
  if (digits.length === 10 && digits.startsWith('3')) {
    return `57${digits}`;
  }
  
  return digits;
};
