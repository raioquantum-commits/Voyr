# Visa Platform Feature Roadmap

> **Current Status (May 2026):** Travel Visa Module Phase 1 & 2 complete. Immigration OS Phase 1-3 planned, not started.
> See [PROGRESS.md](./PROGRESS.md) for latest status.

## Objective

Build a more reliable, trustworthy, accurate, and useful immigration preparation platform than generic AI checklist competitors.

The product should not position itself as a lawyer replacement. It should become the most trusted system for preparing, verifying, organizing, and collaborating on immigration cases before filing.

Core positioning:

> AI-assisted immigration preparation with official-source citations, document intelligence, risk detection, case collaboration, and qualified human escalation when needed.

## Product Principles

- Every recommendation should be explainable and source-backed.
- AI should state uncertainty instead of pretending every case is simple.
- High-risk cases should trigger human review prompts.
- Users should understand what is missing, why it matters, who owns the next action, and what can happen if they ignore it.
- The platform should support applicants, sponsors, attorneys, universities, HR teams, nonprofits, and accredited representatives.
- Trust should be visible in the interface through citations, timestamps, audit logs, security controls, and clear legal boundaries.

## North Star Experience

A user uploads documents or describes their case. The platform identifies their immigration pathway, extracts key facts, checks requirements against official sources, detects missing or weak evidence, flags risk, creates an action plan, tracks deadlines, and lets the user collaborate with sponsors or qualified professionals.

The user should walk away with:

- A clear case-readiness score.
- A source-backed checklist.
- A list of missing, weak, expired, inconsistent, or risky items.
- A timeline of next actions.
- A clean exportable case packet.
- A clear recommendation on whether professional review is needed.

---

# Phase 1: Trustworthy MVP

## Phase 1 Objective

Launch a focused product that proves the core trust promise: source-backed immigration preparation for a small number of high-demand categories.

Phase 1 should avoid broad but shallow visa coverage. The goal is to deliver a highly reliable experience for a few categories and establish the product architecture needed for accuracy, trust, and later expansion.

## Phase 1 Target Categories

Start with 3 categories:

- F-1 OPT and STEM OPT.
- H-1B specialty occupation.
- Marriage-based green card adjustment of status.

These categories are strong launch targets because they have large demand, repeatable document patterns, clear official sources, and meaningful pain around missing documents, deadlines, and sponsor responsibilities.

## Phase 1 Strategic Outcomes

- Users can create a case and select an immigration pathway.
- Users can upload or paste documents and case facts.
- The platform generates a source-backed checklist.
- The platform detects obvious missing, expired, or inconsistent documents.
- The platform produces a PDF readiness report.
- The platform clearly separates legal information from legal advice.
- The platform gives users enough value before requiring attorney review.

## Phase 1 Workstreams

## 1. Case Intake and Pathway Selection

### Goal

Collect enough structured information to generate a personalized checklist without overwhelming the user.

### Features

- Guided intake wizard.
- Visa/pathway selector.
- Applicant profile.
- Current immigration status.
- Country of citizenship.
- Current location.
- Intended filing route.
- Important dates.
- Sponsor or employer details where relevant.
- Family sponsor details where relevant.
- Prior immigration history prompts.
- High-risk screening prompts.

### Intake Questions

For all cases:

- What immigration goal are you preparing for?
- Are you inside or outside the United States?
- What is your current status?
- What documents do you already have?
- Are any deadlines approaching?
- Have you received an RFE, denial, NOID, or other notice?
- Are there any prior overstays, arrests, removals, misrepresentations, or status gaps?

For F-1 OPT/STEM OPT:

- Program end date.
- DSO status.
- I-20 status.
- SEVIS details.
- Employer information.
- E-Verify status for STEM OPT.
- Prior CPT/OPT usage.

For H-1B:

- Cap subject or cap exempt.
- Employer sponsor status.
- Job title.
- Degree field.
- Salary.
- Worksite.
- Prior H-1B history.
- Current status and expiration.

For marriage green card:

- Petitioner status.
- Marriage date.
- Entry history.
- Prior marriages.
- Joint residence.
- Financial sponsor information.
- Affidavit of support readiness.

