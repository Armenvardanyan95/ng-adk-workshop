export interface Transaction {
  id: string;
  date: string;
  merchant: string | null;
  categoryId: string;
  amount: number;
  type: 'debit' | 'credit';
  description: string;
}

export interface Category {
  id: string;
  name: string;
  monthlyBudget: number | null;
}

export interface ToolCallResult {
  toolName: string;
  data: unknown;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolCalls: ToolCallResult[];
}

export interface DynamicTableData {
  type: 'table';
  title: string;
  columns: string[];
  rows: (string | number)[][];
}

export interface DynamicBarChartData {
  type: 'bar-chart';
  title: string;
  data: { label: string; value: number }[];
}

export interface DynamicPieChartData {
  type: 'pie-chart';
  title: string;
  data: { label: string; value: number }[];
}

export type DynamicCardData = DynamicTableData | DynamicBarChartData | DynamicPieChartData;
