export type OpsTab =
  | "pending-bookings"
  | "failed-payments"
  | "expired-quotes"
  | "supplier-pending"
  | "document-failures"
  | "refund-requests";

export interface OpsBookingRow {
  id: string;
  quote_id: string;
  status: string;
  created_at: string;
}

export interface OpsPaymentRow {
  id: string;
  quote_id: string;
  amount: number;
  status: string;
  created_at: string;
}

export interface OpsQuoteRow {
  id: string;
  package_id: string;
  final_amount: number;
  status: string;
  valid_until: string;
}

export interface OpsDocumentJobRow {
  id: string;
  booking_id: string;
  status: string;
}

export type OpsRow = OpsBookingRow | OpsPaymentRow | OpsQuoteRow | OpsDocumentJobRow;

export function isOpsPaymentRow(row: OpsRow): row is OpsPaymentRow {
  return "amount" in row;
}

export function isOpsQuoteRow(row: OpsRow): row is OpsQuoteRow {
  return "package_id" in row;
}

export function isOpsDocumentJobRow(row: OpsRow): row is OpsDocumentJobRow {
  return "booking_id" in row && !("quote_id" in row);
}

/** Only manual-confirmation queue supports confirm/reject. */
export function tabAllowsBookingActions(tab: OpsTab): boolean {
  return tab === "pending-bookings";
}
