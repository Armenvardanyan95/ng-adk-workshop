import { Type } from '@angular/core';
import { TransactionTable } from './transaction-table/transaction-table';

/**
 * Maps tool names to Angular components for generative UI rendering.
 *
 * When the agent calls a tool, the chat component looks up the tool name
 * here to decide which component to render with the tool's response data.
 *
 * Workshop task: register your new tools here!
 * Example:
 *   import { DynamicCard } from './dynamic-card/dynamic-card';
 *   'get_spending_summary': DynamicCard,
 *   'detect_anomalies': DynamicCard,
 */
export const COMPONENT_REGISTRY: Record<string, Type<unknown>> = {
  list_transactions: TransactionTable,
};
