import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';

import { ApiError } from '../../../../core/net/api-error.model';
import { BadgeTone } from '../../../../shared/components/status-badge/status-badge.component';
import { PopupService } from '../../../../shared/popup/popup.service';
import { CitizenService } from '../../../../services/citizen.service';
import { DEFAULT_PAGE_SIZE, PageState, TableColumn } from '../../../../shared/models/table.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { UiLoaderService } from '../../../../shared/ui-loader/ui-loader.service';
import { Citizen, CitizenFormValue } from '../../models/citizen.model';
import { CitizenFormPanelComponent, CitizenPanelMode } from '../citizen-form-panel/citizen-form-panel.component';

@Component({
  selector: 'app-citizen-list',
  standalone: false,
  templateUrl: './citizen-list.component.html',
  styleUrl: './citizen-list.component.scss',
})
export class CitizenListComponent implements OnInit {
  private readonly citizens = inject(CitizenService);
  private readonly offcanvas = inject(NgbOffcanvas);
  private readonly toast = inject(ToastService);
  private readonly loader = inject(UiLoaderService);
  private readonly popup = inject(PopupService);

  protected readonly columns: TableColumn[] = [
    { key: 'citizen', header: 'Householder', width: 'minmax(12rem, 2fr)' },
    { key: 'nic', header: 'NIC', width: 'minmax(8rem, 1fr)' },
    { key: 'contact', header: 'Contact', width: 'minmax(9rem, 1.2fr)' },
    { key: 'town', header: 'Town', width: 'minmax(7rem, 1fr)' },
    { key: 'household', header: 'Household', width: 'minmax(7rem, 1fr)' },
    { key: 'status', header: 'Status', width: 'minmax(8rem, 1fr)' },
    { key: 'actions', header: '', width: '3rem', align: 'end' },
  ];

  protected readonly items = signal<Citizen[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly page = signal(1);

  protected readonly pageState = computed<PageState>(() => ({
    page: this.page(),
    pageSize: DEFAULT_PAGE_SIZE,
    totalItems: this.total(),
  }));

  ngOnInit(): void {
    this.fetch();
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.fetch();
  }

  protected onPageChange(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected statusLabel(citizen: Citizen): string {
    if (citizen.status && citizen.status !== 'ACTIVE') {
      return 'Inactive';
    }
    return citizen.signedIn ? 'Active' : 'Awaiting sign-in';
  }

  protected statusTone(citizen: Citizen): BadgeTone {
    if (citizen.status && citizen.status !== 'ACTIVE') {
      return 'neutral';
    }
    return citizen.signedIn ? 'success' : 'warning';
  }

  protected async openRegister(): Promise<void> {
    const value = await this.openPanel('create');
    if (!value) {
      return;
    }

    this.loader.show('Registering citizen...');

    this.citizens.register(value).subscribe({
      next: (citizen) => {
        this.loader.hide();
        this.toast.success('Citizen registered', `${citizen.fullName || value.fullName} was added and sign-in details were sent.`);
        this.page.set(1);
        this.fetch();
      },
      error: (error: ApiError) => {
        this.loader.hide();
        this.toast.error('Registration failed', error?.message ?? 'Please check the details and try again.');
      },
    });
  }

  protected openView(citizen: Citizen): void {
    this.withDetails(citizen, (details) => this.openPanel('view', details));
  }

  protected openEdit(citizen: Citizen): void {
    this.withDetails(citizen, async (details) => {
      const value = await this.openPanel('edit', details);
      if (!value) {
        return;
      }

      this.loader.show('Saving changes...');
      this.citizens.update(details.id, value).subscribe({
        next: (updated) => {
          this.loader.hide();
          this.toast.success('Citizen updated', `${updated.fullName}'s household record was saved.`);
          this.fetch();
        },
        error: (error: ApiError) => {
          this.loader.hide();
          this.toast.error('Update failed', error?.message ?? 'Please try again.');
        },
      });
    });
  }

  protected resendWelcome(citizen: Citizen): void {
    this.loader.show('Sending sign-in details...');
    this.citizens.resendWelcome(citizen.id).subscribe({
      next: () => {
        this.loader.hide();
        this.toast.success('Sign-in details sent', `New sign-in details are on their way to ${citizen.email}.`);
      },
      error: (error: ApiError) => {
        this.loader.hide();
        this.toast.error('Could not send sign-in details', error?.message ?? 'Please try again.');
      },
    });
  }

  protected confirmRemove(citizen: Citizen): void {
    this.popup
      .confirm({
        title: 'Remove this household?',
        message: `${citizen.fullName || citizen.email} and their personal data will be removed from the registry.`,
        confirmText: 'Remove',
        variant: 'danger',
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        this.loader.show('Removing citizen...');
        this.citizens.remove(citizen.id).subscribe({
          next: () => {
            this.loader.hide();
            this.toast.success('Citizen removed', `${citizen.fullName || citizen.email} is no longer in the registry.`);
            this.fetch();
          },
          error: (error: ApiError) => {
            this.loader.hide();
            this.toast.error('Could not remove the citizen', error?.message ?? 'Please try again.');
          },
        });
      });
  }

  private withDetails(citizen: Citizen, open: (details: Citizen) => void): void {
    this.loader.show('Loading household...');
    this.citizens.findById(citizen.id).subscribe({
      next: (details) => {
        this.loader.hide();
        open(details);
      },
      error: (error: ApiError) => {
        this.loader.hide();
        this.toast.error('Could not load the household', error?.message ?? 'Please try again.');
      },
    });
  }

  private async openPanel(mode: CitizenPanelMode, citizen?: Citizen): Promise<CitizenFormValue | undefined> {
    const panel = this.offcanvas.open(CitizenFormPanelComponent, {
      position: 'end',
      panelClass: 'side-panel-offcanvas',
      backdrop: true,
      scroll: false,
    });
    panel.componentInstance.mode = mode;
    panel.componentInstance.citizen = citizen ?? null;

    return panel.result.catch(() => undefined);
  }

  private fetch(): void {
    this.loading.set(true);

    this.citizens
      .findAll({ search: this.search(), page: this.page(), pageSize: DEFAULT_PAGE_SIZE })
      .subscribe({
        next: (result) => {
          this.items.set(result.items);
          this.total.set(result.totalItems);
          this.loading.set(false);
        },
        error: (error: ApiError) => {
          this.loading.set(false);
          this.toast.error('Could not load the registry', error?.message ?? 'Please try again.');
        },
      });
  }
}