### Deliverables

- Intake data model.
- Pathway selection UI.
- Case creation flow.
- High-risk answer flags.
- Save-and-resume intake.

### Acceptance Criteria

- A user can create a case in under 5 minutes.
- Intake output is structured enough to drive a checklist.
- High-risk answers are flagged for human review messaging.
- Users can return and update intake facts later.

## 2. Official-Source Checklist Engine

### Goal

Generate reliable checklists backed by official sources instead of generic AI guesses.

### Features

- Requirement library for each launch category.
- Official source citation per requirement.
- Form list per pathway.
- Supporting evidence list per pathway.
- Applicant versus sponsor responsibility labels.
- Required, recommended, conditional, and optional item types.
- "Why this matters" explanation per item.
- "Last reviewed" timestamp.

### Checklist Item States

- Present.
- Missing.
- Incomplete.
- Expired.
- Expiring soon.
- Needs review.
- Sponsor action required.
- Attorney review recommended.
- Not applicable.

### Deliverables

- Requirement schema.
- Source citation schema.
- Checklist generation service.
- Pathway-specific checklist templates.
- Admin-editable requirement configuration.

### Acceptance Criteria

- Every major checklist item has at least one official source citation.
- Checklist items are personalized from intake facts.
- Conditional items appear only when relevant facts trigger them.
- Users can see why an item is required.

## 3. Document Upload and Basic Document Intelligence

### Goal

Let users upload documents and get practical feedback about what is present, missing, expired, or inconsistent.

### Features

- Secure document upload.
- Document type classification.
- Text extraction from PDFs and images.
- Manual document labeling fallback.
- Extracted field preview.
- Passport expiration detection.
- Visa/status document expiration detection.
- Name matching.
- Date consistency checks.
- Missing signature warning where detectable.
- Translation-needed warning.

### Initial Document Types

For F-1 OPT/STEM OPT:

- Passport.
- Visa stamp.
- I-94.
- I-20.
- EAD card.
- Offer letter.
- Employer verification letter.
- Degree certificate.
- Transcript.

For H-1B:

- Passport.
- Visa stamp.
- I-94.
- I-797.
- Offer letter.
- Degree certificate.
- Transcript.
- Resume.
- Prior approval notices.
- Pay stubs.
- Employer support letter.

For marriage green card:

- Passport.
- Birth certificate.
- Marriage certificate.
- Divorce decrees.
- I-94.
- Proof of lawful entry.
- Financial documents.
- Tax returns.
- Joint evidence.
- Photos.
- Lease or mortgage documents.

### Deliverables

- Document upload UI.
- Document vault.
- Extraction pipeline.
- Document classification model or rules.
- Extracted field viewer.
- Checklist matching logic.

### Acceptance Criteria

- Uploaded documents can be attached to checklist items.
- Users can correct document type and extracted fields.
- Expired and soon-expiring documents are flagged.
- The system does not hide uncertainty when classification is weak.

## 4. Case Readiness Report

### Goal

Give users a clear report they can act on or share with a sponsor, attorney, school, or family member.

### Report Sections

- Case summary.
- Pathway selected.
- Readiness score.
- Present documents.
- Missing documents.
- Incomplete or weak documents.
- Expiring documents.
- Key deadlines.
- Sponsor or employer actions.
- Risk flags.
- Recommended next steps.
- Official source citations.
- Legal information disclaimer.

### Scores

- Completeness score.
- Deadline risk score.
- Document consistency score.
- Human review need score.

### Deliverables

- Report UI.
- PDF export.
- Shareable summary view.
- Source appendix.

### Acceptance Criteria

- Users can export a polished PDF.
- Every major recommendation in the report includes a citation or explanation.
- Risk flags are clear and not alarmist.
- The report can be shared without exposing unrelated documents.

## 5. AI Immigration Coach MVP

### Goal

Provide useful conversational guidance while preventing unsupported or overconfident answers.

### Features

- Chat tied to the user's case.
- Source-backed answers.
- Refusal or escalation when legal advice is required.
- Suggested next questions.
- Explanation of checklist items.
- Document-specific Q&A.
- Deadline explanation.
- "Ask why this is required" interaction.

