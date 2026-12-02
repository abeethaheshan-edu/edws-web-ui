import { Component, Input } from '@angular/core';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

@Component({
  selector: 'app-status-badge',
  standalone: false,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  @Input({ required: true }) label = '';
  @Input() tone: BadgeTone = 'neutral';

  private static readonly variants: Record<BadgeTone, string> = {
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    info: 'info',
    neutral: 'secondary',
  };

  protected get variant(): string {
    return StatusBadgeComponent.variants[this.tone] ?? 'secondary';
  }
}
