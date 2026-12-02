import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../core/api/api.service';
import { Net } from '../core/net/net';
import { NetworkService } from '../core/net/network.service';
import { SelectOption } from '../shared/models/user-role.model';

interface AreaJson {
  id: string;
  code?: string;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class AreaService {
  private readonly api = inject(ApiService);
  private readonly network = inject(NetworkService);

  dsDivisions(district: string): Observable<SelectOption[]> {
    const net = Net.get();
    net.url = this.api.getApiUrl('areaDsDivisions');
    net.addParam('district', district);

    return this.network.unwrap<AreaJson[]>(net).pipe(map((areas) => (areas ?? []).map(toOption)));
  }

  createDsDivision(name: string, district: string): Observable<SelectOption> {
    const net = Net.post();
    net.url = this.api.getApiUrl('areaDsDivisionCreate');
    net.body = { name, district };

    return this.network.unwrap<AreaJson>(net).pipe(map(toOption));
  }

  gnDivisions(district: string, dsDivision: string): Observable<SelectOption[]> {
    const net = Net.get();
    net.url = this.api.getApiUrl('areaGnDivisions');
    net.addParam('district', district);
    net.addParam('dsDivision', dsDivision);

    return this.network.unwrap<AreaJson[]>(net).pipe(map((areas) => (areas ?? []).map(toOption)));
  }

  createGnDivision(name: string, district: string, dsDivision: string): Observable<SelectOption> {
    const net = Net.post();
    net.url = this.api.getApiUrl('areaGnDivisionCreate');
    net.body = { name, district, dsDivision };

    return this.network.unwrap<AreaJson>(net).pipe(map(toOption));
  }
}

function toOption(area: AreaJson): SelectOption {
  return { value: area.name, label: area.name };
}
