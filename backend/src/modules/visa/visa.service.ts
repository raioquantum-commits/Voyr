export type VisaPathway = 'f1_opt_stem' | 'h1b_specialty' | 'marriage_aos';

export type ChecklistStatus =
  | 'present'
  | 'missing'
  | 'warning'
  | 'needs_review'
  | 'sponsor_action'
  | 'not_applicable';

export interface VisaDocumentInput {
  type: string;
  name?: string;
  text?: string;
  expires_at?: string;
}

export interface VisaAnalyzeRequest {
  pathway: VisaPathway;
  applicant_name?: string;
  citizenship?: string;
  current_status?: string;
  location?: 'inside_us' | 'outside_us';
  facts?: Record<string, string | number | boolean | null | undefined>;
  documents?: VisaDocumentInput[];
  question?: string;
}

export interface SourceCitation {
  label: string;
  url: string;
  last_reviewed: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  owner: 'applicant' | 'sponsor' | 'school' | 'joint';
  priority: 'required' | 'conditional' | 'recommended';
  status: ChecklistStatus;
  explanation: string;
  next_action: string;
  matched_document?: string;
  sources: SourceCitation[];
}

export interface RiskFlag {
  id: string;
  severity: 'low' | 'medium' | 'high';
  title: string;
  explanation: string;
  next_action: string;
  human_review_recommended: boolean;
}

export interface ReadinessScores {
  completeness: number;
  consistency: number;
  deadline_risk: number;
  human_review_need: number;
}

export interface VisaAnalysis {
  pathway: VisaPathway;
  pathway_label: string;
  generated_at: string;
  legal_boundary: string;
  ocr: {
    provider: 'manual-text' | 'deepseek-ocr-ready';
    note: string;
  };
  scores: ReadinessScores;
  checklist: ChecklistItem[];
  risk_flags: RiskFlag[];
  next_actions: string[];
  coach_response: string;
  report_sections: Array<{ title: string; items: string[] }>;
}

interface RequirementTemplate {
  id: string;
  title: string;
  owner: ChecklistItem['owner'];
  priority: ChecklistItem['priority'];
  documentMatchers: string[];
  explanation: string;
  missingAction: string;
  sources: SourceCitation[];
  condition?: (request: VisaAnalyzeRequest) => boolean;
}

const REVIEWED = '2026-05-01';

const SOURCES = {
  uscisForms: {
    label: 'USCIS Forms',
    url: 'https://www.uscis.gov/forms',
    last_reviewed: REVIEWED,
  },
  uscisFees: {
    label: 'USCIS Filing Fees',
    url: 'https://www.uscis.gov/forms/filing-fees',
    last_reviewed: REVIEWED,
  },
  uscisPolicy: {
    label: 'USCIS Policy Manual',
    url: 'https://www.uscis.gov/policy-manual',
    last_reviewed: REVIEWED,
  },
  opt: {
    label: 'USCIS Optional Practical Training',
    url: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students',
    last_reviewed: REVIEWED,
  },
  stemOpt: {
    label: 'USCIS STEM OPT Extension',
    url: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/stem-opt',
    last_reviewed: REVIEWED,
  },
  h1b: {
    label: 'USCIS H-1B Specialty Occupations',
    url: 'https://www.uscis.gov/working-in-the-united-states/h-1b-specialty-occupations',
    last_reviewed: REVIEWED,
  },
  dolLca: {
    label: 'DOL Labor Condition Application',
    url: 'https://flag.dol.gov/programs/lca',
    last_reviewed: REVIEWED,
  },
  aos: {
    label: 'USCIS Green Card Through Marriage',
    url: 'https://www.uscis.gov/green-card/green-card-eligibility/green-card-for-immediate-relatives-of-us-citizen',
    last_reviewed: REVIEWED,
  },
};

const PATHWAY_LABELS: Record<VisaPathway, string> = {
  f1_opt_stem: 'F-1 OPT / STEM OPT',
  h1b_specialty: 'H-1B Specialty Occupation',
  marriage_aos: 'Marriage-Based Green Card Adjustment',
};

