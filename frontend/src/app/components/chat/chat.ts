import {
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
  Type,
  effect,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { AgentService } from '../../services/agent.service';
import { COMPONENT_REGISTRY } from '../component-registry';
import { ToolCallResult } from '../../models/types';

@Component({
  selector: 'app-chat',
  imports: [NgComponentOutlet],
  templateUrl: './chat.html',
  styleUrl: './chat.scss',
})
export class Chat {
  protected readonly agent = inject(AgentService);
  protected readonly inputText = signal('');
  private readonly scrollContainer = viewChild<ElementRef<HTMLElement>>('scrollContainer');

  constructor() {
    effect(() => {
      this.agent.messages();
      setTimeout(() => this.scrollToBottom());
    });
  }

  protected getComponent(toolCall: ToolCallResult): Type<unknown> | null {
    return COMPONENT_REGISTRY[toolCall.toolName] ?? null;
  }

  protected getComponentInputs(toolCall: ToolCallResult): Record<string, unknown> {
    return { data: toolCall.data };
  }

  protected async send(): Promise<void> {
    const text = this.inputText().trim();
    if (!text || this.agent.isLoading()) return;
    this.inputText.set('');
    await this.agent.sendMessage(text);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  private scrollToBottom(): void {
    const el = this.scrollContainer()?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }
}
