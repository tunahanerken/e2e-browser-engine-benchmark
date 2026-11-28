import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';

import { CardModule } from '@openng/optimus-ui/card';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { PasswordModule } from '@openng/optimus-ui/password';
import { SelectModule } from '@openng/optimus-ui/select';
import { InputNumberModule } from '@openng/optimus-ui/inputnumber';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { TagModule } from '@openng/optimus-ui/tag';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageModule } from '@openng/optimus-ui/message';
import { RatingModule } from '@openng/optimus-ui/rating';
import { DividerModule } from '@openng/optimus-ui/divider';
import { MessageService } from '@openng/optimus-ui/api';

import {
  ApplicationResponse,
  LoginResponse,
  SelectOption,
  SummaryStatsResponse
} from './models';

const SESSION_KEY = 'corp_portal_session';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    InputTextModule,
    PasswordModule,
    SelectModule,
    InputNumberModule,
    TextareaModule,
    ToggleSwitchModule,
    ButtonModule,
    TableModule,
    DialogModule,
    TagModule,
    ToastModule,
    MessageModule,
    RatingModule,
    DividerModule
  ],
  providers: [MessageService],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly messageService = inject(MessageService);

  session = signal<LoginResponse | null>(null);
  loginEmail = '';
  loginPassword = '';
  loginLoading = signal(false);
  loginError = signal<string | null>(null);

  summary = signal<SummaryStatsResponse | null>(null);
  applications = signal<ApplicationResponse[]>([]);
  loadingList = signal(false);
  liveAnnouncement = signal('');

  // Filter state
  filterSearch = '';
  filterStatus: string | null = null;
  filterCategory: string | null = null;
  filterUrgentOnly = false;

  readonly statusOptions: SelectOption[] = [
    { label: 'Tüm Durumlar', value: '' },
    { label: 'Bekleyen', value: 'Pending' },
    { label: 'Onaylanan', value: 'Approved' },
    { label: 'Reddedilen', value: 'Rejected' }
  ];

  readonly categoryOptions: SelectOption[] = [
    { label: 'Tüm Kategoriler', value: '' },
    { label: 'Teknoloji Ar-Ge', value: 'Teknoloji Ar-Ge' },
    { label: 'Yeşil Dönüşüm', value: 'Yeşil Dönüşüm' },
    { label: 'Kurumsal İşbirliği', value: 'Kurumsal İşbirliği' },
    { label: 'Dijital Altyapı', value: 'Dijital Altyapı' },
    { label: 'Yapay Zeka & Otomasyon', value: 'Yapay Zeka & Otomasyon' }
  ];

  readonly reasonOptions: SelectOption[] = [
    { label: 'Onay: Stratejik Hedeflerle Uyumlu', value: 'STRATEGIC_FIT' },
    { label: 'Onay: Yüksek İnovasyon Potansiyeli', value: 'HIGH_INNOVATION' },
    { label: 'Onay: Hızlı Geri Dönüş & Hazır Ekip', value: 'FAST_ROI' },
    { label: 'Red: Bütçe Limiti Aşıldı', value: 'BUDGET_EXCEEDED' },
    { label: 'Red: Eksik Teknik Dokümantasyon', value: 'MISSING_DOCS' },
    { label: 'Red: Kapsam Dışı Proje', value: 'OUT_OF_SCOPE' }
  ];

  // Dialog & decision state
  dialogVisible = false;
  selectedApplication = signal<ApplicationResponse | null>(null);
  decisionReason = 'STRATEGIC_FIT';
  decisionBudget: number | null = 0;
  decisionNote = '';
  decisionNotify = true;
  decisionError = signal<string | null>(null);
  decisionSaving = signal(false);

  ngOnInit(): void {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as LoginResponse;
        if (parsed?.token) {
          this.session.set(parsed);
          this.refreshDashboard();
        }
      } catch {
        sessionStorage.removeItem(SESSION_KEY);
      }
    }
  }

  fillDemoCredentials(): void {
    this.loginEmail = 'reviewer@corp.local';
    this.loginPassword = 'CorpPass123!';
  }

  login(): void {
    this.loginError.set(null);
    if (!this.loginEmail.trim() || !this.loginPassword) {
      this.loginError.set('Kurumsal e-posta ve parola alanlarını doldurunuz.');
      return;
    }

    this.loginLoading.set(true);
    this.http
      .post<LoginResponse>('/api/auth/login', {
        email: this.loginEmail.trim(),
        password: this.loginPassword
      })
      .subscribe({
        next: (res) => {
          this.loginLoading.set(false);
          this.session.set(res);
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(res));
          this.liveAnnouncement.set(`Giriş başarılı. Hoş geldiniz ${res.fullName}`);
          this.messageService.add({
            severity: 'success',
            summary: 'Oturum Açıldı',
            detail: res.fullName
          });
          this.refreshDashboard();
        },
        error: () => {
          this.loginLoading.set(false);
          this.loginError.set('Geçersiz kurumsal kimlik bilgileri.');
        }
      });
  }

  logout(): void {
    sessionStorage.removeItem(SESSION_KEY);
    this.session.set(null);
    this.applications.set([]);
    this.summary.set(null);
    this.dialogVisible = false;
  }

  private authHeaders(): HttpHeaders {
    const token = this.session()?.token ?? '';
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  refreshDashboard(): void {
    this.loadSummary();
    this.loadApplications();
  }

  loadSummary(): void {
    this.http
      .get<SummaryStatsResponse>('/api/reviews/summary', { headers: this.authHeaders() })
      .subscribe({
        next: (data) => this.summary.set(data),
        error: (err) => {
          if (err?.status === 401) this.logout();
        }
      });
  }

  loadApplications(): void {
    this.loadingList.set(true);
    let params = new HttpParams();
    if (this.filterStatus) params = params.set('status', this.filterStatus);
    if (this.filterCategory) params = params.set('category', this.filterCategory);
    if (this.filterSearch.trim()) params = params.set('search', this.filterSearch.trim());
    if (this.filterUrgentOnly) params = params.set('urgentOnly', 'true');

    this.http
      .get<ApplicationResponse[]>('/api/reviews', {
        headers: this.authHeaders(),
        params
      })
      .subscribe({
        next: (list) => {
          this.loadingList.set(false);
          this.applications.set(list);
        },
        error: (err) => {
          this.loadingList.set(false);
          if (err?.status === 401) this.logout();
        }
      });
  }

  clearFilters(): void {
    this.filterSearch = '';
    this.filterStatus = null;
    this.filterCategory = null;
    this.filterUrgentOnly = false;
    this.loadApplications();
  }

  openReviewDialog(app: ApplicationResponse): void {
    this.selectedApplication.set(app);
    this.decisionReason = app.decisionReasonCode || 'STRATEGIC_FIT';
    this.decisionBudget = app.approvedBudget ?? app.requestedBudget;
    this.decisionNote = app.reviewerNote || '';
    this.decisionNotify = true;
    this.decisionError.set(null);
    this.dialogVisible = true;
  }

  closeDialog(): void {
    this.dialogVisible = false;
  }

  submitDecision(action: 'approve' | 'reject'): void {
    const app = this.selectedApplication();
    if (!app) return;

    if (!this.decisionNote.trim()) {
      this.decisionError.set('Karar verebilmek için kurumsal değerlendirme notu zorunludur.');
      return;
    }

    this.decisionError.set(null);
    this.decisionSaving.set(true);

    const payload = {
      reasonCode: this.decisionReason,
      reviewerNote: this.decisionNote.trim(),
      approvedBudget: action === 'approve' ? (this.decisionBudget ?? app.requestedBudget) : 0,
      notifyApplicant: this.decisionNotify
    };

    this.http
      .post<ApplicationResponse>(`/api/reviews/${app.id}/${action}`, payload, {
        headers: this.authHeaders()
      })
      .subscribe({
        next: (updated) => {
          this.decisionSaving.set(false);
          this.dialogVisible = false;
          this.selectedApplication.set(updated);
          const actionText = action === 'approve' ? 'onaylandı' : 'reddedildi';
          this.liveAnnouncement.set(`${updated.trackingCode} başvurusu ${actionText}.`);
          this.messageService.add({
            severity: action === 'approve' ? 'success' : 'warn',
            summary: action === 'approve' ? 'Başvuru Onaylandı' : 'Başvuru Reddedildi',
            detail: `${updated.trackingCode} — ${updated.projectTitle}`
          });
          this.refreshDashboard();
        },
        error: (err) => {
          this.decisionSaving.set(false);
          this.decisionError.set(err?.error?.error || 'Karar kaydedilemedi.');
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
        return 'Beklemede';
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
}