const REQUIREMENTS: Record<VisaPathway, RequirementTemplate[]> = {
  f1_opt_stem: [
    {
      id: 'passport',
      title: 'Valid passport',
      owner: 'applicant',
      priority: 'required',
      documentMatchers: ['passport'],
      explanation: 'Identity and travel document details must be consistent across the application packet.',
      missingAction: 'Upload the biographic page of your current passport and check the expiration date.',
      sources: [SOURCES.uscisForms],
    },
    {
      id: 'i20',
      title: 'Current I-20 with OPT or STEM OPT recommendation',
      owner: 'school',
      priority: 'required',
      documentMatchers: ['i-20', 'i20', 'form i-20', 'dso'],
      explanation: 'The school recommendation is central to OPT/STEM OPT filing readiness.',
      missingAction: 'Request the correct I-20 from your DSO and upload all pages after signature.',
      sources: [SOURCES.opt, SOURCES.stemOpt],
    },
    {
      id: 'i765',
      title: 'Form I-765 readiness',
      owner: 'applicant',
      priority: 'required',
      documentMatchers: ['i-765', 'form i-765', 'employment authorization'],
      explanation: 'Employment authorization requests use Form I-765 and must match the selected eligibility category.',
      missingAction: 'Prepare Form I-765 details and verify category, fee, signature, and filing timing.',
      sources: [SOURCES.uscisForms, SOURCES.uscisFees],
    },
    {
      id: 'stem-employer',
      title: 'STEM OPT employer and training plan evidence',
      owner: 'sponsor',
      priority: 'conditional',
      documentMatchers: ['i-983', 'training plan', 'e-verify', 'employer'],
      explanation: 'STEM OPT adds employer and training-plan obligations that standard post-completion OPT does not require.',
      missingAction: 'Confirm employer participation and prepare the training plan before filing STEM OPT.',
      sources: [SOURCES.stemOpt],
      condition: (request) => String(request.facts?.opt_type || '').toLowerCase().includes('stem'),
    },
  ],
  h1b_specialty: [
    {
      id: 'passport',
      title: 'Valid passport',
      owner: 'applicant',
      priority: 'required',
      documentMatchers: ['passport'],
      explanation: 'Identity details must be consistent across passport, status records, petition evidence, and forms.',
      missingAction: 'Upload the current passport biographic page.',
      sources: [SOURCES.uscisForms],
    },
    {
      id: 'i797',
      title: 'Prior approval notice or current status evidence',
      owner: 'applicant',
      priority: 'conditional',
      documentMatchers: ['i-797', 'i797', 'approval notice'],
      explanation: 'Prior approval and current status documents are important for extensions, transfers, and status maintenance review.',
      missingAction: 'Upload prior I-797 notices, I-94 records, or current status evidence if available.',
      sources: [SOURCES.h1b],
    },
    {
      id: 'offer-letter',
      title: 'Offer letter with role, salary, worksite, and employer details',
      owner: 'sponsor',
      priority: 'required',
      documentMatchers: ['offer', 'employment letter', 'salary', 'worksite'],
      explanation: 'The role, salary, and worksite drive specialty occupation and LCA alignment checks.',
      missingAction: 'Ask the employer to provide a signed offer or support letter with role, duties, salary, and worksite.',
      sources: [SOURCES.h1b, SOURCES.dolLca],
    },
    {
      id: 'lca',
      title: 'Certified Labor Condition Application',
      owner: 'sponsor',
      priority: 'required',
      documentMatchers: ['lca', 'eta-9035', 'labor condition'],
      explanation: 'The employer generally needs a certified LCA before filing the H-1B petition.',
      missingAction: 'Confirm the employer or attorney has prepared or certified the LCA before Form I-129 filing.',
      sources: [SOURCES.dolLca, SOURCES.h1b],
    },
    {
      id: 'degree',
      title: 'Degree certificate and transcripts',
      owner: 'applicant',
      priority: 'required',
      documentMatchers: ['degree', 'transcript', 'diploma'],
      explanation: 'Education evidence supports the specialty occupation qualification analysis.',
      missingAction: 'Upload degree certificate, transcripts, and credential evaluation if foreign equivalency is needed.',
      sources: [SOURCES.h1b],
    },
  ],
  marriage_aos: [
    {
      id: 'marriage-certificate',
      title: 'Marriage certificate',
      owner: 'joint',
      priority: 'required',
      documentMatchers: ['marriage certificate'],
      explanation: 'The marriage certificate establishes the qualifying family relationship.',
      missingAction: 'Upload the official marriage certificate and certified translation if not in English.',
      sources: [SOURCES.aos, SOURCES.uscisForms],
    },
    {
      id: 'lawful-entry',
      title: 'Proof of lawful entry or inspection',
      owner: 'applicant',
      priority: 'required',
      documentMatchers: ['i-94', 'visa stamp', 'admission', 'entry'],
      explanation: 'Adjustment eligibility often depends on entry and status facts that must be reviewed carefully.',
      missingAction: 'Upload I-94, visa stamp, passport entry stamp, or other admission evidence.',
      sources: [SOURCES.aos, SOURCES.uscisPolicy],
    },
    {
      id: 'i130-i485',
      title: 'Core forms: I-130 and I-485 packet readiness',
      owner: 'joint',
      priority: 'required',
      documentMatchers: ['i-130', 'i-485', 'adjustment'],
      explanation: 'The relationship petition and adjustment application are central to the case packet.',
      missingAction: 'Prepare current USCIS form editions, signatures, filing fees, and supporting evidence.',
      sources: [SOURCES.uscisForms, SOURCES.uscisFees],
    },
    {
      id: 'affidavit-support',
      title: 'Affidavit of Support and financial evidence',
      owner: 'sponsor',
      priority: 'required',
      documentMatchers: ['i-864', 'affidavit of support', 'tax return', 'w-2', 'pay stub'],
      explanation: 'Financial sponsorship is a common blocker and should be reviewed early.',
      missingAction: 'Upload sponsor tax returns, W-2s, pay stubs, and Form I-864 preparation details.',
      sources: [SOURCES.uscisForms, SOURCES.uscisPolicy],
    },
    {
      id: 'bona-fide-marriage',
      title: 'Bona fide marriage evidence',
      owner: 'joint',
      priority: 'recommended',
      documentMatchers: ['lease', 'joint bank', 'insurance', 'photos', 'affidavit'],
      explanation: 'Relationship evidence helps show the marriage is genuine, not just legally valid.',
      missingAction: 'Collect joint financial, residence, insurance, travel, photo, and affidavit evidence.',
      sources: [SOURCES.aos],
    },
  ],
};

