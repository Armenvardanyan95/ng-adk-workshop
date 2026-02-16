import { Injectable, signal } from '@angular/core';
import { ChatMessage, ToolCallResult } from '../models/types';

const ADK_BASE_URL = 'http://localhost:8000';
const APP_NAME = 'finance_agent';
const USER_ID = 'workshop_user';
const SESSION_ID = 'session_1';

@Injectable({ providedIn: 'root' })
export class AgentService {
  readonly messages = signal<ChatMessage[]>([]);
  readonly isLoading = signal(false);

  private sessionCreated = false;

  private async ensureSession(): Promise<void> {
    if (this.sessionCreated) return;
    try {
      await fetch(
        `${ADK_BASE_URL}/apps/${APP_NAME}/users/${USER_ID}/sessions/${SESSION_ID}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        },
      );
      this.sessionCreated = true;
    } catch (e) {
      console.warn('Session creation failed, proceeding anyway:', e);
      this.sessionCreated = true;
    }
  }

  async sendMessage(text: string): Promise<void> {
    await this.ensureSession();

    this.messages.update(msgs => [
      ...msgs,
      { role: 'user', content: text, toolCalls: [] },
      { role: 'assistant', content: '', toolCalls: [] },
    ]);

    this.isLoading.set(true);

    try {
      const response = await fetch(`${ADK_BASE_URL}/run_sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName: APP_NAME,
          userId: USER_ID,
          sessionId: SESSION_ID,
          newMessage: {
            role: 'user',
            parts: [{ text }],
          },
          streaming: true,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr || jsonStr === '[DONE]') continue;

          try {
            this.processEvent(JSON.parse(jsonStr));
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (e) {
      console.error('Stream error:', e);
      this.updateLastAssistantMessage(msg => ({
        ...msg,
        content: msg.content || 'Something went wrong connecting to the agent.',
      }));
    } finally {
      this.isLoading.set(false);
    }
  }

  private processEvent(event: Record<string, unknown>): void {
    const content = event['content'] as Record<string, unknown> | undefined;
    const parts = content?.['parts'] as Record<string, unknown>[] | undefined;
    if (!parts?.length) return;

    for (const part of parts) {
      if (typeof part['text'] === 'string' && part['text']) {
        this.updateLastAssistantMessage(msg => ({
          ...msg,
          content: msg.content + part['text'],
        }));
      }

      const fnResponse = part['functionResponse'] as Record<string, unknown> | undefined;
      if (fnResponse) {
        const toolCall: ToolCallResult = {
          toolName: fnResponse['name'] as string,
          data: fnResponse['response'],
        };
        this.updateLastAssistantMessage(msg => ({
          ...msg,
          toolCalls: [...msg.toolCalls, toolCall],
        }));
      }
    }
  }

  private updateLastAssistantMessage(
    updater: (msg: ChatMessage) => ChatMessage,
  ): void {
    this.messages.update(msgs => {
      const last = msgs[msgs.length - 1];
      if (last?.role !== 'assistant') return msgs;
      return [...msgs.slice(0, -1), updater(last)];
    });
  }
}
