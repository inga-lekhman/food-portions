import { Component, computed, input } from '@angular/core';

/** Tiny trend line of the latest values. The numbers beside it carry the meaning. */
@Component({
  selector: 'app-sparkline',
  template: `
    @if (points()) {
      <svg viewBox="0 0 72 28" aria-hidden="true"><polyline [attr.points]="points()" /></svg>
    }
  `,
  styles: `
    :host {
      display: block;
      width: 72px;
      height: 28px;
    }
    polyline {
      fill: none;
      stroke: var(--accent);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class Sparkline {
  readonly values = input.required<readonly number[]>();

  protected readonly points = computed(() => {
    const values = this.values().slice(-12);
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const range = Math.max(...values) - min;
    return values
      .map((v, i) => {
        const x = 2 + (68 * i) / (values.length - 1);
        const y = range === 0 ? 14 : 25 - (22 * (v - min)) / range;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });
}
