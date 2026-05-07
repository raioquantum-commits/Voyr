-- Countries
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('TH', 'Thailand', '🇹🇭', 'Asia', 'Southeast Asia', TRUE, FALSE, NULL, 'https://www.thaievisa.go.th/', 'THB', '["Thai"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('VN', 'Vietnam', '🇻🇳', 'Asia', 'Southeast Asia', TRUE, FALSE, NULL, 'https://evisa.xuatnhapcanh.gov.vn/', 'VND', '["Vietnamese"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('MY', 'Malaysia', '🇲🇾', 'Asia', 'Southeast Asia', TRUE, FALSE, NULL, NULL, 'MYR', '["Malay","English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('SG', 'Singapore', '🇸🇬', 'Asia', 'Southeast Asia', TRUE, TRUE, 'https://www.ica.gov.sg/', NULL, 'SGD', '["English","Chinese"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('ID', 'Indonesia', '🇮🇩', 'Asia', 'Southeast Asia', TRUE, FALSE, NULL, 'https://molina.imigrasi.go.id/', 'IDR', '["Indonesian"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('AE', 'United Arab Emirates', '🇦🇪', 'Asia', 'Western Asia', TRUE, FALSE, NULL, NULL, 'AED', '["Arabic","English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('JP', 'Japan', '🇯🇵', 'Asia', 'Eastern Asia', TRUE, FALSE, NULL, 'https://www.mofa.go.jp/', 'JPY', '["Japanese"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('KR', 'South Korea', '🇰🇷', 'Asia', 'Eastern Asia', TRUE, TRUE, 'https://www.k-eta.go.kr/', NULL, 'KRW', '["Korean"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('IN', 'India', '🇮🇳', 'Asia', 'Southern Asia', TRUE, FALSE, NULL, 'https://indianvisaonline.gov.in/', 'INR', '["Hindi","English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('TR', 'Turkey', '🇹🇷', 'Asia', 'Western Asia', TRUE, FALSE, NULL, 'https://www.evisa.gov.tr/', 'TRY', '["Turkish"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('AU', 'Australia', '🇦🇺', 'Oceania', 'Australia', TRUE, TRUE, 'https://immi.homeaffairs.gov.au/', NULL, 'AUD', '["English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('NZ', 'New Zealand', '🇳🇿', 'Oceania', 'New Zealand', TRUE, TRUE, 'https://www.immigration.govt.nz/', NULL, 'NZD', '["English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('FR', 'France', '🇫🇷', 'Europe', 'Western Europe', TRUE, FALSE, NULL, NULL, 'EUR', '["French"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('DE', 'Germany', '🇩🇪', 'Europe', 'Western Europe', TRUE, FALSE, NULL, NULL, 'EUR', '["German"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('IT', 'Italy', '🇮🇹', 'Europe', 'Southern Europe', TRUE, FALSE, NULL, NULL, 'EUR', '["Italian"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('ES', 'Spain', '🇪🇸', 'Europe', 'Southern Europe', TRUE, FALSE, NULL, NULL, 'EUR', '["Spanish"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('GB', 'United Kingdom', '🇬🇧', 'Europe', 'Northern Europe', TRUE, FALSE, NULL, 'https://www.gov.uk/check-uk-visa', 'GBP', '["English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('CH', 'Switzerland', '🇨🇭', 'Europe', 'Western Europe', TRUE, FALSE, NULL, NULL, 'CHF', '["German","French"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('NL', 'Netherlands', '🇳🇱', 'Europe', 'Western Europe', TRUE, FALSE, NULL, NULL, 'EUR', '["Dutch"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('GR', 'Greece', '🇬🇷', 'Europe', 'Southern Europe', TRUE, FALSE, NULL, NULL, 'EUR', '["Greek"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('US', 'United States', '🇺🇸', 'Americas', 'Northern America', TRUE, TRUE, 'https://esta.cbp.dhs.gov/', NULL, 'USD', '["English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('CA', 'Canada', '🇨🇦', 'Americas', 'Northern America', TRUE, TRUE, 'https://www.canada.ca/', NULL, 'CAD', '["English","French"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('MX', 'Mexico', '🇲🇽', 'Americas', 'Central America', TRUE, FALSE, NULL, NULL, 'MXN', '["Spanish"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('BR', 'Brazil', '🇧🇷', 'Americas', 'South America', TRUE, FALSE, NULL, NULL, 'BRL', '["Portuguese"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('EG', 'Egypt', '🇪🇬', 'Africa', 'Northern Africa', TRUE, FALSE, NULL, 'https://www.visa2egypt.gov.eg/', 'EGP', '["Arabic"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('ZA', 'South Africa', '🇿🇦', 'Africa', 'Southern Africa', TRUE, FALSE, NULL, NULL, 'ZAR', '["English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('MA', 'Morocco', '🇲🇦', 'Africa', 'Northern Africa', TRUE, FALSE, NULL, NULL, 'MAD', '["Arabic","French"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('KE', 'Kenya', '🇰🇪', 'Africa', 'Eastern Africa', TRUE, FALSE, NULL, 'https://evisa.go.ke/', 'KES', '["English","Swahili"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('MU', 'Mauritius', '🇲🇺', 'Africa', 'Eastern Africa', TRUE, FALSE, NULL, NULL, 'MUR', '["English","French"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('SA', 'Saudi Arabia', '🇸🇦', 'Asia', 'Western Asia', TRUE, FALSE, NULL, 'https://visa.visitsaudi.com/', 'SAR', '["Arabic"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('QA', 'Qatar', '🇶🇦', 'Asia', 'Western Asia', TRUE, FALSE, NULL, NULL, 'QAR', '["Arabic"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('CN', 'China', '🇨🇳', 'Asia', 'Eastern Asia', TRUE, FALSE, NULL, NULL, 'CNY', '["Chinese"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('HK', 'Hong Kong', '🇭🇰', 'Asia', 'Eastern Asia', TRUE, FALSE, NULL, NULL, 'HKD', '["Chinese","English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('PH', 'Philippines', '🇵🇭', 'Asia', 'Southeast Asia', TRUE, FALSE, NULL, NULL, 'PHP', '["Filipino","English"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('KH', 'Cambodia', '🇰🇭', 'Asia', 'Southeast Asia', TRUE, FALSE, NULL, NULL, 'KHR', '["Khmer"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('NP', 'Nepal', '🇳🇵', 'Asia', 'Southern Asia', TRUE, FALSE, NULL, NULL, 'NPR', '["Nepali"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('LK', 'Sri Lanka', '🇱🇰', 'Asia', 'Southern Asia', TRUE, TRUE, 'https://eta.gov.lk/', NULL, 'LKR', '["Sinhala","Tamil"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('MV', 'Maldives', '🇲🇻', 'Asia', 'Southern Asia', TRUE, FALSE, NULL, NULL, 'MVR', '["Dhivehi"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('RU', 'Russia', '🇷🇺', 'Europe', 'Eastern Europe', TRUE, FALSE, NULL, NULL, 'RUB', '["Russian"]')
 ON CONFLICT (iso_code) DO NOTHING;
INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES ('GE', 'Georgia', '🇬🇪', 'Asia', 'Western Asia', TRUE, FALSE, NULL, NULL, 'GEL', '["Georgian"]')
 ON CONFLICT (iso_code) DO NOTHING;

-- Indian Passport Visa Requirements
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'TH', 'visa_free', NULL, 60, 'Visa exemption for tourism.', 'https://www.thaievisa.go.th/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'MY', 'visa_free', NULL, 30, 'Visa-free entry for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'MV', 'visa_free', NULL, 90, 'Free visa on arrival.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'MU', 'visa_free', NULL, 60, 'Visa on arrival for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'NP', 'visa_free', NULL, 150, 'No visa required for Indian citizens.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'GE', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'ID', 'visa_on_arrival', 'VoA', 30, 'Fee USD 35. Extendable once.', 'https://molina.imigrasi.go.id/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'KH', 'visa_on_arrival', 'VoA', 30, 'Fee USD 30.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'LK', 'eta_required', 'ETA', 30, 'ETA required. Free for SAARC.', 'https://eta.gov.lk/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'TR', 'evisa_available', 'e-Visa', 30, 'Apply online. Fee ~USD 50.', 'https://www.evisa.gov.tr/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'VN', 'evisa_available', 'e-Visa', 90, 'E-visa valid for 90 days.', 'https://evisa.xuatnhapcanh.gov.vn/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'EG', 'evisa_available', 'e-Visa', 30, 'Apply online.', 'https://www.visa2egypt.gov.eg/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'KE', 'evisa_available', 'e-Visa', 90, 'Apply at evisa.go.ke.', 'https://evisa.go.ke/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'SA', 'evisa_available', 'e-Visa', 90, 'Tourist e-visa available.', 'https://visa.visitsaudi.com/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'US', 'visa_required', 'B1/B2', 180, 'Interview required at embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'GB', 'visa_required', 'Standard Visitor', 180, 'Apply online. Biometrics required.', 'https://www.gov.uk/check-uk-visa', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'CA', 'visa_required', 'Visitor', 180, 'Apply online.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'FR', 'visa_required', 'Schengen', 90, 'Schengen visa via VFS.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'DE', 'visa_required', 'Schengen', 90, 'Schengen visa via VFS.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'IT', 'visa_required', 'Schengen', 90, 'Schengen visa via VFS.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'ES', 'visa_required', 'Schengen', 90, 'Schengen visa via VFS.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'CH', 'visa_required', 'Schengen', 90, 'Schengen visa via VFS.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'NL', 'visa_required', 'Schengen', 90, 'Schengen visa via VFS.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'GR', 'visa_required', 'Schengen', 90, 'Schengen visa via VFS.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'JP', 'visa_required', 'Tourist', 90, 'Apply at Japanese embassy.', 'https://www.mofa.go.jp/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'KR', 'visa_required', 'Tourist', 90, 'Apply at Korean embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'CN', 'visa_required', 'Tourist', 30, 'Apply at Chinese embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'RU', 'visa_required', 'Tourist', 30, 'Apply at Russian embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'ZA', 'visa_required', 'Visitor', 90, 'Apply at South African embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'BR', 'visa_required', 'Tourist', 90, 'Apply at Brazilian embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'AU', 'visa_required', 'Visitor 600', 90, 'Electronic visa available.', 'https://immi.homeaffairs.gov.au/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'NZ', 'visa_required', 'Visitor', 90, 'Apply online.', 'https://www.immigration.govt.nz/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'AE', 'visa_required', 'Tourist', 30, 'Apply online or through airline.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'SG', 'visa_required', 'Tourist', 30, 'Apply through authorized agents.', 'https://www.ica.gov.sg/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'QA', 'visa_required', 'Tourist', 30, 'Apply through Qatar portal.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'MX', 'visa_required', 'Tourist', 180, 'Apply at Mexican embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('IN', 'PH', 'visa_required', 'Tourist', 30, 'Apply at Philippine embassy.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;

-- US Passport Visa Requirements
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'GB', 'visa_free', NULL, 180, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'FR', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'DE', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'IT', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'ES', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'NL', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'GR', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'CH', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'JP', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'KR', 'visa_free', NULL, 90, 'Visa-free for tourism (K-ETA may apply).', 'https://www.k-eta.go.kr/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'SG', 'visa_free', NULL, 90, 'Visa-free for US citizens.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'MY', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'TH', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'PH', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'AU', 'eta_required', 'ETA', 90, 'ETA required.', 'https://immi.homeaffairs.gov.au/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'NZ', 'eta_required', 'NZeTA', 90, 'NZeTA required.', 'https://www.immigration.govt.nz/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'CA', 'visa_free', NULL, 180, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'MX', 'visa_free', NULL, 180, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'BR', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'AE', 'visa_free', NULL, 30, 'Visa on arrival. Free.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'TR', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://www.evisa.gov.tr/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'IN', 'evisa_available', 'e-Visa', 180, 'E-visa available.', 'https://indianvisaonline.gov.in/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'VN', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://evisa.xuatnhapcanh.gov.vn/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'EG', 'evisa_available', 'e-Visa', 30, 'E-visa available.', 'https://www.visa2egypt.gov.eg/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'SA', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://visa.visitsaudi.com/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'CN', 'visa_required', 'Tourist', 60, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'RU', 'visa_required', 'Tourist', 30, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'ID', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'KH', 'evisa_available', 'e-Visa', 30, 'E-visa available.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'ZA', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'KE', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://evisa.go.ke/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'LK', 'eta_required', 'ETA', 30, 'ETA required.', 'https://eta.gov.lk/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'NP', 'visa_on_arrival', 'VoA', 150, 'Visa on arrival for tourism.', 'https://www.immigration.gov.np/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'HK', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('US', 'GE', 'visa_free', NULL, 365, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;

-- UK Passport Visa Requirements
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'FR', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'DE', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'IT', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'ES', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'NL', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'GR', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'CH', 'visa_free', NULL, 90, 'Visa-free for tourism (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'JP', 'visa_free', NULL, 180, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'KR', 'visa_free', NULL, 90, 'Visa-free for tourism (K-ETA may apply).', 'https://www.k-eta.go.kr/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'SG', 'visa_free', NULL, 90, 'Visa-free for UK citizens.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'MY', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'TH', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'US', 'visa_free', NULL, 90, 'Visa-free for tourism (ESTA required).', 'https://esta.cbp.dhs.gov/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'CA', 'eta_required', 'eTA', 180, 'eTA required.', 'https://www.canada.ca/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'AU', 'eta_required', 'ETA', 90, 'ETA required.', 'https://immi.homeaffairs.gov.au/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'NZ', 'eta_required', 'NZeTA', 90, 'NZeTA required.', 'https://www.immigration.govt.nz/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'AE', 'visa_free', NULL, 30, 'Visa on arrival. Free.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'TR', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://www.evisa.gov.tr/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'IN', 'evisa_available', 'e-Visa', 180, 'E-visa available.', 'https://indianvisaonline.gov.in/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'VN', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://evisa.xuatnhapcanh.gov.vn/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'EG', 'evisa_available', 'e-Visa', 30, 'E-visa available.', 'https://www.visa2egypt.gov.eg/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'CN', 'visa_required', 'Tourist', 30, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'RU', 'visa_required', 'Tourist', 30, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'ID', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'KH', 'evisa_available', 'e-Visa', 30, 'E-visa available.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'ZA', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'KE', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://evisa.go.ke/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'LK', 'eta_required', 'ETA', 30, 'ETA required.', 'https://eta.gov.lk/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'NP', 'visa_on_arrival', 'VoA', 150, 'Visa on arrival.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'MX', 'visa_free', NULL, 180, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'BR', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'HK', 'visa_free', NULL, 180, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'GE', 'visa_free', NULL, 365, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'PH', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'QA', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'SA', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://visa.visitsaudi.com/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'MU', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('GB', 'MA', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;

-- UAE Passport Visa Requirements
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'GB', 'visa_free', NULL, 180, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'FR', 'visa_free', NULL, 90, 'Visa-free (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'DE', 'visa_free', NULL, 90, 'Visa-free (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'IT', 'visa_free', NULL, 90, 'Visa-free (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'ES', 'visa_free', NULL, 90, 'Visa-free (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'CH', 'visa_free', NULL, 90, 'Visa-free (Schengen).', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'JP', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'KR', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'SG', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'MY', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'TH', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'PH', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'TR', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://www.evisa.gov.tr/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'IN', 'evisa_available', 'e-Visa', 180, 'E-visa available.', 'https://indianvisaonline.gov.in/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'VN', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://evisa.xuatnhapcanh.gov.vn/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'EG', 'evisa_available', 'e-Visa', 30, 'E-visa available.', 'https://www.visa2egypt.gov.eg/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'CN', 'visa_required', 'Tourist', 30, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'RU', 'visa_required', 'Tourist', 30, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'ID', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'KH', 'evisa_available', 'e-Visa', 30, 'E-visa available.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'ZA', 'visa_free', NULL, 30, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'KE', 'evisa_available', 'e-Visa', 90, 'E-visa available.', 'https://evisa.go.ke/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'US', 'visa_required', 'B1/B2', 180, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'CA', 'visa_required', 'Visitor', 180, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'AU', 'visa_required', 'Visitor 600', 90, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'NZ', 'visa_required', 'Visitor', 90, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'GE', 'visa_free', NULL, 90, 'Visa-free for tourism.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'QA', 'visa_free', NULL, 30, 'Visa-free for GCC residents.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'SA', 'visa_free', NULL, 30, 'Visa-free for GCC residents.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'NP', 'visa_on_arrival', 'VoA', 30, 'Visa on arrival.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'LK', 'eta_required', 'ETA', 30, 'ETA required.', 'https://eta.gov.lk/', '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'MX', 'visa_required', 'Tourist', 180, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;
INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES ('AE', 'BR', 'visa_required', 'Tourist', 90, 'Visa required.', NULL, '2026-05-01')
 ON CONFLICT (passport_country, destination_country) DO NOTHING;

-- Document Requirements
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SG', 'Tourist', 'Passport', TRUE, 'Valid passport with at least 6 months validity', 'Must have blank visa pages', 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SG', 'Tourist', 'Visa Application Form', TRUE, 'Completed and signed application form', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SG', 'Tourist', 'Photograph', TRUE, 'Recent passport-sized photograph (35mm x 45mm)', 'White background', 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SG', 'Tourist', 'Flight Itinerary', TRUE, 'Confirmed round-trip flight booking', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SG', 'Tourist', 'Hotel Confirmation', TRUE, 'Hotel booking confirmation for entire stay', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SG', 'Tourist', 'Bank Statements', TRUE, 'Last 6 months bank statements', 'Minimum SGD 2,000 balance', 5);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SG', 'Tourist', 'Travel Insurance', FALSE, 'Travel insurance for the duration of stay', 'Recommended', 6);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('TH', 'Tourist', 'Passport', TRUE, 'Valid passport with at least 6 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('TH', 'Tourist', 'Return Ticket', TRUE, 'Confirmed return flight ticket', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('TH', 'Tourist', 'Accommodation Proof', TRUE, 'Hotel booking confirmation', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('TH', 'Tourist', 'Bank Statements', FALSE, 'Proof of sufficient funds', 'May be requested at entry', 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('VN', 'e-Visa', 'Passport', TRUE, 'Valid passport with at least 6 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('VN', 'e-Visa', 'Digital Photograph', TRUE, 'Passport-style photo (4x6cm)', 'White background, no glasses', 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('VN', 'e-Visa', 'Application Form', TRUE, 'Completed online e-visa form', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('VN', 'e-Visa', 'Credit Card', TRUE, 'For visa fee payment', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('TR', 'e-Visa', 'Passport', TRUE, 'Valid passport with at least 6 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('TR', 'e-Visa', 'Application Form', TRUE, 'Online e-visa application at evisa.gov.tr', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('TR', 'e-Visa', 'Credit/Debit Card', TRUE, 'For visa fee payment online', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('IN', 'e-Visa', 'Passport', TRUE, 'Valid passport with at least 6 months validity', 'Scanned bio page required', 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('IN', 'e-Visa', 'Digital Photograph', TRUE, 'Passport-style photo (2x2 inch)', 'White background', 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('IN', 'e-Visa', 'Application Form', TRUE, 'Completed online e-visa application', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('IN', 'e-Visa', 'Credit Card', TRUE, 'For visa fee payment', 'USD 25-100 depending on duration', 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('IN', 'e-Visa', 'Return Ticket', TRUE, 'Confirmed return flight', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'Passport', TRUE, 'Valid passport valid for 6 months beyond stay', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'DS-160 Confirmation', TRUE, 'Online visa application confirmation page', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'Photograph', TRUE, 'Passport-style photo (2x2 inch)', 'White background, taken within 6 months', 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'Visa Fee Receipt', TRUE, 'MRV fee payment receipt (USD 185)', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'Interview Appointment', TRUE, 'Consular interview appointment confirmation', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'Bank Statements', TRUE, 'Last 3 years financial documents', 'Proof of ties to home country', 5);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'Employment Letter', TRUE, 'Letter from employer confirming position and leave', NULL, 6);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('US', 'B1/B2', 'Travel Itinerary', TRUE, 'Detailed travel plan', 'Optional but recommended', 7);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Passport', TRUE, 'Valid passport with blank visa page', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Application Form', TRUE, 'Online visa application via gov.uk', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Photograph', TRUE, 'Passport-style color photograph', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Biometrics', TRUE, 'Biometric appointment at Visa Application Centre', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Bank Statements', TRUE, 'Last 6 months bank statements', 'Showing sufficient funds', 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Employment Proof', TRUE, 'Employment letter or business registration', NULL, 5);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Accommodation Proof', TRUE, 'Hotel booking or invitation letter', NULL, 6);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('GB', 'Standard Visitor', 'Travel History', FALSE, 'Previous visas and travel documents', 'Strengthens application', 7);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('JP', 'Tourist', 'Passport', TRUE, 'Valid passport with blank pages', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('JP', 'Tourist', 'Visa Application Form', TRUE, 'Completed application form from embassy website', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('JP', 'Tourist', 'Photograph', TRUE, 'Passport photo (45mm x 45mm)', 'White background, taken within 3 months', 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('JP', 'Tourist', 'Bank Certificate', TRUE, 'Original bank balance certificate', 'Equivalent to ¥1,000,000+ recommended', 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('JP', 'Tourist', 'Employment Letter', TRUE, 'Letter from employer', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('JP', 'Tourist', 'Flight Reservation', TRUE, 'Confirmed round-trip flight reservation', 'Not ticketed', 5);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('JP', 'Tourist', 'Hotel Bookings', TRUE, 'Hotel reservations for entire stay', NULL, 6);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('AU', 'Visitor 600', 'Passport', TRUE, 'Valid passport', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('AU', 'Visitor 600', 'Application Form', TRUE, 'Online application via immi.homeaffairs.gov.au', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('AU', 'Visitor 600', 'Photograph', TRUE, 'Passport-style photograph', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('AU', 'Visitor 600', 'Bank Statements', TRUE, 'Last 3 months financial evidence', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('AU', 'Visitor 600', 'Employment Proof', TRUE, 'Employment letter or business documents', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('AU', 'Visitor 600', 'Health Insurance', FALSE, 'Health insurance for duration of stay', 'Highly recommended', 5);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('AU', 'Visitor 600', 'Travel Itinerary', TRUE, 'Planned travel itinerary', NULL, 6);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('CA', 'Visitor', 'Passport', TRUE, 'Valid passport', 'At least 1 blank page', 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('CA', 'Visitor', 'Application Form', TRUE, 'Completed application via IRCC portal', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('CA', 'Visitor', 'Photograph', TRUE, 'Passport photos meeting Canadian specs', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('CA', 'Visitor', 'Biometrics', TRUE, 'Biometrics appointment at VAC', 'Fingerprints and photograph', 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('CA', 'Visitor', 'Bank Statements', TRUE, 'Financial proof for the visit', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('CA', 'Visitor', 'Employment Letter', TRUE, 'Employment verification letter', NULL, 5);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('CA', 'Visitor', 'Travel History', TRUE, 'Copy of previous visas', 'Optional but helpful', 6);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('EG', 'e-Visa', 'Passport', TRUE, 'Valid passport with 8 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('EG', 'e-Visa', 'Digital Photograph', TRUE, 'Passport-style photo', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('EG', 'e-Visa', 'Application Form', TRUE, 'Online e-visa application', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('EG', 'e-Visa', 'Hotel Booking', TRUE, 'Hotel reservation', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('EG', 'e-Visa', 'Flight Booking', TRUE, 'Flight reservation', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KE', 'e-Visa', 'Passport', TRUE, 'Valid passport with 6 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KE', 'e-Visa', 'Digital Photograph', TRUE, 'Passport photo (digital upload)', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KE', 'e-Visa', 'Application Form', TRUE, 'Online e-visa application at evisa.go.ke', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KE', 'e-Visa', 'Yellow Fever Vaccination', TRUE, 'Yellow fever vaccination certificate', 'Required for entry', 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KE', 'e-Visa', 'Flight Booking', TRUE, 'Confirmed flight itinerary', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SA', 'e-Visa', 'Passport', TRUE, 'Valid passport with 6 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SA', 'e-Visa', 'Digital Photograph', TRUE, 'Passport-style photo', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SA', 'e-Visa', 'Application Form', TRUE, 'Online visa application', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SA', 'e-Visa', 'Travel Insurance', TRUE, 'Valid travel medical insurance for Saudi Arabia', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SA', 'e-Visa', 'Flight Booking', TRUE, 'Confirmed flight booking', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('SA', 'e-Visa', 'Hotel Booking', TRUE, 'Hotel reservation for stay', NULL, 5);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('LK', 'ETA', 'Passport', TRUE, 'Valid passport with 6 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('LK', 'ETA', 'Online Application', TRUE, 'ETA application at eta.gov.lk', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('LK', 'ETA', 'Credit Card', TRUE, 'For ETA fee payment', NULL, 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('LK', 'ETA', 'Return Ticket', TRUE, 'Confirmed return flight', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('LK', 'ETA', 'Accommodation Proof', TRUE, 'Hotel booking confirmation', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('NP', 'VoA', 'Passport', TRUE, 'Valid passport with 6 months validity', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('NP', 'VoA', 'Photograph', TRUE, 'Passport-sized photo', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('NP', 'VoA', 'Visa Fee in Cash', TRUE, 'USD cash for visa fee', 'Visa can be obtained at Tribhuvan International Airport', 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('NP', 'VoA', 'Return Ticket', TRUE, 'Confirmed return flight', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KR', 'Tourist', 'Passport', TRUE, 'Valid passport', NULL, 0);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KR', 'Tourist', 'Application Form', TRUE, 'Completed visa application form', NULL, 1);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KR', 'Tourist', 'Photograph', TRUE, 'Passport photo (35mm x 45mm)', 'White background', 2);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KR', 'Tourist', 'Bank Statements', TRUE, 'Recent bank statements', NULL, 3);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KR', 'Tourist', 'Employment Proof', TRUE, 'Employment letter or proof of business', NULL, 4);
INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES ('KR', 'Tourist', 'Travel Itinerary', TRUE, 'Planned itinerary', NULL, 5);

-- Visa Fees
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('SG', 'Tourist', 30, 'SGD', 3, 5, 'Visa application via authorized agents. Fee is non-refundable.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('TH', 'Tourist', NULL, 'THB', NULL, NULL, 'Visa-free for most nationalities. No visa fee required.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('VN', 'e-Visa', 25, 'USD', 3, 5, 'Single-entry e-visa: USD 25. Multiple-entry: USD 50.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('TR', 'e-Visa', 50, 'USD', 0, 0, 'Instant e-visa issued online.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('IN', 'e-Visa', 25, 'USD', 1, 3, '30-day: USD 25, 1-year: USD 40, 5-year: USD 100.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('US', 'B1/B2', 185, 'USD', 14, 60, 'MRV fee: USD 185. Interview wait times vary by location.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('GB', 'Standard Visitor', 115, 'GBP', 15, 30, 'Priority processing: +GBP 250. Super priority: +GBP 1000.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('JP', 'Tourist', 30, 'USD', 5, 10, 'Fee waived for certain nationalities. Check with embassy.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('AU', 'Visitor 600', 190, 'AUD', 14, 35, 'Online application fee: AUD 190.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('CA', 'Visitor', 100, 'CAD', 14, 60, 'Biometrics fee: CAD 85 additional.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('EG', 'e-Visa', 25, 'USD', 1, 3, 'Single entry: USD 25. Multiple entry: USD 60.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('KE', 'e-Visa', 50, 'USD', 2, 5, 'Single entry: USD 50. Transit: USD 20.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('SA', 'e-Visa', 110, 'USD', 1, 3, 'Includes medical insurance fee.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('LK', 'ETA', 20, 'USD', 0, 1, 'SAARC countries: Free. Other nationals: USD 20-35.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('KR', 'Tourist', 40, 'USD', 5, 10, 'Single entry: USD 40. Multiple entry: USD 60.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('NP', 'VoA', 30, 'USD', 0, 0, '15 days: USD 15, 30 days: USD 30, 90 days: USD 125. Cash only at airport.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('ID', 'VoA', 35, 'USD', 0, 0, 'Fee: USD 35. Extendable once for 30 days.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;
INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES ('KH', 'e-Visa', 36, 'USD', 1, 3, 'e-Visa: USD 36. Visa on arrival: USD 30.')
 ON CONFLICT (destination_country, visa_type) DO NOTHING;

