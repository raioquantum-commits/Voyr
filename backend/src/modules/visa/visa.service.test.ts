import { describe, expect, it } from 'vitest';
import { createVisaPhaseOneService } from './visa.service.js';

describe('visa phase one service', () => {
  it('generates source-backed H-1B readiness output with sponsor blockers', () => {
    const service = createVisaPhaseOneService();

    const result = service.analyze({
      pathway: 'h1b_specialty',
      citizenship: 'India',
      current_status: 'F-1 OPT',
      documents: [
        { type: 'passport', name: 'Passport.pdf', expires_at: '2030-01-01' },
        { type: 'degree certificate', name: 'Degree.pdf' },
        { type: 'offer letter', name: 'Offer.pdf', text: 'Software Engineer salary worksite' },
      ],
    });

    expect(result.pathway_label).toBe('H-1B Specialty Occupation');
    expect(result.checklist.some((item) => item.status === 'sponsor_action')).toBe(true);
    expect(result.checklist.every((item) => item.sources.length > 0)).toBe(true);
    expect(result.scores.completeness).toBeGreaterThan(0);
  });

  it('recommends human review for high-risk facts', () => {
    const service = createVisaPhaseOneService();

    const result = service.analyze({
      pathway: 'marriage_aos',
      facts: { prior_denial: true },
      documents: [{ type: 'marriage certificate', name: 'Marriage certificate.pdf' }],
    });

    expect(result.risk_flags.some((risk) => risk.human_review_recommended)).toBe(true);
    expect(result.next_actions[0]).toContain('professional review');
    expect(result.coach_response).toContain('qualified immigration professional');
  });
});
