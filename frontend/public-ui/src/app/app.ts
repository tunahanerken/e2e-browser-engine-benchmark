import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import { TabsModule } from '@openng/optimus-ui/tabs';
import { CardModule } from '@openng/optimus-ui/card';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { InputMaskModule } from '@openng/optimus-ui/inputmask';
import { InputNumberModule } from '@openng/optimus-ui/inputnumber';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { SelectModule } from '@openng/optimus-ui/select';
import { MultiSelectModule } from '@openng/optimus-ui/multiselect';
import { AutoCompleteModule, AutoCompleteCompleteEvent } from '@openng/optimus-ui/autocomplete';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { SliderModule } from '@openng/optimus-ui/slider';
import { RatingModule } from '@openng/optimus-ui/rating';
import { RadioButtonModule } from '@openng/optimus-ui/radiobutton';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { FileUploadModule, FileUploadHandlerEvent } from '@openng/optimus-ui/fileupload';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TagModule } from '@openng/optimus-ui/tag';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageModule } from '@openng/optimus-ui/message';
import { TableModule } from '@openng/optimus-ui/table';
import { DividerModule } from '@openng/optimus-ui/divider';
import { MessageService } from '@openng/optimus-ui/api';

import {
  ApplicationResponse,
  CatalogOptionsResponse,
  CreateApplicationRequest,
  PublicApplicationSummary,
  SummaryStatsResponse,
  UploadResponse
} from './models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TabsModule,
    CardModule,
    InputTextModule,
    InputMaskModule,
    InputNumberModule,
    TextareaModule,
    SelectModule,
    MultiSelectModule,
    AutoCompleteModule,
    DatePickerModule,
    SliderModule,
    RatingModule,
    RadioButtonModule,
    ToggleSwitchModule,
    CheckboxModule,
    FileUploadModule,
    ButtonModule,
    TagModule,
    ToastModule,
    MessageModule,
    TableModule,
    DividerModule
  ],
  providers: [MessageService],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly messageService = inject(MessageService);

  activeTab = signal<string>('apply');
  catalog = signal<CatalogOptionsResponse | null>(null);
  stats = signal<SummaryStatsResponse | null>(null);
  recentApplications = signal<PublicApplicationSummary[]>([]);
  filteredSectors = signal<string[]>([]);

  submitting = signal(false);
  uploading = signal(false);
  submitAttempted = signal(false);
  validationErrors = signal<string[]>([]);
  liveAnnouncement = signal('');

  submittedApplication = signal<ApplicationResponse | null>(null);
  uploadedFile = signal<UploadResponse | null>(null);

  // Lookup state
  lookupCode = '';
  lookupLoading = signal(false);
  lookupError = signal<string | null>(null);
  lookupResult = signal<ApplicationResponse | null>(null);

  // Form fields covering all OpenNG input types
  fullName = '';
  email = '';
  phone = '';
  projectTitle = '';
  category: string | null = null;
  city: string | null = null;
  sector = '';
  selectedTags: string[] = [];
  plannedStartAt: Date | null = new Date(2026, 11, 15, 10, 30);
  targetEndDate: Date | null = new Date(2027, 5, 20);
  requestedBudget: number | null = 350000;
  priorityLevel = 70;
  readinessScore = 4;
  supportType = 'Hibe';
  isUrgent = false;
  summary = '';
  acceptedTerms = false;

  ngOnInit(): void {
    this.loadCatalog();
    this.loadStatsAndRecent();
  }

  loadCatalog(): void {
    this.http.get<CatalogOptionsResponse>('/api/catalog/options').subscribe({
      next: (data) => {
        this.catalog.set(data);
        this.filteredSectors.set(data.sectors);
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Katalog Hatası',
          detail: 'Public API seçenekleri yüklenemedi.'
        });
      }
    });
  }

  loadStatsAndRecent(): void {
    this.http.get<SummaryStatsResponse>('/api/applications/stats').subscribe({
      next: (data) => this.stats.set(data),
      error: () => {}
    });

    this.http.get<PublicApplicationSummary[]>('/api/applications/recent').subscribe({
      next: (list) => this.recentApplications.set(list),
      error: () => {}
    });
  }

  filterSectors(event: AutoCompleteCompleteEvent): void {
    const query = (event.query || '').trim().toLowerCase();
    const all = this.catalog()?.sectors ?? [];
    if (!query) {
      this.filteredSectors.set([...all]);
      return;
    }
    this.filteredSectors.set(all.filter((item) => item.toLowerCase().includes(query)));
  }

  onCustomUpload(event: FileUploadHandlerEvent): void {
    const file = event.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    const formData = new FormData();
    formData.append('file', file, file.name);

    this.http.post<UploadResponse>('/api/applications/upload', formData).subscribe({
      next: (res) => {
        this.uploadedFile.set(res);
        this.uploading.set(false);
        this.liveAnnouncement.set(`Dosya yüklendi: ${res.fileName}`);
        this.messageService.add({
          severity: 'success',
          summary: 'Belge Yüklendi',
          detail: `${res.fileName} (${res.sizeBytes} bayt)`
        });
      },
      error: (err) => {
        this.uploading.set(false);
        const detail = err?.error?.error || 'Belge yüklenirken hata oluştu.';
        this.messageService.add({
          severity: 'error',
          summary: 'Yükleme Hatası',
          detail
        });
      }
    });
  }

  clearUploadedFile(): void {
    this.uploadedFile.set(null);
  }

  private collectValidationErrors(): string[] {
    const errors: string[] = [];
    if (!this.fullName.trim()) errors.push('Ad Soyad alanını doldurunuz.');
    if (!this.email.trim() || !this.email.includes('@')) errors.push('Geçerli bir e-posta adresi giriniz.');
    if (!this.phone || this.phone.includes('_')) errors.push('Telefon numarasını eksiksiz giriniz.');
    if (!this.projectTitle.trim()) errors.push('Proje başlığını giriniz.');
    if (!this.category) errors.push('Başvuru kategorisi seçiniz.');
    if (!this.city) errors.push('Şehir seçiniz.');
    if (!this.sector.trim()) errors.push('Sektör alanını seçiniz veya yazınız.');
    if (!this.selectedTags.length) errors.push('En az bir teknoloji etiketi seçiniz.');
    if (!this.plannedStartAt) errors.push('Planlanan başlangıç tarih ve saatini seçiniz.');
    if (!this.targetEndDate) errors.push('Hedef teslim tarihini seçiniz.');
    if (!this.requestedBudget || this.requestedBudget <= 0) errors.push('Talep edilen bütçe sıfırdan büyük olmalıdır.');
    if (!this.readinessScore || this.readinessScore < 1) errors.push('Kurumsal hazırlık puanı (1-5) seçiniz.');
    if (!this.supportType) errors.push('Destek türünü seçiniz.');
    if (this.summary.trim().length < 10) errors.push('Proje özeti en az 10 karakter olmalıdır.');
    if (!this.acceptedTerms) errors.push('KVKK ve başvuru koşullarını onaylayınız.');
    return errors;
  }

  submitApplication(): void {
    this.submitAttempted.set(true);
    const errors = this.collectValidationErrors();
    this.validationErrors.set(errors);

    if (errors.length > 0) {
      this.liveAnnouncement.set(`Formda ${errors.length} doğrulama hatası var.`);
      const summaryEl = document.getElementById('validation-summary');
      summaryEl?.focus();
      return;
    }

    this.submitting.set(true);
    const payload: CreateApplicationRequest = {
      fullName: this.fullName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      projectTitle: this.projectTitle.trim(),
      category: this.category!,
      city: this.city!,
      sector: this.sector.trim(),
      tags: [...this.selectedTags],
      plannedStartAt: this.plannedStartAt!.toISOString(),
      targetEndDate: this.formatDateOnly(this.targetEndDate!),
      requestedBudget: this.requestedBudget!,
      priorityLevel: this.priorityLevel,
      readinessScore: this.readinessScore,
      supportType: this.supportType,
      isUrgent: this.isUrgent,
      acceptedTerms: this.acceptedTerms,
      summary: this.summary.trim(),
      attachmentFileName: this.uploadedFile()?.fileName ?? null,
      attachmentSizeBytes: this.uploadedFile()?.sizeBytes ?? null
    };

    this.http.post<ApplicationResponse>('/api/applications', payload).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.submittedApplication.set(created);
        this.lookupCode = created.trackingCode;
        this.liveAnnouncement.set(`Başvurunuz alındı. Takip kodu: ${created.trackingCode}`);
        this.messageService.add({
          severity: 'success',
          summary: 'Başvuru Alındı',
          detail: `Takip Kodu: ${created.trackingCode}`
        });
        this.loadStatsAndRecent();
      },
      error: (err) => {
        this.submitting.set(false);
        const serverErrors: string[] = err?.error?.errors ?? [err?.error?.error || 'Başvuru kaydedilemedi.'];
        this.validationErrors.set(serverErrors);
        this.liveAnnouncement.set('Başvuru kaydedilirken sunucu hatası oluştu.');
        this.messageService.add({
          severity: 'error',
          summary: 'Başvuru Hatası',
          detail: serverErrors[0]
        });
      }
    });
  }

  resetForm(): void {
    this.submitAttempted.set(false);
    this.validationErrors.set([]);
    this.submittedApplication.set(null);
    this.uploadedFile.set(null);
    this.fullName = '';
    this.email = '';
    this.phone = '';
    this.projectTitle = '';
    this.category = null;
    this.city = null;
    this.sector = '';
    this.selectedTags = [];
    this.plannedStartAt = new Date(2026, 11, 15, 10, 30);
    this.targetEndDate = new Date(2027, 5, 20);
    this.requestedBudget = 350000;
    this.priorityLevel = 70;
    this.readinessScore = 4;
    this.supportType = 'Hibe';
    this.isUrgent = false;
    this.summary = '';
    this.acceptedTerms = false;
  }

  openLookupForCode(code: string): void {
    this.lookupCode = code;
    this.activeTab.set('status');
    this.lookupApplication();
  }

  lookupApplication(): void {
    const code = this.lookupCode.trim();
    if (!code) {
      this.lookupError.set('Lütfen bir takip kodu giriniz.');
      this.lookupResult.set(null);
      return;
    }

    this.lookupLoading.set(true);
    this.lookupError.set(null);
    this.lookupResult.set(null);

    this.http.get<ApplicationResponse>(`/api/applications/${encodeURIComponent(code)}`).subscribe({
      next: (res) => {
        this.lookupLoading.set(false);
        this.lookupResult.set(res);
        this.liveAnnouncement.set(`${res.trackingCode} başvuru durumu: ${this.statusLabel(res.status)}`);
      },
      error: (err) => {
        this.lookupLoading.set(false);
        this.lookupError.set(err?.error?.error || 'Başvuru bulunamadı.');
      }
    });
  }

  statusLabel(status: string): string {
    switch (status) {
      case 'Approved':
        return 'Onaylandı';
      case 'Rejected':
        return 'Reddedildi';
      default:
        return 'İncelemede';
    }
  }

  statusSeverity(status: string): 'success' | 'danger' | 'warn' {
    switch (status) {
      case 'Approved':
        return 'success';
      case 'Rejected':
        return 'danger';
      default:
        return 'warn';
    }
  }

  private formatDateOnly(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
