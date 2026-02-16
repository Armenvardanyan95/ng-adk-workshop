import { Component, computed, input } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { DynamicCardData } from '../../models/types';

@Component({
  selector: 'app-dynamic-card',
  imports: [CurrencyPipe, DecimalPipe],
  templateUrl: './dynamic-card.html',
  styleUrl: './dynamic-card.scss',
})
export class DynamicCard {
  readonly data = input.required<DynamicCardData>();

  protected readonly maxBarValue = computed(() => {
    const d = this.data();
    if (d.type !== 'bar-chart') return 0;
    return Math.max(...d.data.map(item => item.value));
  });

  protected readonly pieSlices = computed(() => {
    const d = this.data();
    if (d.type !== 'pie-chart') return [];

    const total = d.data.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return [];

    const colors = [
      '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6',
      '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
    ];

    let cumulativePercent = 0;
    return d.data.map((item, i) => {
      const percent = (item.value / total) * 100;
      const start = cumulativePercent;
      cumulativePercent += percent;
      return {
        label: item.label,
        value: item.value,
        percent,
        start,
        end: cumulativePercent,
        color: colors[i % colors.length],
      };
    });
  });

  protected readonly conicGradient = computed(() => {
    const slices = this.pieSlices();
    if (!slices.length) return 'conic-gradient(#e2e8f0 0% 100%)';
    const stops = slices.map(s => `${s.color} ${s.start}% ${s.end}%`);
    return `conic-gradient(${stops.join(', ')})`;
  });

  protected barPercent(value: number): number {
    const max = this.maxBarValue();
    return max > 0 ? (value / max) * 100 : 0;
  }
}
