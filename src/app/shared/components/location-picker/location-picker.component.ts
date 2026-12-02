import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import * as L from 'leaflet';

import { isInsideSriLanka } from '../../validators/custom-validators';

export interface PickedLocation {
  latitude: number;
  longitude: number;
}

const SRI_LANKA_CENTER: L.LatLngTuple = [7.6, 80.7];
const SRI_LANKA_ZOOM = 7;
const HOME_ZOOM = 16;
const COORDINATE_DECIMALS = 6;

const HOME_PIN = L.divIcon({
  className: 'home-pin',
  html: '<span class="home-pin__dot"></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

@Component({
  selector: 'app-location-picker',
  standalone: false,
  templateUrl: './location-picker.component.html',
  styleUrl: './location-picker.component.scss',
})
export class LocationPickerComponent implements AfterViewInit, OnChanges, OnDestroy {
  private readonly zone = inject(NgZone);

  @Input() latitude: number | null = null;
  @Input() longitude: number | null = null;
  @Input() readonly = false;

  @Output() locationChange = new EventEmitter<PickedLocation>();

  @ViewChild('mapHost', { static: true }) private mapHost!: ElementRef<HTMLDivElement>;

  private map?: L.Map;
  private homeMarker?: L.Marker;
  private resizeObserver?: ResizeObserver;

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => this.createMap());
    this.showHome(true);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.map && (changes['latitude'] || changes['longitude'])) {
      this.showHome(!this.homeMarker);
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.map?.remove();
    this.map = undefined;
  }

  private createMap(): void {
    this.map = L.map(this.mapHost.nativeElement, {
      center: SRI_LANKA_CENTER,
      zoom: SRI_LANKA_ZOOM,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
    }).addTo(this.map);

    this.map.on('click', (event: L.LeafletMouseEvent) => {
      if (!this.readonly) {
        this.pick(event.latlng);
      }
    });

    setTimeout(() => this.map?.invalidateSize());
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
      this.resizeObserver.observe(this.mapHost.nativeElement);
    }
  }

  private showHome(moveMap: boolean): void {
    if (!this.map) {
      return;
    }
    if (this.latitude === null || this.longitude === null || !isInsideSriLanka(this.latitude, this.longitude)) {
      this.homeMarker?.remove();
      this.homeMarker = undefined;
      return;
    }

    const home = L.latLng(this.latitude, this.longitude);
    if (this.homeMarker) {
      this.homeMarker.setLatLng(home);
    } else {
      this.homeMarker = L.marker(home, { icon: HOME_PIN, draggable: !this.readonly, keyboard: false }).addTo(this.map);
      this.homeMarker.on('dragend', () => this.pick(this.homeMarker!.getLatLng()));
    }
    if (moveMap) {
      this.map.setView(home, HOME_ZOOM);
    }
  }

  private pick(position: L.LatLng): void {
    const location: PickedLocation = {
      latitude: Number(position.lat.toFixed(COORDINATE_DECIMALS)),
      longitude: Number(position.lng.toFixed(COORDINATE_DECIMALS)),
    };
    this.zone.run(() => this.locationChange.emit(location));
  }
}
