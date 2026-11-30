import { test } from './engine-fixture';
import {
  CORPORATE_REVIEWERS,
  fillPublicApplicationForm,
  reviewAndVerifyLifecycle,
  type CorporateReviewerCredentials,
  type PublicApplicationInput
} from './workflow-helpers';

interface LoadScenarioTemplate {
  key: string;
  label: string;
  input: Omit<PublicApplicationInput, 'fullName' | 'projectTitle'> & {
    applicantBase: string;
    projectBase: string;
  };
  reviewer: CorporateReviewerCredentials;
  decision: 'approve' | 'reject';
  reasonPattern: RegExp;
  expectedReasonCode: string;
  approvedBudget?: string;
}

const BASE_SCENARIOS: LoadScenarioTemplate[] = [
  {
    key: 'L01',
    label: 'Teknoloji Ar-Ge / İstanbul / Upload + Onay (Reviewer)',
    input: {
      applicantBase: 'Tunahan Kaya',
      email: 'tunahan.l01@example.com',
      phoneDigits: '5329876501',
      projectBase: 'Otonom Kalite Motoru',
      category: 'Teknoloji Ar-Ge',
      city: 'İstanbul',
      sectorQuery: 'Yazılım',
      sectorOption: 'Yazılım & Yapay Zeka',
      tags: ['.NET 10', 'Angular', 'Docker'],
      startDay: '16',
      endDay: '22',
      budget: '480000',
      ratingIndex: 4,
      supportType: 'Ortak Yatırım',
      urgent: true,
      summary: 'Çoklu tarayıcı motorlarıyla paralel doğrulama yapan kurumsal test otomasyon platformu.',
      uploadFile: true,
      sliderStepsRight: 2
    },
    reviewer: CORPORATE_REVIEWERS.reviewer,
    decision: 'approve',
    reasonPattern: /Yüksek İnovasyon Potansiyeli/i,
    expectedReasonCode: 'HIGH_INNOVATION',
    approvedBudget: '450000'
  },
  {
    key: 'L02',
    label: 'Dijital Altyapı / Ankara / Red - Bütçe Limiti (Admin)',
    input: {
      applicantBase: 'Deniz Aksoy',
      email: 'deniz.l02@example.com',
      phoneDigits: '5051112202',
      projectBase: 'Yüksek Maliyetli Çekirdek Dönüşüm',
      category: 'Dijital Altyapı',
      city: 'Ankara',
      sectorQuery: 'Finans',
      sectorOption: 'Finansal Teknolojiler',
      tags: ['PostgreSQL', 'Rust'],
      startDay: '17',
      endDay: '23',
      budget: '950000',
      ratingIndex: 2,
      supportType: 'Hibe',
      urgent: false,
      summary: 'Yüksek bütçeli finansal altyapı göç projesi; bütçe limiti kontrol senaryosu.',
      uploadFile: false,
      sliderStepsRight: 1
    },
    reviewer: CORPORATE_REVIEWERS.admin,
    decision: 'reject',
    reasonPattern: /Bütçe Limiti Aşıldı/i,
    expectedReasonCode: 'BUDGET_EXCEEDED'
  },
  {
    key: 'L03',
    label: 'Yeşil Dönüşüm / İzmir / Upload + Onay (Admin)',
    input: {
      applicantBase: 'Elif Yılmaz',
      email: 'elif.l03@example.com',
      phoneDigits: '5334455603',
      projectBase: 'Karbon İzleme Sensör Ağı',
      category: 'Yeşil Dönüşüm',
      city: 'İzmir',
      sectorQuery: 'Enerji',
      sectorOption: 'Enerji & İklim',
      tags: ['Kubernetes', 'Docker', 'PostgreSQL'],
      startDay: '18',
      endDay: '24',
      budget: '390000',
      ratingIndex: 4,
      supportType: 'Hibe',
      urgent: true,
      summary: 'Organize sanayi tesisleri için gerçek zamanlı emisyon ölçüm ve raporlama sistemi.',
      uploadFile: true,
      sliderStepsRight: 3
    },
    reviewer: CORPORATE_REVIEWERS.admin,
    decision: 'approve',
    reasonPattern: /Stratejik Hedeflerle Uyumlu/i,
    expectedReasonCode: 'STRATEGIC_FIT',
    approvedBudget: '390000'
  },
  {
    key: 'L04',
    label: 'Yapay Zeka & Otomasyon / Bursa / Red - Eksik Doküman (Reviewer)',
    input: {
      applicantBase: 'Mert Demir',
      email: 'mert.l04@example.com',
      phoneDigits: '5427788904',
      projectBase: 'Görüntü İşleme Kalite Hattı',
      category: 'Yapay Zeka & Otomasyon',
      city: 'Bursa',
      sectorQuery: 'Otomasyon',
      sectorOption: 'Üretim & Otomasyon',
      tags: ['AI / ML', 'Rust', 'Docker'],
      startDay: '19',
      endDay: '25',
      budget: '620000',
      ratingIndex: 1,
      supportType: 'Teknik Mentorluk',
      urgent: false,
      summary: 'Otomotiv montaj hattında kamera tabanlı anomali tespiti için erken aşama prototip.',
      uploadFile: false,
      sliderStepsRight: 2
    },
    reviewer: CORPORATE_REVIEWERS.reviewer,
    decision: 'reject',
    reasonPattern: /Eksik Teknik Dokümantasyon/i,
    expectedReasonCode: 'MISSING_DOCS'
  },
  {
    key: 'L05',
    label: 'Kurumsal İşbirliği / Antalya / Upload + Onay (Reviewer)',
    input: {
      applicantBase: 'Zeynep Arıkan',
      email: 'zeynep.l05@example.com',
      phoneDigits: '5359900105',
      projectBase: 'Akıllı Soğuk Zincir Lojistik',
      category: 'Kurumsal İşbirliği',
      city: 'Antalya',
      sectorQuery: 'Lojistik',
      sectorOption: 'E-Ticaret & Lojistik',
      tags: ['.NET 10', 'PostgreSQL', 'Angular'],
      startDay: '20',
      endDay: '26',
      budget: '310000',
      ratingIndex: 4,
      supportType: 'Ortak Yatırım',
      urgent: true,
      summary: 'Tarım ve gıda sevkiyatında sıcaklık sapmalarını öngören tedarik zinciri portalı.',
      uploadFile: true,
      sliderStepsRight: 2
    },
    reviewer: CORPORATE_REVIEWERS.reviewer,
    decision: 'approve',
    reasonPattern: /Hızlı Geri Dönüş/i,
    expectedReasonCode: 'FAST_ROI',
    approvedBudget: '300000'
  },
  {
    key: 'L06',
    label: 'Teknoloji Ar-Ge / Kocaeli / Red - Kapsam Dışı (Admin)',
    input: {
      applicantBase: 'Caner Öztürk',
      email: 'caner.l06@example.com',
      phoneDigits: '5362233406',
      projectBase: 'Deneysel Aviyonik Simülatörü',
      category: 'Teknoloji Ar-Ge',
      city: 'Kocaeli',
      sectorQuery: 'Savunma',
      sectorOption: 'Savunma & Havacılık',
      tags: ['Rust', 'Kubernetes'],
      startDay: '21',
      endDay: '27',
      budget: '870000',
      ratingIndex: 2,
      supportType: 'Hibe',
      urgent: false,
      summary: 'Yüksek doğruluklu donanım döngülü uçuş kontrol simülasyon ortamı tasarımı.',
      uploadFile: false,
      sliderStepsRight: 1
    },
    reviewer: CORPORATE_REVIEWERS.admin,
    decision: 'reject',
    reasonPattern: /Kapsam Dışı Proje/i,
    expectedReasonCode: 'OUT_OF_SCOPE'
  },
  {
    key: 'L07',
    label: 'Yapay Zeka & Otomasyon / İstanbul / Upload + Onay (Admin)',
    input: {
      applicantBase: 'Seda Aydın',
      email: 'seda.l07@example.com',
      phoneDigits: '5375566707',
      projectBase: 'Klinik Triyaj Karar Destek',
      category: 'Yapay Zeka & Otomasyon',
      city: 'İstanbul',
      sectorQuery: 'Sağlık',
      sectorOption: 'Sağlık Teknolojileri',
      tags: ['AI / ML', '.NET 10', 'Angular'],
      startDay: '22',
      endDay: '28',
      budget: '540000',
      ratingIndex: 4,
      supportType: 'Ortak Yatırım',
      urgent: true,
      summary: 'Acil servis ön değerlendirme süreçlerini hızlandıran açıklanabilir klinik yapay zeka.',
      uploadFile: true,
      sliderStepsRight: 3
    },
    reviewer: CORPORATE_REVIEWERS.admin,
    decision: 'approve',
    reasonPattern: /Yüksek İnovasyon Potansiyeli/i,
    expectedReasonCode: 'HIGH_INNOVATION',
    approvedBudget: '520000'
  },
  {
    key: 'L08',
    label: 'Yeşil Dönüşüm / Ankara / Red - Bütçe Limiti (Reviewer)',
    input: {
      applicantBase: 'Burak Şahin',
      email: 'burak.l08@example.com',
      phoneDigits: '5388899008',
      projectBase: 'Mikro Şebeke Depolama Kümesi',
      category: 'Yeşil Dönüşüm',
      city: 'Ankara',
      sectorQuery: 'Enerji',
      sectorOption: 'Enerji & İklim',
      tags: ['Docker', 'Kubernetes', 'Rust'],
      startDay: '11',
      endDay: '18',
      budget: '990000',
      ratingIndex: 2,
      supportType: 'Hibe',
      urgent: false,
      summary: 'Kampüs ölçeğinde batarya depolama ve pik yük dengeleme enerji yönetim yazılımı.',
      uploadFile: false,
      sliderStepsRight: 2
    },
    reviewer: CORPORATE_REVIEWERS.reviewer,
    decision: 'reject',
    reasonPattern: /Bütçe Limiti Aşıldı/i,
    expectedReasonCode: 'BUDGET_EXCEEDED'
  },
  {
    key: 'L09',
    label: 'Dijital Altyapı / İzmir / Upload + Onay (Reviewer)',
    input: {
      applicantBase: 'Gökhan Çelik',
      email: 'gokhan.l09@example.com',
      phoneDigits: '5391122309',
      projectBase: 'Açık Bankacılık API Geçidi',
      category: 'Dijital Altyapı',
      city: 'İzmir',
      sectorQuery: 'Finans',
      sectorOption: 'Finansal Teknolojiler',
      tags: ['.NET 10', 'PostgreSQL', 'Docker'],
      startDay: '12',
      endDay: '19',
      budget: '430000',
      ratingIndex: 4,
      supportType: 'Teknik Mentorluk',
      urgent: true,
      summary: 'PSD2 uyumlu düşük gecikmeli finansal veri paylaşımı ve denetim izi altyapısı.',
      uploadFile: true,
      sliderStepsRight: 2
    },
    reviewer: CORPORATE_REVIEWERS.reviewer,
    decision: 'approve',
    reasonPattern: /Stratejik Hedeflerle Uyumlu/i,
    expectedReasonCode: 'STRATEGIC_FIT',
    approvedBudget: '410000'
  },
  {
    key: 'L10',
    label: 'Kurumsal İşbirliği / Bursa / Red - Eksik Doküman (Admin)',
    input: {
      applicantBase: 'İrem Koç',
      email: 'irem.l10@example.com',
      phoneDigits: '5303344510',
      projectBase: 'Dijital İkiz Bakım Planlayıcı',
      category: 'Kurumsal İşbirliği',
      city: 'Bursa',
      sectorQuery: 'Otomasyon',
      sectorOption: 'Üretim & Otomasyon',
      tags: ['Angular', 'AI / ML'],
      startDay: '13',
      endDay: '21',
      budget: '510000',
      ratingIndex: 0,
      supportType: 'Ortak Yatırım',
      urgent: false,
      summary: 'CNC tezgah arızalarını titreşim verisinden tahminleyen kestirimci bakım uygulaması.',
      uploadFile: false,
      sliderStepsRight: 1
    },
    reviewer: CORPORATE_REVIEWERS.admin,
    decision: 'reject',
    reasonPattern: /Eksik Teknik Dokümantasyon/i,
    expectedReasonCode: 'MISSING_DOCS'
  },
  {
    key: 'L11',
    label: 'Teknoloji Ar-Ge / Antalya / Upload + Onay (Admin)',
    input: {
      applicantBase: 'Emre Yıldırım',
      email: 'emre.l11@example.com',
      phoneDigits: '5316677811',
      projectBase: 'Gerçek Zamanlı Filo Optimizasyonu',
      category: 'Teknoloji Ar-Ge',
      city: 'Antalya',
      sectorQuery: 'Lojistik',
      sectorOption: 'E-Ticaret & Lojistik',
      tags: ['Rust', 'PostgreSQL', 'Kubernetes'],
      startDay: '14',
      endDay: '22',
      budget: '360000',
      ratingIndex: 4,
      supportType: 'Hibe',
      urgent: true,
      summary: 'Şehir içi dağıtım rotalarını anlık trafik verisiyle optimize eden Rust tabanlı motor.',
      uploadFile: true,
      sliderStepsRight: 3
    },
    reviewer: CORPORATE_REVIEWERS.admin,
    decision: 'approve',
    reasonPattern: /Hızlı Geri Dönüş/i,
    expectedReasonCode: 'FAST_ROI',
    approvedBudget: '360000'
  },
  {
    key: 'L12',
    label: 'Dijital Altyapı / Kocaeli / Red - Kapsam Dışı (Reviewer)',
    input: {
      applicantBase: 'Nazlı Polat',
      email: 'nazli.l12@example.com',
      phoneDigits: '5349988712',
      projectBase: 'Biyomedikal Görüntü Arşiv Bulutu',
      category: 'Dijital Altyapı',
      city: 'Kocaeli',
      sectorQuery: 'Sağlık',
      sectorOption: 'Sağlık Teknolojileri',
      tags: ['.NET 10', 'Docker', 'AI / ML'],
      startDay: '16',
      endDay: '24',
      budget: '740000',
      ratingIndex: 1,
      supportType: 'Teknik Mentorluk',
      urgent: false,
      summary: 'Hastaneler arası DICOM görüntü paylaşımı için yüksek hacimli arşivleme denemesi.',
      uploadFile: false,
      sliderStepsRight: 2
    },
    reviewer: CORPORATE_REVIEWERS.reviewer,
    decision: 'reject',
    reasonPattern: /Kapsam Dışı Proje/i,
    expectedReasonCode: 'OUT_OF_SCOPE'
  }
];

