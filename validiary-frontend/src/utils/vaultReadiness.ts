export interface VaultDocument {
  id: string;
  documentType: string;
  documentNumber: string;
  expiryDate: string;
  category?: string;
  imageUrl?: string;
}

export type ComplianceCategoryName =
  | 'Identity & KYC'
  | 'Banking & Nominee'
  | 'Insurance & Health'
  | 'Vehicle Compliance';

export interface EssentialUploadSpec {
  id: string;
  label: string;
  keywords: string[];
  guidance: string;
}

export interface ManualChecklistSpec {
  id: string;
  label: string;
  guidance: string;
}

export interface EvaluatedUploadItem {
  id: string;
  label: string;
  guidance: string;
  status: 'verified' | 'missing';
  matchedDoc?: VaultDocument;
  isExpired: boolean;
}

export interface EvaluatedManualItem {
  id: string;
  label: string;
  guidance: string;
  completed: boolean;
}

export interface ReadinessCategoryResult {
  category: ComplianceCategoryName;
  description: string;
  uploadItems: EvaluatedUploadItem[];
  manualItems: EvaluatedManualItem[];
  autoDetectedItems: string[];
  missingItems: string[];
  completedCount: number;
  totalCount: number;
  score: number;
}

export interface VaultReadinessSummary {
  categories: ReadinessCategoryResult[];
  autoDetectedCount: number;
  missingCount: number;
  manualCompletedCount: number;
  totalManualCount: number;
  overallScore: number;
}

export interface TimelineSimulationResult {
  daysForward: number;
  totalDocs: number;
  validCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  renewedByAutoCount: number;
  healthScore: number;
  estimatedPenaltyInr: number;
  missingCoreDocs: string[];
}

interface CategoryBlueprint {
  category: ComplianceCategoryName;
  description: string;
  uploadSpecs: EssentialUploadSpec[];
  manualSpecs: ManualChecklistSpec[];
}