### Guardrails

- Do not guarantee approval.
- Do not claim to replace attorneys.
- Do not fabricate citations.
- Do not answer outside supported categories without clearly labeling uncertainty.
- Recommend qualified professional review for high-risk facts.

### Deliverables

- Case-aware chat UI.
- Retrieval over approved source library.
- Answer citation display.
- Escalation response templates.
- Feedback controls.

### Acceptance Criteria

- Answers cite approved sources where possible.
- High-risk questions trigger professional review messaging.
- Users can navigate from a chat answer to the relevant checklist item.
- The system can say it does not know.

## 6. Trust, Safety, and Legal Boundary MVP

### Goal

Make trust a visible product feature from the first launch.

### Features

- Clear legal information disclaimer.
- "When to talk to a lawyer" guide.
- Source citations.
- Last-reviewed timestamps.
- Data deletion controls.
- Secure document storage.
- Privacy policy.
- Terms of use.
- Security basics page.
- User consent for document processing.

### Human Review Trigger Examples

- Prior denial.
- RFE or NOID.
- Status overstay.
- Unauthorized employment.
- Arrest or criminal history.
- Removal proceedings.
- Misrepresentation concern.
- Complicated immigration history.
- Humanitarian protection claim.
- Weak evidence for high-discretion category.

### Deliverables

- Disclaimer framework.
- Trust page.
- Privacy and data controls.
- Human review trigger rules.
- Risk language guidelines.

### Acceptance Criteria

- Users understand the product is preparation support, not legal representation.
- High-risk users are not pushed through a simplistic AI-only flow.
- Users can delete uploaded documents.
- Sensitive actions are logged.

## 7. Phase 1 Analytics

### Goal

Learn which checklist items, documents, and flows create the most confusion.

### Metrics

- Case creation rate.
- Intake completion rate.
- Document upload rate.
- Checklist completion rate.
- PDF export rate.
- Chat question categories.
- Human review trigger rate.
- User correction rate for extracted fields.
- Time to first useful report.

### Deliverables

- Analytics event model.
- Product quality dashboard.
- Feedback widget.
- User correction tracking.

### Acceptance Criteria

- Product team can identify confusing checklist items.
- Corrections can be reviewed before changing rules.
- Analytics do not expose sensitive document content unnecessarily.

## Phase 1 Definition of Done

Phase 1 is complete when users can create cases for F-1 OPT/STEM OPT, H-1B, and marriage green card adjustment; upload documents; receive a source-backed checklist; see missing and risky items; chat with a guarded AI coach; and export a case-readiness report.

---

# Phase 2: Differentiated Product

## Phase 2 Objective

Move from a reliable MVP to a clearly superior product with stronger risk analysis, collaboration, deadlines, attorney review workflows, and expanded visa coverage.

Phase 2 should make the platform meaningfully better than simple AI immigration checklist competitors.

## Phase 2 Strategic Outcomes

- Add deeper risk scoring and evidence quality analysis.
- Add deadline tracking and alerts.
- Add sponsor, attorney, school, or family collaboration.
- Add first human review workflow.
- Expand from 3 to 8-10 immigration pathways.
- Improve document intelligence and packet assembly.
- Build a more polished, trustworthy user experience.

## Phase 2 Workstreams

## 1. Expanded Immigration Pathways

### Goal

Expand coverage while keeping quality and source support high.

### Add Priority Categories

- O-1A extraordinary ability.
- O-1B arts, film, or television.
- EB-1A extraordinary ability.
- EB-2 NIW.
- K-1 fiance visa.
- L-1A executive or manager.
- L-1B specialized knowledge.
- I-751 removal of conditions.
- N-400 naturalization.

### Deliverables

- Requirement libraries for each new pathway.
- Evidence rubrics for discretionary categories.
- Pathway comparison screen.
- Source citation maps.
- Human review triggers per category.

### Acceptance Criteria

- Each pathway includes official sources, forms, evidence, risks, and deadlines.
- High-discretion categories include evidence strength grading.
- The platform can compare multiple possible pathways for a user.

