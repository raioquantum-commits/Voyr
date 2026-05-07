# Travel Visa Assistant - Design

## Architecture
```
Frontend (Next.js 15) -> Backend API (Express) -> PostgreSQL
```

## Data Model

### travel_countries
- iso_code (PK) - 2-letter country code
- name - Country name
- flag_emoji - Emoji flag
- region/subregion - Geographic grouping
- is_popular_destination - Featured destination flag
- requires_eta - Whether ETA is needed
- eta_url - Official ETA URL
- official_visa_url - Government visa info URL
- currency - Local currency
- languages - Spoken languages

### travel_visa_requirements
- id (PK) - Auto-increment
- passport_country - Passport ISO code
- destination_country - Destination ISO code
- visa_status - Enum of visa types
- visa_type - Tourist/Business/Transit
- max_stay_days - Max permitted stay
- notes - Additional info
- official_source_url - Source citation
- last_verified - When data was verified
- UNIQUE(passport_country, destination_country)

### visa_documents
- id (PK) - Auto-increment
- destination_country - Country ISO code
- visa_type - Visa category
- document_type - Type of document
- is_required - Required vs optional
- description - What this document is
- notes - Additional info
- sort_order - Display ordering

### visa_fees
- id (PK) - Auto-increment
- destination_country - Country ISO code
- visa_type - Visa category
- fee_amount - Numeric fee
- fee_currency - 3-letter currency code
- processing_time_days_min/max - Processing window
- notes - Additional info
- official_url - Source URL

## Backend Service Architecture
The travel-visa module follows a service pattern: routes -> service -> db

- travel-visa.types.ts - TypeScript types and enums
- travel-visa.service.ts - Business logic and DB queries
- travel-visa.routes.ts - Express route handlers
- index.ts - Module exports

## Service Methods
1. getCountry(isoCode) - Single country lookup
2. getAllCountries() - List all countries
3. getPopularDestinations() - Featured countries
4. checkVisa({passport_country, destination_country, purpose}) - Visa check with documents and fees
5. checkMultipleVisas({passport_country, destinations}) - Multi-destination check with summary
6. getVisaDocuments(country, visaType?) - Document requirements
7. getVisaFees(country, visaType?) - Fee information

## Frontend Architecture

### /travel-visa/page.tsx (Main Page)
- Passport country selector (dropdown)
- Destination selector (searchable dropdown)
- Visa result display card
- Status badge (visa-free, visa-required, etc.)
- Max stay duration
- Quick action buttons (view details, download)
- Popular destinations grid

### /travel-visa/[destination]/page.tsx (Detail Page)
- Country header with flag and info
- Visa status section
- Document requirements checklist
- Fee information table
- Official source links

## Data Flow
1. User selects passport + destination on main page
2. Frontend calls POST /travel-visa/check
3. Backend looks up requirement, returns status + documents + fees
4. Frontend renders result card with appropriate color/icon
5. User can click through to detail page for full info

## Seed Data Coverage
| Dataset | Records |
|---------|---------|
| Countries | 40 |
| Visa Requirements | 143 (4 passport types) |
| Document Requirements | 91 (17 countries) |
| Visa Fees | 18 |

## Test Coverage
12 integration tests covering all service methods and edge cases.