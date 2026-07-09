export interface User {
  id: string;
  email: string;
  name: string;
  profilePic?: string;
  tier: "Free" | "Pro";
  currency?: string;
}

export interface FinanceItem {
  id: string;
  userId: string;
  type: "expense" | "bill" | "recurring" | "subscription" | "insurance" | "income";
  title: string;
  amount: number;
  category: string;
  date: string;
  dueDate?: string;
  frequency?: "monthly" | "weekly" | "yearly" | "once";
  status?: "pending" | "paid" | "processed" | "refunded" | "refund_pending" | "pending_confirmation";
  description?: string;
  refundExpectedAmount?: number;
  refundExpectedDate?: string;
  refundReason?: string;
  refundReceived?: boolean;
  refundReceivedAmount?: number;
  refundReceivedDate?: string;
  refundRefNumber?: string;
  refundNotes?: string;
}

export interface Workspace {
  id: string;
  userId: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  createdAt: string;
}

export interface Note {
  id: string;
  userId: string;
  workspaceId: string;
  title: string;
  content: string;
  tags: string[];
  updatedAt: string;
}

export interface SavedLink {
  id: string;
  userId: string;
  workspaceId: string;
  title: string;
  url: string;
  logoUrl?: string;
  savedAt: string;
}

export interface DocumentMeta {
  id: string;
  userId: string;
  workspaceId: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  uploadedAt: string;
}

export interface Reminder {
  id: string;
  userId: string;
  title: string;
  dueDate: string;
  isCompleted: boolean;
  category: string;
  amount?: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
