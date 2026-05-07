import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../../infra/error-handler.js';
import { createVisaPhaseOneService, type VisaAnalyzeRequest, type VisaPathway } from './visa.service.js';

const router = Router();
const service = createVisaPhaseOneService();

const SUPPORTED_PATHWAYS: VisaPathway[] = ['f1_opt_stem', 'h1b_specialty', 'marriage_aos'];

function parsePathway(value: unknown): VisaPathway {
  if (typeof value !== 'string' || !SUPPORTED_PATHWAYS.includes(value as VisaPathway)) {
    throw new ValidationError(`pathway must be one of: ${SUPPORTED_PATHWAYS.join(', ')}`);
  }
  return value as VisaPathway;
}

function parseDocuments(value: unknown): VisaAnalyzeRequest['documents'] {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    throw new ValidationError('documents must be an array');
  }
  return value.map((document, index) => {
    if (!document || typeof document !== 'object') {
      throw new ValidationError(`documents[${index}] must be an object`);
    }
    const candidate = document as Record<string, unknown>;
    if (typeof candidate.type !== 'string' || candidate.type.trim().length === 0) {
      throw new ValidationError(`documents[${index}].type is required`);
    }
    return {
      type: candidate.type.trim(),
      name: typeof candidate.name === 'string' ? candidate.name.trim() : undefined,
      text: typeof candidate.text === 'string' ? candidate.text : undefined,
      expires_at: typeof candidate.expires_at === 'string' ? candidate.expires_at : undefined,
    };
  });
}

router.get('/pathways', (_req: Request, res: Response) => {
  res.status(200).json({
    pathways: [
      {
        id: 'f1_opt_stem',
        label: 'F-1 OPT / STEM OPT',
        description: 'Student employment authorization preparation, DSO documents, employer readiness, and filing timing.',
      },
      {
        id: 'h1b_specialty',
        label: 'H-1B Specialty Occupation',
        description: 'Employer-sponsored role, LCA, petition evidence, degree alignment, and status document readiness.',
      },
      {
        id: 'marriage_aos',
        label: 'Marriage-Based Green Card Adjustment',
        description: 'Relationship, lawful entry, affidavit of support, civil documents, and adjustment packet readiness.',
      },
    ],
  });
});

router.post('/analyze', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as Record<string, unknown>;
    const request: VisaAnalyzeRequest = {
      pathway: parsePathway(body.pathway),
      applicant_name: typeof body.applicant_name === 'string' ? body.applicant_name.trim() : undefined,
      citizenship: typeof body.citizenship === 'string' ? body.citizenship.trim() : undefined,
      current_status: typeof body.current_status === 'string' ? body.current_status.trim() : undefined,
      location: body.location === 'outside_us' ? 'outside_us' : 'inside_us',
      facts: body.facts && typeof body.facts === 'object' && !Array.isArray(body.facts)
        ? (body.facts as VisaAnalyzeRequest['facts'])
        : {},
      documents: parseDocuments(body.documents),
      question: typeof body.question === 'string' ? body.question : undefined,
    };

    res.status(200).json(service.analyze(request));
  } catch (err) {
    next(err);
  }
});

export { router as visaRoutes };