## 2. Risk and Evidence Strength Engine

### Goal

Go beyond "present or missing" and identify whether evidence is actually persuasive, consistent, timely, and aligned with the legal standard.

### Core Scores

- Completeness score.
- Consistency score.
- Evidence strength score.
- Deadline risk score.
- Fee rejection risk score.
- Form readiness score.
- Sponsor readiness score.
- Human review need score.

### Risk Categories

- Missing required form.
- Missing required evidence.
- Weak evidence for legal standard.
- Inconsistent names or dates.
- Expired or soon-expiring document.
- Missing signature.
- Missing translation or certification.
- Incorrect filing fee risk.
- Employer or sponsor action required.
- Deadline or status maintenance risk.
- High-risk fact pattern requiring professional review.

### Evidence Rubric Examples

For O-1 and EB-1A:

- Awards.
- Press.
- Judging.
- Original contributions.
- Scholarly articles.
- Critical employment.
- High salary.
- Commercial success.
- Expert letters.

For EB-2 NIW:

- Substantial merit.
- National importance.
- Well-positioned applicant.
- Benefit of waiving labor certification.
- Independent corroborating evidence.

For marriage green card:

- Joint financial evidence.
- Shared residence evidence.
- Relationship timeline.
- Photos and travel.
- Affidavits.
- Prior marriage documentation.
- Sponsor financial sufficiency.

### Deliverables

- Risk rule library.
- Evidence scoring rules.
- Explanation templates.
- User-facing risk cards.
- Attorney-facing risk summary.

### Acceptance Criteria

- Every risk flag includes severity, explanation, source or rationale, and next action.
- Scores update when facts or documents change.
- The system distinguishes missing evidence from weak evidence.
- High-risk scores trigger professional review prompts.

## 3. Deadline Tracker and Notification System

### Goal

Help users avoid timing mistakes and missed filing windows.

### Features

- Case timeline.
- Filing window calculation.
- Renewal reminders.
- Expiring document alerts.
- Sponsor task deadlines.
- OPT/STEM OPT deadline tracking.
- H-1B cap season reminders.
- RFE response deadline tracking.
- Interview preparation timeline.
- Email and in-app notifications.

### Deliverables

- Deadline model.
- Notification scheduler.
- User notification preferences.
- Timeline UI.
- Deadline explanation component.

### Acceptance Criteria

- Users can see upcoming deadlines at a glance.
- Notifications are tied to case facts and user preferences.
- RFE and other fixed response deadlines are highlighted strongly.
- The system explains how each deadline was calculated.

## 4. Collaboration Workspace

### Goal

Support real immigration workflows involving more than one person.

### Roles

- Applicant.
- Employer sponsor.
- HR manager.
- Attorney.
- Accredited representative.
- School advisor or DSO.
- Family sponsor.
- Translator.
- Reviewer.

### Features

- Invite collaborators.
- Role-based access.
- Task assignment.
- Document requests.
- Comment threads.
- Case activity log.
- Shared checklist.
- Sponsor-only tasks.
- Applicant-only tasks.
- Secure sharing links.

### Deliverables

- Role and permission model.
- Invitation flow.
- Shared workspace UI.
- Task model.
- Comment model.
- Activity log.

### Acceptance Criteria

- Collaborators see only appropriate case information.
- Users can request specific documents from specific people.
- Every action is attributable and timestamped.
- Sensitive documents are not exposed by default.

## 5. Human Review MVP

### Goal

Add legitimate professional escalation for cases where AI preparation is not enough.

### Review Types

- Checklist review.
- Full packet readiness review.
- Evidence strategy review.
- RFE risk review.
- Employer petition readiness review.
- Family sponsorship review.

### Reviewer Types

- Licensed immigration attorneys.
- Law firms.
- DOJ-recognized organizations.
- Accredited representatives through recognized organizations.

### Features

- Request review.
- Case summary for reviewer.
- Reviewer comments.
- Structured recommendations.
- Review status.
- Payment or manual billing support.
- Scope-of-review agreement.

### Deliverables