const HIGH_RISK_FACTS = [
  'prior_denial',
  'rfe_received',
  'noid_received',
  'overstay',
  'unauthorized_employment',
  'criminal_history',
  'removal_proceedings',
  'misrepresentation_concern',
];

function normalize(value: string | undefined): string {
  return (value || '').toLowerCase();
}

function hasDocument(documents: VisaDocumentInput[], matchers: string[]): VisaDocumentInput | undefined {
  return documents.find((document) => {
    const haystack = `${document.type} ${document.name || ''} ${document.text || ''}`.toLowerCase();
    return matchers.some((matcher) => haystack.includes(matcher.toLowerCase()));
  });
}

function isExpired(date: string | undefined): boolean {
  if (!date) return false;
  const parsed = new Date(date);
  return !Number.isNaN(parsed.getTime()) && parsed.getTime() < Date.now();
}

function isExpiringSoon(date: string | undefined): boolean {
  if (!date) return false;
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return false;
  const days = (parsed.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  return days >= 0 && days <= 180;
}

function buildChecklist(request: VisaAnalyzeRequest): ChecklistItem[] {
  const documents = request.documents || [];
  return REQUIREMENTS[request.pathway]
    .filter((template) => !template.condition || template.condition(request))
    .map((template) => {
      const matched = hasDocument(documents, template.documentMatchers);
      let status: ChecklistStatus = matched ? 'present' : 'missing';
      let nextAction = matched ? 'Review extracted fields for accuracy and keep this document attached to the case.' : template.missingAction;

      if (matched && isExpired(matched.expires_at)) {
        status = 'warning';
        nextAction = 'This document appears expired. Upload a current version or add professional review notes.';
      } else if (matched && isExpiringSoon(matched.expires_at)) {
        status = 'warning';
        nextAction = 'This document expires soon. Confirm whether it remains valid for your expected filing or travel timeline.';
      } else if (!matched && template.owner === 'sponsor') {
        status = 'sponsor_action';
      }

      return {
        id: template.id,
        title: template.title,
        owner: template.owner,
        priority: template.priority,
        status,
        explanation: template.explanation,
        next_action: nextAction,
        matched_document: matched?.name || matched?.type,
        sources: template.sources,
      };
    });
}

function buildRiskFlags(request: VisaAnalyzeRequest, checklist: ChecklistItem[]): RiskFlag[] {
  const risks: RiskFlag[] = [];
  const missingRequired = checklist.filter((item) => item.priority === 'required' && item.status !== 'present');
  const sponsorActions = checklist.filter((item) => item.status === 'sponsor_action');
  const warnings = checklist.filter((item) => item.status === 'warning');

  if (missingRequired.length > 0) {
    risks.push({
      id: 'missing-required',
      severity: 'high',
      title: `${missingRequired.length} required item${missingRequired.length === 1 ? '' : 's'} not ready`,
      explanation: 'Required items should be resolved before relying on the packet for filing preparation.',
      next_action: 'Start with the missing required items at the top of the checklist.',
      human_review_recommended: missingRequired.length >= 3,
    });
  }

  if (sponsorActions.length > 0) {
    risks.push({
      id: 'sponsor-actions',
      severity: 'medium',
      title: 'Sponsor or employer action is blocking readiness',
      explanation: 'Some immigration steps depend on an employer, school, or sponsor rather than the applicant alone.',
      next_action: 'Invite or contact the responsible sponsor and request the listed documents.',
      human_review_recommended: false,
    });
  }

  if (warnings.length > 0) {
    risks.push({
      id: 'document-warnings',
      severity: 'medium',
      title: 'Document expiration or quality warnings found',
      explanation: 'Expired or soon-expiring documents can create avoidable filing or travel problems.',
      next_action: 'Replace expired documents and confirm validity windows.',
      human_review_recommended: false,
    });
  }

  for (const fact of HIGH_RISK_FACTS) {
    if (request.facts?.[fact]) {
      risks.push({
        id: `high-risk-${fact}`,
        severity: 'high',
        title: 'Professional review recommended',
        explanation: `${fact.replaceAll('_', ' ')} can materially affect immigration strategy and should not be handled as a simple checklist item.`,
        next_action: 'Speak with a licensed immigration attorney or qualified accredited representative before filing.',
        human_review_recommended: true,
      });
    }
  }

  return risks;
}

function buildScores(checklist: ChecklistItem[], risks: RiskFlag[]): ReadinessScores {
  const actionable = checklist.filter((item) => item.status !== 'not_applicable');
  const present = checklist.filter((item) => item.status === 'present');
  const warnings = checklist.filter((item) => item.status === 'warning').length;
  const highRisk = risks.filter((risk) => risk.severity === 'high').length;
  const humanReview = risks.filter((risk) => risk.human_review_recommended).length;

  const completeness = actionable.length === 0 ? 0 : Math.round((present.length / actionable.length) * 100);
  const consistency = Math.max(35, 100 - warnings * 18 - highRisk * 12);
  const deadlineRisk = Math.min(100, warnings * 25 + highRisk * 20);
  const humanReviewNeed = Math.min(100, humanReview * 35 + highRisk * 18);

  return {
    completeness,
    consistency,
    deadline_risk: deadlineRisk,
    human_review_need: humanReviewNeed,
  };
}

function buildCoachResponse(request: VisaAnalyzeRequest, checklist: ChecklistItem[], risks: RiskFlag[]): string {
  const question = normalize(request.question);
  const missing = checklist.filter((item) => item.status !== 'present');
  const reviewNeeded = risks.some((risk) => risk.human_review_recommended);

  if (reviewNeeded) {
    return 'Your case has at least one fact pattern that should be reviewed by a qualified immigration professional. I can help organize documents and explain official requirements, but I should not give legal strategy for high-risk facts.';
  }

  if (question.includes('lawyer') || question.includes('attorney')) {
    return 'A lawyer is not required for every straightforward case, but professional review is useful when there are denials, RFEs, overstays, criminal issues, employer complexity, or weak evidence. This tool helps prepare and verify the packet before that review.';
  }

  if (missing.length > 0) {
    return `Start with "${missing[0].title}". It is currently marked ${missing[0].status.replace('_', ' ')} because ${missing[0].explanation.toLowerCase()}`;
  }

  return 'Your current document set looks complete for this Phase 1 readiness check. Review extracted fields, confirm current USCIS fees and form editions, and consider professional review before filing if any facts are unusual.';
}

function buildReportSections(checklist: ChecklistItem[], risks: RiskFlag[]): VisaAnalysis['report_sections'] {
  return [
    {
      title: 'Ready Documents',
      items: checklist.filter((item) => item.status === 'present').map((item) => item.title),
    },
    {
      title: 'Missing or Blocked Items',
      items: checklist.filter((item) => item.status !== 'present').map((item) => `${item.title}: ${item.next_action}`),
    },
    {
      title: 'Risk Review',
      items: risks.length > 0 ? risks.map((risk) => `${risk.title}: ${risk.next_action}`) : ['No high-priority risk flags in this Phase 1 scan.'],
    },
    {
      title: 'Source Appendix',
      items: Array.from(new Set(checklist.flatMap((item) => item.sources.map((source) => `${source.label} (${source.last_reviewed}) - ${source.url}`)))),
    },
  ];
}

function buildNextActions(checklist: ChecklistItem[], risks: RiskFlag[]): string[] {
  const actions = checklist
    .filter((item) => item.status !== 'present')
    .slice(0, 4)
    .map((item) => item.next_action);

  if (risks.some((risk) => risk.human_review_recommended)) {
    actions.unshift('Book professional review before relying on this packet for filing.');
  }

  if (actions.length === 0) {
    actions.push('Export the readiness report and verify current form editions and fees before filing.');
  }

  return actions;
}

export interface VisaPhaseOneService {
  analyze(request: VisaAnalyzeRequest): VisaAnalysis;
}

export function createVisaPhaseOneService(): VisaPhaseOneService {
  return {
    analyze(request: VisaAnalyzeRequest): VisaAnalysis {
      const checklist = buildChecklist(request);
      const risks = buildRiskFlags(request, checklist);
      const scores = buildScores(checklist, risks);

      return {
        pathway: request.pathway,
        pathway_label: PATHWAY_LABELS[request.pathway],
        generated_at: new Date().toISOString(),
        legal_boundary:
          'This is immigration preparation support and general legal information, not legal advice or legal representation. High-risk facts should be reviewed by a qualified professional.',
        ocr: {
          provider: process.env.VISA_OCR_PROVIDER === 'deepseek-ocr' ? 'deepseek-ocr-ready' : 'manual-text',
          note:
            process.env.VISA_OCR_PROVIDER === 'deepseek-ocr'
              ? 'DeepSeek-OCR can be attached through an external GPU OCR worker; this API contract is ready for extracted text input.'
              : 'Phase 1 accepts uploaded document metadata and pasted text. OCR is abstracted so DeepSeek-OCR or another provider can be added behind the same contract.',
        },
        scores,
        checklist,
        risk_flags: risks,
        next_actions: buildNextActions(checklist, risks),
        coach_response: buildCoachResponse(request, checklist, risks),
        report_sections: buildReportSections(checklist, risks),
      };
    },
  };
}