const REQUESTED_COUNT = Math.max(1, Number(process.env.LOAD_SCENARIOS || '12') || 12);

const ACTIVE_SCENARIOS = Array.from({ length: REQUESTED_COUNT }, (_, idx) => {
  const base = BASE_SCENARIOS[idx % BASE_SCENARIOS.length];
  const cycle = Math.floor(idx / BASE_SCENARIOS.length) + 1;
  const seq = String(idx + 1).padStart(2, '0');
  const tag = cycle > 1 ? `${base.key}-R${cycle}` : base.key;
  return {
    ...base,
    seq,
    tag,
    title: `[Load ${seq}/${REQUESTED_COUNT}] ${tag}: ${base.label}`
  };
});

test.describe(`Parallel E2E Load Suite (${REQUESTED_COUNT} Full OpenNG -> Corporate Lifecycles)`, () => {
  for (const scenario of ACTIVE_SCENARIOS) {
    test(scenario.title, async ({ page, engineName, workerCount }, testInfo) => {
      const trackingCode = await fillPublicApplicationForm(page, {
        ...scenario.input,
        fullName: `${scenario.input.applicantBase} [${scenario.tag} w${workerCount}]`,
        projectTitle: `${scenario.input.projectBase} [${engineName} ${scenario.tag}]`
      });

      if (scenario.seq === '01') {
        const userAgent = await page.evaluate(() => navigator.userAgent).catch(() => '');
        if (userAgent) {
          testInfo.annotations.push({ type: 'userAgent', description: userAgent });
        }
      }

      const decisionNote = `Paralel yük testi (${scenario.tag}, ${engineName}, w=${workerCount}, worker#${testInfo.workerIndex}) kararı.`;

      await reviewAndVerifyLifecycle(page, {
        trackingCode,
        reviewer: scenario.reviewer,
        decision: scenario.decision,
        reasonPattern: scenario.reasonPattern,
        expectedReasonCode: scenario.expectedReasonCode,
        approvedBudget: scenario.approvedBudget,
        note: decisionNote
      });
    });
  }
});