- Reviewer role.
- Review request workflow.
- Structured review report.
- Reviewer notes.
- Review audit trail.

### Acceptance Criteria

- Users can escalate a case to a qualified reviewer.
- Reviewers receive organized documents, facts, checklist, and risks.
- The platform clearly separates AI guidance from professional legal advice.
- Review actions are logged.

## 6. Packet Builder

### Goal

Help users assemble a clean, organized case packet from documents, forms, notes, and checklists.

### Features

- Packet table of contents.
- Document ordering.
- Cover letter draft helper.
- Exhibit labels.
- Missing exhibit warnings.
- Duplicate document detection.
- PDF merge.
- Downloadable packet.
- Attorney handoff package.

### Deliverables

- Packet builder UI.
- Exhibit model.
- PDF assembly service.
- Cover letter draft templates.
- Export history.

### Acceptance Criteria

- Users can create an organized packet from uploaded documents.
- Missing required packet items are flagged.
- Exports include checklist and source appendix when selected.
- Users can regenerate packet after updates.

## 7. Improved Document Intelligence

### Goal

Increase accuracy and usefulness of document parsing.

### Features

- Better OCR.
- Form field extraction.
- Passport data extraction.
- I-94 field extraction.
- I-797 field extraction.
- I-20 field extraction.
- Tax document classification.
- Translation detection.
- Signature/stamp detection where possible.
- Field-level confidence scores.

### Deliverables

- Document parser improvements.
- Extraction confidence UI.
- Field correction workflow.
- Document comparison rules.

### Acceptance Criteria

- Users can review and correct extracted fields.
- Corrections update checklist and risk logic.
- Low-confidence extractions are clearly labeled.
- The system does not rely silently on uncertain extraction.

## 8. User Experience and Trust Upgrade

### Goal

Make the product feel more credible, calm, and professional than competitors.

### UX Improvements

- Case dashboard.
- Clear readiness score.
- Priority next actions.
- Risk severity labels.
- Source citation drawer.
- Trust indicators.
- Plain-language explanations.
- Empty states.
- Mobile-friendly flows.
- Accessible UI.

### Trust Improvements

- Public methodology page.
- Source library.
- Data handling page.
- Security page.
- AI limitation page.
- User-controlled deletion.

### Deliverables

- Redesigned case dashboard.
- Trust center MVP.
- Source viewer.
- Improved report design.

### Acceptance Criteria

- Users can understand case status within 30 seconds.
- Citations are visible without overwhelming the flow.
- The interface does not create false certainty.
- Reports and dashboards look credible enough to share with professionals.

## Phase 2 Definition of Done

Phase 2 is complete when the platform supports 8-10 pathways, provides risk and evidence strength scoring, tracks deadlines, supports collaboration, offers a human review MVP, generates organized case packets, and delivers a visibly more trustworthy experience than basic AI checklist tools.

---

# Phase 3: Immigration Operating System

## Phase 3 Objective

Turn the product from a strong case-preparation assistant into a defensible immigration operating system for individuals, employers, universities, law firms, nonprofits, and platform partners.

The focus is breadth, institutional trust, official-source monitoring, B2B workflows, APIs, multilingual support, and scalable review operations.

## Phase 3 Strategic Outcomes

- Support 20+ high-demand immigration pathways.
- Build an official-source monitoring layer.
- Add B2B dashboards.
- Launch a qualified review network.
- Offer secure APIs.
- Add enterprise security and compliance readiness.
- Support multilingual and country-specific workflows.

## Phase 3 Workstreams

## 1. Visa Category Expansion

### Goal

Expand into a broad but controlled visa and immigration pathway library.

### Priority Categories

Employment-based nonimmigrant:

- H-1B specialty occupation.
- H-1B cap-exempt.
- H-1B transfer.
- H-1B extension.
- L-1A executive or manager.
- L-1B specialized knowledge.
- O-1A extraordinary ability.
- O-1B arts, film, or television.
- TN professional.
- E-2 treaty investor.
- E-1 treaty trader.
- R-1 religious worker.

Student and exchange:

- F-1 initial visa.
- F-1 OPT.
- F-1 STEM OPT.
- F-1 reinstatement.
- J-1 exchange visitor.
- J-1 waiver.
- M-1 vocational student.

Family-based:

- Marriage-based green card.
- K-1 fiance visa.
- K-3 spouse visa.
- Parent of U.S. citizen.
- Child of U.S. citizen.
- Sibling of U.S. citizen.
- Adjustment of status.
- Consular processing.

Employment-based immigrant:

- EB-1A extraordinary ability.
- EB-1B outstanding professor or researcher.
- EB-1C multinational manager or executive.
- EB-2 advanced degree.
- EB-2 NIW.
- EB-3 professional or skilled worker.
- PERM labor certification preparation.

Humanitarian and protection:

- Asylum preparation support.
- TPS screening and renewal.
- U visa document organizer.
- T visa document organizer.
- VAWA self-petition organizer.

Naturalization and status maintenance:

- N-400 naturalization.
- I-751 removal of conditions.
- I-90 green card renewal.
- I-131 travel document.
- I-765 employment authorization.
- I-539 change or extension of status.

### Deliverables

- Visa category metadata model.
- Requirement checklist per pathway.
- Evidence strength rubric per pathway.
- Source citation map per requirement.
- Required forms and edition-date tracking.
- Fee rules and payment warnings.
- Applicant/sponsor responsibility separation.
- Human review trigger rules.

### Acceptance Criteria

- Each category has official citations for major requirements.
- Each category includes forms, supporting evidence, common blockers, and timing risks.
- Each category has a clear legal information boundary.
- Each category has a case-readiness score template.

## 2. Official Source Monitoring

### Goal

Track changes across official immigration sources and update product guidance safely.

### Sources to Monitor

- USCIS forms pages.
- USCIS form instructions.
- USCIS filing fee pages.
- USCIS Policy Manual.
- USCIS alerts and news releases.
- Department of State visa pages.
- Department of Labor foreign labor certification pages.
- SEVP and Study in the States guidance.
- Federal Register immigration notices.
- U.S. embassy and consulate pages.

### Capabilities

- Scheduled source checks.
- Page snapshot storage.
- Change diffing.
- Semantic change classification.
- Requirement impact mapping.
- Internal review queue.
- Public last-verified timestamp.
- Admin approval flow for sensitive rule updates.

### Change Severity Levels

- Critical: fee, form edition, eligibility, deadline, filing address, legal standard, or rejection risk changed.
- High: required evidence, processing instruction, interview requirement, or sponsor obligation changed.
- Medium: wording, procedural clarification, example, or timing guidance changed.
- Low: layout, navigation, formatting, or non-substantive copy changed.

### Deliverables

- Source registry.
- Monitoring scheduler.
- Diff engine.
- Admin review dashboard.
- Requirement-to-source mapping.
- User-facing source history log.
- Alerting system for impacted users.

### Acceptance Criteria

- Critical changes create internal alerts within 24 hours.
- Each checklist item traces to its latest reviewed source.
- Users with affected active cases receive clear change notifications.
- Sensitive changes require human approval before production guidance changes.

## 3. B2B Dashboards

### Goal

Build repeatable workflows for organizations that manage many immigration cases.

### Customer Segments

- Startup and enterprise HR teams.
- Immigration law firms.
- Universities and international student offices.
- Recruiting agencies.
- Nonprofit immigration service organizations.
- Global mobility teams.

### Employer Dashboard

- Employee case pipeline.
- H-1B cap readiness tracker.
- Role and salary data collection.
- Sponsor obligation checklist.
- LCA readiness tracker.
- Document request automation.
- Attorney handoff package.
- Renewal and extension alerts.

### University Dashboard

- F-1 OPT and STEM OPT tracker.
- I-20 document checklist.
- DSO request workflow.
- Student deadline alerts.
- SEVIS-related document organizer.
- Bulk student status view.

### Law Firm Dashboard

- Client intake.
- AI-prepared document summary.
- Risk triage queue.
- Missing evidence tracker.
- Draft client instruction letters.
- Review notes and approval status.
- Exportable case packet.

