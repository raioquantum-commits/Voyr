# Travel Visa Assistant - Requirements

## Overview
The Travel Visa Assistant lets users check visa requirements for any passport/destination pair. Built for travel agents and their customers to quickly determine visa status, required documents, and fees.

## Supported Passport Countries
- India (IN) - 35+ destination requirements
- United States (US) - 10 destination requirements
- United Kingdom (GB) - 10 destination requirements
- United Arab Emirates (AE) - 10 destination requirements

## Supported Destinations
40 countries across Asia, Europe, North America, Oceania, Middle East, and Africa.

## Key Features

### 1. Visa Status Check
- Determine visa status between any supported passport/destination pair
- Status types: visa_free, visa_on_arrival, e_visa, evisa_available, visa_required, eta_required
- Max stay duration per visa type
- Official source URLs and last-verified timestamps

### 2. Document Requirements
- Per-country document checklists for visa applications
- 18 document types supported (passport, photo, bank statements, etc.)
- Required vs recommended documents
- Descriptions and notes per requirement

### 3. Visa Fee Information
- Fee amounts with currency
- Processing time ranges (min/max days)
- Fee notes and official URLs

### 4. Multi-Destination Check
- Check visa requirements for multiple destinations at once
- Summary breakdown by visa type
- Action-needed flags for complex statuses

## API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| GET | /travel-visa/countries | List all 40 countries |
| GET | /travel-visa/countries/popular | Popular destinations |
| GET | /travel-visa/country/:code | Country by ISO code |
| POST | /travel-visa/check | Visa check (passport + destination) |
| POST | /travel-visa/check-multiple | Multi-destination check |
| GET | /travel-visa/documents/:country | Document requirements |
| GET | /travel-visa/fees/:country | Fee information |

## Database Tables
- travel_countries - 40 country records
- travel_visa_requirements - 143 requirement records across 4 passport types
- visa_documents - 91 document requirement records
- visa_fees - 18 fee records

## Backend Tests
- 12 tests covering all service methods
- Integration tests against live PostgreSQL database
- Covers: countries CRUD, visa checks, multi-destination, documents, fees, edge cases