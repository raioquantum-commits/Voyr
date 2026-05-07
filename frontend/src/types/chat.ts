export interface ToolCallData {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  toolCalls?: ToolCallData[];
  isStreaming?: boolean;
  imageUrl?: string;
}

export type StreamEvent =
  | { type: "text_delta"; data: { text: string } }
  | { type: "tool_call"; data: ToolCallData }
  | { type: "tool_result"; data: ToolResultData }
  | { type: "error"; data: { message: string } }
  | { type: "done"; data: Record<string, never> }
  | { type: "suggestions"; data: string[] };

export interface ToolResultData {
  tool_call_id: string;
  tool_name: string;
  success: boolean;
  data: Record<string, unknown>;
}

export interface ConversationListItem {
  id: string;
  title: string;
  destination: string | null;
  status: string;
  updated_at: string;
  last_message: string | null;
  message_count: number;
}

export interface BookingState {
  packageId: string | null;
  quoteId: string | null;
  finalAmount: number | null;
  validUntil: string | null;
  checkoutUrl: string | null;
  paymentId: string | null;
  status: "idle" | "package_created" | "quote_generated" | "checkout_ready" | "error";
  error: string | null;
}