### Nonprofit Dashboard

- Low-cost intake workflows.
- Eligibility screening.
- Document organizer.
- Accredited representative routing.
- Language support.
- Case priority flags.

### Deliverables

- Multi-tenant organization model.
- Role-based access control.
- Organization dashboard views.
- Bulk invitation and intake.
- Case assignment.
- Shared document vault.
- Review and approval workflow.
- Organization analytics.

### Acceptance Criteria

- Organizations can manage multiple users and cases securely.
- Each role sees only appropriate case information.
- Admins can assign cases to reviewers.
- Case status, deadlines, risks, and missing items are visible at portfolio level.

## 4. Partner Attorney and Accredited Review Network

### Goal

Create a legitimate human escalation layer for cases that need professional judgment.

### Review Types

- Quick checklist review.
- Full packet readiness review.
- RFE risk review.
- Evidence strategy review.
- Employer petition readiness review.
- Family sponsorship review.
- Humanitarian case triage.

### Partner Types

- Licensed immigration attorneys.
- Law firms.
- DOJ-recognized organizations.
- Accredited representatives working through recognized organizations.

### Workflow

- User requests review.
- System summarizes case facts, documents, risks, and missing items.
- Reviewer accepts or declines.
- Reviewer adds comments, flags, and recommendations.
- User receives structured review report.
- Reviewer can request additional documents.
- Case returns to AI-assisted preparation flow.

### Trust Controls

- License or accreditation verification.
- Jurisdiction and practice-area tagging.
- Conflict check questionnaire.
- Clear fee disclosure.
- Review scope agreement.
- Audit trail of reviewer actions.
- No hidden legal advice from unqualified reviewers.

### Deliverables

- Partner onboarding.
- Reviewer verification workflow.
- Review marketplace.
- Structured review templates.
- Secure case-sharing controls.
- Payment and payout flow.
- Review status tracking.

### Acceptance Criteria

- Users can escalate high-risk cases to qualified humans.
- Reviewers receive organized, source-backed case summaries.
- The platform clearly distinguishes AI information from professional legal advice.
- All review actions are logged.

## 5. API Platform

### Goal

Expose core intelligence as secure APIs for partners, enterprises, and law firms.

### API Products

- Document classification API.
- Immigration document extraction API.
- Checklist generation API.
- Case-readiness scoring API.
- Risk flagging API.
- Deadline calculation API.
- Source citation API.
- PDF report generation API.

### API Features

- Tenant-scoped API keys.
- OAuth for enterprise integrations.
- Webhooks for case updates.
- Usage metering.
- Rate limits.
- Versioned endpoints.
- Sandbox environment.
- Audit logs.
- Data retention controls.

### Example Use Cases

- Law firm intake portal embeds case-readiness scoring.
- HR platform checks whether an employee file is missing documents.
- University portal alerts F-1 students about OPT timeline risks.
- Nonprofit intake system routes high-risk cases to qualified reviewers.

### Deliverables

- Public API documentation.
- Developer dashboard.
- API key management.
- Webhook management.
- Usage analytics.
- JavaScript and Python SDKs.
- Partner sandbox.

### Acceptance Criteria

- Partners can classify documents, generate checklists, and retrieve scores through stable APIs.
- API responses include source citations where applicable.
- Sensitive endpoints enforce tenant isolation and audit logging.
- API usage can be billed and monitored.

## 6. Enterprise Trust, Security, and Compliance

### Goal

Turn trust into an operational discipline and a sales advantage.

### Trust Features

- Source citations on guidance.
- Last-reviewed timestamps.
- Public methodology page.
- Official-source update log.
- AI confidence indicators.
- Human-review flags.
- Legal information boundary.
- Clear explanation of what the product does and does not do.

### Security Features

- Encryption at rest.
- Encryption in transit.
- Role-based access control.
- Multi-factor authentication.
- Secure document deletion.
- Data retention settings.
- Audit logs.
- Enterprise SSO.
- Least-privilege internal access.
- Incident response playbook.

### Compliance Preparation