const COMPLIANCE_BLUEPRINTS: CategoryBlueprint[] = [
  {
    category: 'Identity & KYC',
    description: 'Core government identity proofs and mandatory KYC linkages.',
    uploadSpecs: [
      {
        id: 'pan-card',
        label: 'PAN Card',
        keywords: ['pan'],
        guidance: 'Apply or download e-PAN via NSDL Protean or incometax.gov.in.',
      },
      {
        id: 'aadhaar-card',
        label: 'Aadhaar Card',
        keywords: ['aadhaar', 'aadhar', 'uidai'],
        guidance: 'Download e-Aadhaar or update address at myaadhaar.uidai.gov.in.',
      },
      {
        id: 'passport',
        label: 'Passport',
        keywords: ['passport'],
        guidance: 'Apply or renew via Passport Seva (passportindia.gov.in).',
      },
      {
        id: 'voter-id',
        label: 'Voter ID (EPIC)',
        keywords: ['voter', 'epic'],
        guidance: 'Enroll or download e-EPIC via voters.eci.gov.in.',
      },
    ],
    manualSpecs: [
      {
        id: 'pan-aadhaar-linked',
        label: 'PAN-Aadhaar Linked',
        guidance: 'Verify linkage under Income Tax e-Filing "Link Aadhaar Status" to keep PAN operative.',
      },
      {
        id: 'digilocker-synced',
        label: 'DigiLocker KYC Verified',
        guidance: 'Sync verified digital records at digilocker.gov.in for instant verification.',
      },
    ],
  },
  {
    category: 'Banking & Nominee',
    description: 'Financial account records and registered beneficiary nominations.',
    uploadSpecs: [
      {
        id: 'bank-proof',
        label: 'Bank Passbook / Account Proof',
        keywords: ['bank', 'passbook', 'account', 'cheque', 'ifsc'],
        guidance: 'Upload your primary bank passbook front page or netbanking statement.',
      },
      {
        id: 'investment-proof',
        label: 'EPF / PPF / Demat Proof',
        keywords: ['epf', 'ppf', 'demat', 'nps', 'mutual', 'investment'],
        guidance: 'Download UAN passbook from epfindia.gov.in or CAS from NSDL/CDSL.',
      },
    ],
    manualSpecs: [
      {
        id: 'bank-demat-nominee',
        label: 'Bank & Demat Nominee Verified',
        guidance: 'Confirm nominee details in netbanking and NSDL/CDSL demat portals per SEBI/RBI norms.',
      },
      {
        id: 'bank-rekyc',
        label: 'Periodic Bank Re-KYC Completed',
        guidance: 'Complete periodic Re-KYC via bank app, branch, or Video KYC to avoid account freeze.',
      },
    ],
  },
  {
    category: 'Insurance & Health',
    description: 'Medical protection, life coverage, and family claim readiness.',
    uploadSpecs: [
      {
        id: 'health-insurance',
        label: 'Health Insurance Policy',
        keywords: ['health', 'mediclaim', 'medical', 'insurance'],
        guidance: 'Store active policy schedule from your insurer portal or DigiLocker.',
      },
      {
        id: 'life-insurance',
        label: 'Term / Life Insurance Policy',
        keywords: ['life', 'term', 'lic'],
        guidance: 'Keep policy bond PDF accessible for smooth family claim settlement.',
      },
      {
        id: 'abha-id',
        label: 'ABHA Health ID',
        keywords: ['abha', 'ayushman'],
        guidance: 'Create or retrieve your Ayushman Bharat Health Account at abha.abdm.gov.in.',
      },
    ],
    manualSpecs: [
      {
        id: 'family-tpa-shared',
        label: 'Family Informed of Policy & TPA Helplines',
        guidance: 'Share policy numbers and cashless hospital TPA details with family via Validiary.',
      },
    ],
  },
  {
    category: 'Vehicle Compliance',
    description: 'Mandatory Motor Vehicles Act documents for road legality.',
    uploadSpecs: [
      {
        id: 'driving-license',
        label: 'Driving License',
        keywords: ['driving', 'license', 'licence', 'dl'],
        guidance: 'Renew or fetch digital DL on Parivahan Sewa (parivahan.gov.in).',
      },
      {
        id: 'vehicle-rc',
        label: 'Vehicle RC',
        keywords: ['rc', 'registration', 'vehicle'],
        guidance: 'Download Registration Certificate via Vahan / mParivahan.',
      },
      {
        id: 'motor-insurance',
        label: 'Motor Insurance',
        keywords: ['motor', 'car', 'bike', 'two wheeler', 'third party'],
        guidance: 'Keep at least active Third-Party Motor Insurance (mandatory under MV Act).',
      },
      {
        id: 'puc-certificate',
        label: 'PUC Certificate',
        keywords: ['puc', 'pollution', 'emission'],
        guidance: 'Get an emission test at authorized centers (puc.parivahan.gov.in).',
      },
    ],
    manualSpecs: [
      {
        id: 'fastag-hsrp',
        label: 'FASTag KYC & HSRP Compliance Verified',
        guidance: 'Ensure FASTag KYC is active with your bank and HSRP plates are installed.',
      },
    ],
  },
];

const isDocExpiredAtDate = (expiryDateStr: string | undefined, referenceDate: Date): boolean => {
  if (!expiryDateStr) return false;
  const parsed = new Date(expiryDateStr);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < referenceDate.getTime();
};

const matchesKeyword = (documentType: string, keywords: string[]): boolean => {
  const normalized = (documentType || '').toLowerCase();
  return keywords.some((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(normalized);
  });
};

