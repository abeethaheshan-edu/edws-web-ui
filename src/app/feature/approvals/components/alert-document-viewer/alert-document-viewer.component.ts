import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { SafeUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-alert-document-viewer',
  standalone: false,
  templateUrl: './alert-document-viewer.component.html',
  styleUrl: './alert-document-viewer.component.scss',
})
export class AlertDocumentViewerComponent {
  @Input() pages: SafeUrl[] = [];
  @Input() documentReady = false;
  @Input() loading = false;
  @Output() downloadPdf = new EventEmitter<void>();

  private static readonly MIN = 50;
  private static readonly MAX = 160;
  private static readonly STEP = 10;

  protected readonly zoom = signal(100);

  protected get canZoomIn(): boolean {
    return this.zoom() < AlertDocumentViewerComponent.MAX;
  }

  protected get canZoomOut(): boolean {
    return this.zoom() > AlertDocumentViewerComponent.MIN;
  }

  protected zoomIn(): void {
    if (this.canZoomIn) {
      this.zoom.update((value) => value + AlertDocumentViewerComponent.STEP);
    }
  }

  protected zoomOut(): void {
    if (this.canZoomOut) {
      this.zoom.update((value) => value - AlertDocumentViewerComponent.STEP);
    }
  }

  protected resetZoom(): void {
    this.zoom.set(100);
  }

  protected onDownload(): void {
    this.downloadPdf.emit();
  }
}