- Privacy policy and terms review.
- Data processing agreements for B2B.
- SOC 2 readiness plan.
- Vendor risk review.
- AI output review policy.
- Security questionnaire package.

### Deliverables

- Trust center.
- Security controls checklist.
- Audit log viewer.
- Data retention controls.
- Enterprise admin controls.
- Compliance documentation packet.

### Acceptance Criteria

- Users can see why a recommendation was made and when it was last checked.
- Organizations can satisfy basic vendor security review.
- Users can delete documents and understand retention behavior.
- Admin access is logged and reviewable.

## 7. Multilingual and Country-Specific Experience

### Goal

Support users across languages and consular contexts without reducing accuracy.

### Language Features

- Multilingual intake.
- Multilingual document explanation.
- Translation-needed detection.
- Certified translation reminder.
- Plain-language summaries.
- Side-by-side original and translated extracted fields.

### Country-Specific Features

- Embassy or consulate instruction notes.
- Country-specific civil document requirements.
- Police certificate guidance where relevant.
- Medical exam instruction links where relevant.
- Visa interview preparation checklists.
- Local document naming variations.

### Deliverables

- Language support framework.
- Country instruction registry.
- Translation quality warning system.
- Localized document taxonomy.
- Embassy-specific checklist extensions.

### Acceptance Criteria

- Multilingual support does not override official English source citations.
- Country-specific guidance is clearly labeled and source-backed.
- Users can identify when certified translation may be needed.
- Extracted document data can be reviewed in both original and normalized forms.

## 8. Analytics and Learning Loop

### Goal

Improve product accuracy and user outcomes with structured feedback, not unreviewed AI guesses.

### Metrics

- Checklist completion rate.
- Missing document resolution time.
- Case-readiness score improvement.
- Human review conversion rate.
- Reviewer correction rate.
- User-reported filing outcome.
- RFE occurrence where users report outcomes.
- Source update response time.
- High-risk case escalation rate.

### Feedback Sources

- User corrections.
- Reviewer comments.
- Document parsing corrections.
- Outcome surveys.
- Support tickets.
- Source change reviews.

### Deliverables

- Analytics event model.
- Outcome reporting workflow.
- Reviewer correction tracking.
- Risk-rule improvement queue.
- Product quality dashboard.

### Acceptance Criteria

- Product team can identify weak rules and high-correction areas.
- Human reviewer feedback can improve rule logic after review.
- Outcome data is opt-in and privacy-protected.
- No unreviewed user outcome data automatically changes legal guidance.

## Phase 3 Definition of Done

Phase 3 is complete when the platform supports 20+ immigration pathways, has operational source monitoring and review, supports multi-user B2B workflows, offers qualified human escalation, exposes selected platform intelligence through secure APIs, and presents a visible trust layer that makes every major recommendation explainable, cited, and reviewable.

---

# Suggested Timeline

## Months 1-2: Phase 1 MVP

- Build intake and case model.
- Launch 3 pathway checklists.
- Add source-backed requirement library.
- Add document upload and basic extraction.
- Add readiness report and PDF export.
- Add guarded AI coach.
- Add trust, privacy, and legal boundary pages.

## Months 3-5: Phase 2 Differentiation

- Expand to 8-10 pathways.
- Add evidence strength scoring.
- Add risk engine.
- Add deadline tracker.
- Add collaboration workspace.
- Add human review MVP.
- Add packet builder.
- Improve document parsing and UX.

## Months 6-12: Phase 3 Scale

- Expand to 20+ pathways.
- Build official-source monitoring.
- Launch B2B dashboards.
- Launch attorney/accredited review network.
- Launch private API beta.
- Add enterprise security controls.
- Add multilingual and country-specific modules.

# Competitive Moat

The defensible advantage is not simply AI chat or document upload. The moat is the combination of:

- Official-source-backed guidance.
- Constant source monitoring.
- Case-specific risk scoring.
- Evidence quality analysis.
- Human escalation.
- Collaboration workflows.
- Secure case packet assembly.
- B2B and API distribution.
- Visible trust and compliance posture.

Competitors can copy a checklist. It is much harder to copy a trusted, source-backed, reviewer-enabled immigration operating system.