export const evaluateEssentialDocs = (
  documents: VaultDocument[],
  manualChecklist: Record<string, boolean> = {}
): VaultReadinessSummary => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let autoDetectedCount = 0;
  let missingCount = 0;
  let manualCompletedCount = 0;
  let totalManualCount = 0;

  const categories: ReadinessCategoryResult[] = COMPLIANCE_BLUEPRINTS.map((blueprint) => {
    const uploadItems: EvaluatedUploadItem[] = blueprint.uploadSpecs.map((spec) => {
      const matchedDoc = documents.find((doc) => matchesKeyword(doc.documentType, spec.keywords));

      if (matchedDoc) {
        autoDetectedCount += 1;
        return {
          id: spec.id,
          label: spec.label,
          guidance: spec.guidance,
          status: 'verified',
          matchedDoc,
          isExpired: isDocExpiredAtDate(matchedDoc.expiryDate, today),
        };
      }

      missingCount += 1;
      return {
        id: spec.id,
        label: spec.label,
        guidance: spec.guidance,
        status: 'missing',
        isExpired: false,
      };
    });

    const manualItems: EvaluatedManualItem[] = blueprint.manualSpecs.map((spec) => {
      totalManualCount += 1;
      const completed = Boolean(manualChecklist[spec.id]);
      if (completed) {
        manualCompletedCount += 1;
      }
      return {
        id: spec.id,
        label: spec.label,
        guidance: spec.guidance,
        completed,
      };
    });

    const autoDetectedItems = uploadItems
      .filter((item) => item.status === 'verified')
      .map((item) => item.label);

    const missingItems = uploadItems
      .filter((item) => item.status === 'missing')
      .map((item) => item.label);

    const completedUploads = uploadItems.filter((item) => item.status === 'verified').length;
    const completedManuals = manualItems.filter((item) => item.completed).length;
    const completedCount = completedUploads + completedManuals;
    const totalCount = uploadItems.length + manualItems.length;
    const score = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;

    return {
      category: blueprint.category,
      description: blueprint.description,
      uploadItems,
      manualItems,
      autoDetectedItems,
      missingItems,
      completedCount,
      totalCount,
      score,
    };
  });

  const totalCompleted = autoDetectedCount + manualCompletedCount;
  const totalItems = autoDetectedCount + missingCount + totalManualCount;
  const overallScore = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;

  return {
    categories,
    autoDetectedCount,
    missingCount,
    manualCompletedCount,
    totalManualCount,
    overallScore,
  };
};

const isCategoryAutoRenewed = (
  category: string,
  autoRenewCategories: string[] | Record<string, boolean>
): boolean => {
  if (Array.isArray(autoRenewCategories)) {
    return autoRenewCategories.includes(category);
  }
  return Boolean(autoRenewCategories[category]);
};

export const simulateVaultTimeline = (
  documents: VaultDocument[],
  daysForward: number,
  autoRenewCategories: string[] | Record<string, boolean>,
  penaltyPerDoc: number
): TimelineSimulationResult => {
  const safeDaysForward = Math.max(0, Math.round(daysForward));
  const safePenaltyPerDoc = Math.max(0, penaltyPerDoc);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(today);
  targetDate.setDate(targetDate.getDate() + safeDaysForward);

  let validCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;
  let renewedByAutoCount = 0;

  for (const doc of documents) {
    const docCategory = doc.category || 'Personal';
    const autoRenewed = isCategoryAutoRenewed(docCategory, autoRenewCategories);

    if (!doc.expiryDate) {
      validCount += 1;
      continue;
    }

    const expiryDate = new Date(doc.expiryDate);
    if (Number.isNaN(expiryDate.getTime())) {
      validCount += 1;
      continue;
    }

    const diffDays = Math.ceil(
      (expiryDate.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (autoRenewed) {
      validCount += 1;
      if (diffDays <= 30) {
        renewedByAutoCount += 1;
      }
      continue;
    }

    if (diffDays < 0) {
      expiredCount += 1;
    } else if (diffDays <= 30) {
      expiringSoonCount += 1;
    } else {
      validCount += 1;
    }
  }

  const missingCoreDocs: string[] = [];
  const docTypes = documents.map((d) => (d.documentType || '').toLowerCase());
  if (!docTypes.some((t) => t.includes('pan'))) missingCoreDocs.push('PAN Card');
  if (!docTypes.some((t) => t.includes('driving') || t.includes('license') || t.includes('dl'))) {
    missingCoreDocs.push('Driving License');
  }
  if (!docTypes.some((t) => t.includes('voter'))) missingCoreDocs.push('Voter ID');

  let healthScore = 100;
  healthScore -= expiredCount * 15;
  healthScore -= expiringSoonCount * 5;
  healthScore -= missingCoreDocs.length * 2;
  healthScore = Math.max(0, Math.min(100, healthScore));

  return {
    daysForward: safeDaysForward,
    totalDocs: documents.length,
    validCount,
    expiringSoonCount,
    expiredCount,
    renewedByAutoCount,
    healthScore,
    estimatedPenaltyInr: expiredCount * safePenaltyPerDoc,
    missingCoreDocs,
  };
};
