import { FunctionTool, LlmAgent } from '@google/adk';
import { z } from 'zod';

const JSON_SERVER_URL = 'http://localhost:3001';

const listTransactions = new FunctionTool({
  name: 'list_transactions',
  description: 'Lists all transactions from the database. Returns an array of transaction objects with id, date, merchant, categoryId, amount, type (debit/credit), and description.',
  parameters: z.object({}),
  execute: async () => {
    const res = await fetch(`${JSON_SERVER_URL}/transactions`);
    if (!res.ok) {
      return { status: 'error', message: 'Failed to fetch transactions' };
    }
    const transactions = await res.json();
    return { status: 'success', transactions };
  },
});

export const rootAgent = new LlmAgent({
  name: 'finance_agent',
  model: 'gemini-2.0-flash',
  description: 'A personal finance assistant that helps users manage and analyze their transactions.',
  instruction: `You are a helpful personal finance assistant. You help users view, manage, and understand their financial transactions.

You have access to tools that interact with a transaction database. Each transaction has:
- id: unique identifier
- date: ISO date string
- merchant: the business name (can be null for some transactions)
- categoryId: references a category (food, gas, electricity, rent, entertainment, shopping, healthcare, transport, subscriptions, income, other)
- amount: the transaction amount (always positive)
- type: "debit" (money spent) or "credit" (money received, refunds)
- description: details about the transaction

When the user asks about their transactions, use the available tools to fetch the data.
Keep your responses concise and helpful. When presenting transaction data, let the tool response speak for itself — avoid repeating every transaction in text form.
If the user asks about something you don't have a tool for yet, let them know what capabilities you currently have.`,
  tools: [listTransactions],
});
