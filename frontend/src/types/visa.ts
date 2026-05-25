/**
 * Visa types — re-exported from @tripora/shared for convenience.
 * This file is kept so existing imports from '@/types/visa' continue to work.
 *
 * New code should import directly from '@tripora/shared'.
 */
export {
  type VisaStatus,
  type Country,
  type VisaDocument,
  type VisaFee,
  type VisaCheckRequest,
  type VisaCheckResponse,
  VISA_STATUS_LABELS,
  VISA_STATUS_COLORS,
} from '@tripora/shared';
