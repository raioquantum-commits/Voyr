const COUNTRIES = [
  { iso_code: 'TH', name: 'Thailand', flag_emoji: '🇹🇭', region: 'Asia', subregion: 'Southeast Asia', popular: true, eta: false, eta_url: null, visa_url: 'https://www.thaievisa.go.th/', currency: 'THB', langs: ['Thai'] },
  { iso_code: 'VN', name: 'Vietnam', flag_emoji: '🇻🇳', region: 'Asia', subregion: 'Southeast Asia', popular: true, eta: false, eta_url: null, visa_url: 'https://evisa.xuatnhapcanh.gov.vn/', currency: 'VND', langs: ['Vietnamese'] },
  { iso_code: 'MY', name: 'Malaysia', flag_emoji: '🇲🇾', region: 'Asia', subregion: 'Southeast Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'MYR', langs: ['Malay', 'English'] },
  { iso_code: 'SG', name: 'Singapore', flag_emoji: '🇸🇬', region: 'Asia', subregion: 'Southeast Asia', popular: true, eta: true, eta_url: 'https://www.ica.gov.sg/', visa_url: null, currency: 'SGD', langs: ['English', 'Chinese'] },
  { iso_code: 'ID', name: 'Indonesia', flag_emoji: '🇮🇩', region: 'Asia', subregion: 'Southeast Asia', popular: true, eta: false, eta_url: null, visa_url: 'https://molina.imigrasi.go.id/', currency: 'IDR', langs: ['Indonesian'] },
  { iso_code: 'AE', name: 'United Arab Emirates', flag_emoji: '🇦🇪', region: 'Asia', subregion: 'Western Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'AED', langs: ['Arabic', 'English'] },
  { iso_code: 'JP', name: 'Japan', flag_emoji: '🇯🇵', region: 'Asia', subregion: 'Eastern Asia', popular: true, eta: false, eta_url: null, visa_url: 'https://www.mofa.go.jp/', currency: 'JPY', langs: ['Japanese'] },
  { iso_code: 'KR', name: 'South Korea', flag_emoji: '🇰🇷', region: 'Asia', subregion: 'Eastern Asia', popular: true, eta: true, eta_url: 'https://www.k-eta.go.kr/', visa_url: null, currency: 'KRW', langs: ['Korean'] },
  { iso_code: 'IN', name: 'India', flag_emoji: '🇮🇳', region: 'Asia', subregion: 'Southern Asia', popular: true, eta: false, eta_url: null, visa_url: 'https://indianvisaonline.gov.in/', currency: 'INR', langs: ['Hindi', 'English'] },
  { iso_code: 'TR', name: 'Turkey', flag_emoji: '🇹🇷', region: 'Asia', subregion: 'Western Asia', popular: true, eta: false, eta_url: null, visa_url: 'https://www.evisa.gov.tr/', currency: 'TRY', langs: ['Turkish'] },
  { iso_code: 'AU', name: 'Australia', flag_emoji: '🇦🇺', region: 'Oceania', subregion: 'Australia', popular: true, eta: true, eta_url: 'https://immi.homeaffairs.gov.au/', visa_url: null, currency: 'AUD', langs: ['English'] },
  { iso_code: 'NZ', name: 'New Zealand', flag_emoji: '🇳🇿', region: 'Oceania', subregion: 'New Zealand', popular: true, eta: true, eta_url: 'https://www.immigration.govt.nz/', visa_url: null, currency: 'NZD', langs: ['English'] },
  { iso_code: 'FR', name: 'France', flag_emoji: '🇫🇷', region: 'Europe', subregion: 'Western Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'EUR', langs: ['French'] },
  { iso_code: 'DE', name: 'Germany', flag_emoji: '🇩🇪', region: 'Europe', subregion: 'Western Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'EUR', langs: ['German'] },
  { iso_code: 'IT', name: 'Italy', flag_emoji: '🇮🇹', region: 'Europe', subregion: 'Southern Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'EUR', langs: ['Italian'] },
  { iso_code: 'ES', name: 'Spain', flag_emoji: '🇪🇸', region: 'Europe', subregion: 'Southern Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'EUR', langs: ['Spanish'] },
  { iso_code: 'GB', name: 'United Kingdom', flag_emoji: '🇬🇧', region: 'Europe', subregion: 'Northern Europe', popular: true, eta: false, eta_url: null, visa_url: 'https://www.gov.uk/check-uk-visa', currency: 'GBP', langs: ['English'] },
  { iso_code: 'CH', name: 'Switzerland', flag_emoji: '🇨🇭', region: 'Europe', subregion: 'Western Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'CHF', langs: ['German', 'French'] },
  { iso_code: 'NL', name: 'Netherlands', flag_emoji: '🇳🇱', region: 'Europe', subregion: 'Western Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'EUR', langs: ['Dutch'] },
  { iso_code: 'GR', name: 'Greece', flag_emoji: '🇬🇷', region: 'Europe', subregion: 'Southern Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'EUR', langs: ['Greek'] },
  { iso_code: 'US', name: 'United States', flag_emoji: '🇺🇸', region: 'Americas', subregion: 'Northern America', popular: true, eta: true, eta_url: 'https://esta.cbp.dhs.gov/', visa_url: null, currency: 'USD', langs: ['English'] },
  { iso_code: 'CA', name: 'Canada', flag_emoji: '🇨🇦', region: 'Americas', subregion: 'Northern America', popular: true, eta: true, eta_url: 'https://www.canada.ca/', visa_url: null, currency: 'CAD', langs: ['English', 'French'] },
  { iso_code: 'MX', name: 'Mexico', flag_emoji: '🇲🇽', region: 'Americas', subregion: 'Central America', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'MXN', langs: ['Spanish'] },
  { iso_code: 'BR', name: 'Brazil', flag_emoji: '🇧🇷', region: 'Americas', subregion: 'South America', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'BRL', langs: ['Portuguese'] },
  { iso_code: 'EG', name: 'Egypt', flag_emoji: '🇪🇬', region: 'Africa', subregion: 'Northern Africa', popular: true, eta: false, eta_url: null, visa_url: 'https://www.visa2egypt.gov.eg/', currency: 'EGP', langs: ['Arabic'] },
  { iso_code: 'ZA', name: 'South Africa', flag_emoji: '🇿🇦', region: 'Africa', subregion: 'Southern Africa', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'ZAR', langs: ['English'] },
  { iso_code: 'MA', name: 'Morocco', flag_emoji: '🇲🇦', region: 'Africa', subregion: 'Northern Africa', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'MAD', langs: ['Arabic', 'French'] },
  { iso_code: 'KE', name: 'Kenya', flag_emoji: '🇰🇪', region: 'Africa', subregion: 'Eastern Africa', popular: true, eta: false, eta_url: null, visa_url: 'https://evisa.go.ke/', currency: 'KES', langs: ['English', 'Swahili'] },
  { iso_code: 'MU', name: 'Mauritius', flag_emoji: '🇲🇺', region: 'Africa', subregion: 'Eastern Africa', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'MUR', langs: ['English', 'French'] },
  { iso_code: 'SA', name: 'Saudi Arabia', flag_emoji: '🇸🇦', region: 'Asia', subregion: 'Western Asia', popular: true, eta: false, eta_url: null, visa_url: 'https://visa.visitsaudi.com/', currency: 'SAR', langs: ['Arabic'] },
  { iso_code: 'QA', name: 'Qatar', flag_emoji: '🇶🇦', region: 'Asia', subregion: 'Western Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'QAR', langs: ['Arabic'] },
  { iso_code: 'CN', name: 'China', flag_emoji: '🇨🇳', region: 'Asia', subregion: 'Eastern Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'CNY', langs: ['Chinese'] },
  { iso_code: 'HK', name: 'Hong Kong', flag_emoji: '🇭🇰', region: 'Asia', subregion: 'Eastern Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'HKD', langs: ['Chinese', 'English'] },
  { iso_code: 'PH', name: 'Philippines', flag_emoji: '🇵🇭', region: 'Asia', subregion: 'Southeast Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'PHP', langs: ['Filipino', 'English'] },
  { iso_code: 'KH', name: 'Cambodia', flag_emoji: '🇰🇭', region: 'Asia', subregion: 'Southeast Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'KHR', langs: ['Khmer'] },
  { iso_code: 'NP', name: 'Nepal', flag_emoji: '🇳🇵', region: 'Asia', subregion: 'Southern Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'NPR', langs: ['Nepali'] },
  { iso_code: 'LK', name: 'Sri Lanka', flag_emoji: '🇱🇰', region: 'Asia', subregion: 'Southern Asia', popular: true, eta: true, eta_url: 'https://eta.gov.lk/', visa_url: null, currency: 'LKR', langs: ['Sinhala', 'Tamil'] },
  { iso_code: 'MV', name: 'Maldives', flag_emoji: '🇲🇻', region: 'Asia', subregion: 'Southern Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'MVR', langs: ['Dhivehi'] },
  { iso_code: 'RU', name: 'Russia', flag_emoji: '🇷🇺', region: 'Europe', subregion: 'Eastern Europe', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'RUB', langs: ['Russian'] },
  { iso_code: 'GE', name: 'Georgia', flag_emoji: '🇬🇪', region: 'Asia', subregion: 'Western Asia', popular: true, eta: false, eta_url: null, visa_url: null, currency: 'GEL', langs: ['Georgian'] },
];

const VISA_IN = [
  ['IN','TH','visa_free',null,60,'Visa exemption for tourism.','https://www.thaievisa.go.th/'],
  ['IN','MY','visa_free',null,30,'Visa-free entry for tourism.',null],
  ['IN','MV','visa_free',null,90,'Free visa on arrival.',null],
  ['IN','MU','visa_free',null,60,'Visa on arrival for tourism.',null],
  ['IN','NP','visa_free',null,150,'No visa required for Indian citizens.',null],
  ['IN','GE','visa_free',null,90,'Visa-free for tourism.',null],
  ['IN','ID','visa_on_arrival','VoA',30,'Fee USD 35. Extendable once.','https://molina.imigrasi.go.id/'],
  ['IN','KH','visa_on_arrival','VoA',30,'Fee USD 30.',null],
  ['IN','LK','eta_required','ETA',30,'ETA required. Free for SAARC.','https://eta.gov.lk/'],
  ['IN','TR','evisa_available','e-Visa',30,'Apply online. Fee ~USD 50.','https://www.evisa.gov.tr/'],
  ['IN','VN','evisa_available','e-Visa',90,'E-visa valid for 90 days.','https://evisa.xuatnhapcanh.gov.vn/'],
  ['IN','EG','evisa_available','e-Visa',30,'Apply online.','https://www.visa2egypt.gov.eg/'],
  ['IN','KE','evisa_available','e-Visa',90,'Apply at evisa.go.ke.','https://evisa.go.ke/'],
  ['IN','SA','evisa_available','e-Visa',90,'Tourist e-visa available.','https://visa.visitsaudi.com/'],
  ['IN','US','visa_required','B1/B2',180,'Interview required at embassy.',null],
  ['IN','GB','visa_required','Standard Visitor',180,'Apply online. Biometrics required.','https://www.gov.uk/check-uk-visa'],
  ['IN','CA','visa_required','Visitor',180,'Apply online.',null],
  ['IN','FR','visa_required','Schengen',90,'Schengen visa via VFS.',null],
  ['IN','DE','visa_required','Schengen',90,'Schengen visa via VFS.',null],
  ['IN','IT','visa_required','Schengen',90,'Schengen visa via VFS.',null],
  ['IN','ES','visa_required','Schengen',90,'Schengen visa via VFS.',null],
  ['IN','CH','visa_required','Schengen',90,'Schengen visa via VFS.',null],
  ['IN','NL','visa_required','Schengen',90,'Schengen visa via VFS.',null],
  ['IN','GR','visa_required','Schengen',90,'Schengen visa via VFS.',null],
  ['IN','JP','visa_required','Tourist',90,'Apply at Japanese embassy.','https://www.mofa.go.jp/'],
  ['IN','KR','visa_required','Tourist',90,'Apply at Korean embassy.',null],
  ['IN','CN','visa_required','Tourist',30,'Apply at Chinese embassy.',null],
  ['IN','RU','visa_required','Tourist',30,'Apply at Russian embassy.',null],
  ['IN','ZA','visa_required','Visitor',90,'Apply at South African embassy.',null],
  ['IN','BR','visa_required','Tourist',90,'Apply at Brazilian embassy.',null],
  ['IN','AU','visa_required','Visitor 600',90,'Electronic visa available.','https://immi.homeaffairs.gov.au/'],
  ['IN','NZ','visa_required','Visitor',90,'Apply online.','https://www.immigration.govt.nz/'],
  ['IN','AE','visa_required','Tourist',30,'Apply online or through airline.',null],
  ['IN','SG','visa_required','Tourist',30,'Apply through authorized agents.','https://www.ica.gov.sg/'],
  ['IN','QA','visa_required','Tourist',30,'Apply through Qatar portal.',null],
  ['IN','MX','visa_required','Tourist',180,'Apply at Mexican embassy.',null],
  ['IN','PH','visa_required','Tourist',30,'Apply at Philippine embassy.',null],
];

const VISA_US = [
  ['US','GB','visa_free',null,180,'Visa-free for tourism.',null],
  ['US','FR','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['US','DE','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['US','IT','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['US','ES','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['US','NL','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['US','GR','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['US','CH','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['US','JP','visa_free',null,90,'Visa-free for tourism.',null],
  ['US','KR','visa_free',null,90,'Visa-free for tourism (K-ETA may apply).','https://www.k-eta.go.kr/'],
  ['US','SG','visa_free',null,90,'Visa-free for US citizens.',null],
  ['US','MY','visa_free',null,90,'Visa-free for tourism.',null],
  ['US','TH','visa_free',null,30,'Visa-free for tourism.',null],
  ['US','PH','visa_free',null,30,'Visa-free for tourism.',null],
  ['US','AU','eta_required','ETA',90,'ETA required.','https://immi.homeaffairs.gov.au/'],
  ['US','NZ','eta_required','NZeTA',90,'NZeTA required.','https://www.immigration.govt.nz/'],
  ['US','CA','visa_free',null,180,'Visa-free for tourism.',null],
  ['US','MX','visa_free',null,180,'Visa-free for tourism.',null],
  ['US','BR','visa_free',null,90,'Visa-free for tourism.',null],
  ['US','AE','visa_free',null,30,'Visa on arrival. Free.',null],
  ['US','TR','evisa_available','e-Visa',90,'E-visa available.','https://www.evisa.gov.tr/'],
  ['US','IN','evisa_available','e-Visa',180,'E-visa available.','https://indianvisaonline.gov.in/'],
  ['US','VN','evisa_available','e-Visa',90,'E-visa available.','https://evisa.xuatnhapcanh.gov.vn/'],
  ['US','EG','evisa_available','e-Visa',30,'E-visa available.','https://www.visa2egypt.gov.eg/'],
  ['US','SA','evisa_available','e-Visa',90,'E-visa available.','https://visa.visitsaudi.com/'],
  ['US','CN','visa_required','Tourist',60,'Visa required.',null],
  ['US','RU','visa_required','Tourist',30,'Visa required.',null],
  ['US','ID','visa_free',null,30,'Visa-free for tourism.',null],
  ['US','KH','evisa_available','e-Visa',30,'E-visa available.',null],
  ['US','ZA','visa_free',null,90,'Visa-free for tourism.',null],
  ['US','KE','evisa_available','e-Visa',90,'E-visa available.','https://evisa.go.ke/'],
  ['US','LK','eta_required','ETA',30,'ETA required.','https://eta.gov.lk/'],
  ['US','NP','visa_on_arrival','VoA',150,'Visa on arrival for tourism.','https://www.immigration.gov.np/'],
  ['US','HK','visa_free',null,90,'Visa-free for tourism.',null],
  ['US','GE','visa_free',null,365,'Visa-free for tourism.',null],
];

const VISA_GB = [
  ['GB','FR','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['GB','DE','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['GB','IT','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['GB','ES','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['GB','NL','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['GB','GR','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['GB','CH','visa_free',null,90,'Visa-free for tourism (Schengen).',null],
  ['GB','JP','visa_free',null,180,'Visa-free for tourism.',null],
  ['GB','KR','visa_free',null,90,'Visa-free for tourism (K-ETA may apply).','https://www.k-eta.go.kr/'],
  ['GB','SG','visa_free',null,90,'Visa-free for UK citizens.',null],
  ['GB','MY','visa_free',null,90,'Visa-free for tourism.',null],
  ['GB','TH','visa_free',null,30,'Visa-free for tourism.',null],
  ['GB','US','visa_free',null,90,'Visa-free for tourism (ESTA required).','https://esta.cbp.dhs.gov/'],
  ['GB','CA','eta_required','eTA',180,'eTA required.','https://www.canada.ca/'],
  ['GB','AU','eta_required','ETA',90,'ETA required.','https://immi.homeaffairs.gov.au/'],
  ['GB','NZ','eta_required','NZeTA',90,'NZeTA required.','https://www.immigration.govt.nz/'],
  ['GB','AE','visa_free',null,30,'Visa on arrival. Free.',null],
  ['GB','TR','evisa_available','e-Visa',90,'E-visa available.','https://www.evisa.gov.tr/'],
  ['GB','IN','evisa_available','e-Visa',180,'E-visa available.','https://indianvisaonline.gov.in/'],
  ['GB','VN','evisa_available','e-Visa',90,'E-visa available.','https://evisa.xuatnhapcanh.gov.vn/'],
  ['GB','EG','evisa_available','e-Visa',30,'E-visa available.','https://www.visa2egypt.gov.eg/'],
  ['GB','CN','visa_required','Tourist',30,'Visa required.',null],
  ['GB','RU','visa_required','Tourist',30,'Visa required.',null],
  ['GB','ID','visa_free',null,30,'Visa-free for tourism.',null],
  ['GB','KH','evisa_available','e-Visa',30,'E-visa available.',null],
  ['GB','ZA','visa_free',null,90,'Visa-free for tourism.',null],
  ['GB','KE','evisa_available','e-Visa',90,'E-visa available.','https://evisa.go.ke/'],
  ['GB','LK','eta_required','ETA',30,'ETA required.','https://eta.gov.lk/'],
  ['GB','NP','visa_on_arrival','VoA',150,'Visa on arrival.',null],
  ['GB','MX','visa_free',null,180,'Visa-free for tourism.',null],
  ['GB','BR','visa_free',null,90,'Visa-free for tourism.',null],
  ['GB','HK','visa_free',null,180,'Visa-free for tourism.',null],
  ['GB','GE','visa_free',null,365,'Visa-free for tourism.',null],
  ['GB','PH','visa_free',null,30,'Visa-free for tourism.',null],
  ['GB','QA','visa_free',null,30,'Visa-free for tourism.',null],
  ['GB','SA','evisa_available','e-Visa',90,'E-visa available.','https://visa.visitsaudi.com/'],
  ['GB','MU','visa_free',null,90,'Visa-free for tourism.',null],
  ['GB','MA','visa_free',null,90,'Visa-free for tourism.',null],
];

const VISA_AE = [
  ['AE','GB','visa_free',null,180,'Visa-free for tourism.',null],
  ['AE','FR','visa_free',null,90,'Visa-free (Schengen).',null],
  ['AE','DE','visa_free',null,90,'Visa-free (Schengen).',null],
  ['AE','IT','visa_free',null,90,'Visa-free (Schengen).',null],
  ['AE','ES','visa_free',null,90,'Visa-free (Schengen).',null],
  ['AE','CH','visa_free',null,90,'Visa-free (Schengen).',null],
  ['AE','JP','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','KR','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','SG','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','MY','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','TH','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','PH','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','TR','evisa_available','e-Visa',90,'E-visa available.','https://www.evisa.gov.tr/'],
  ['AE','IN','evisa_available','e-Visa',180,'E-visa available.','https://indianvisaonline.gov.in/'],
  ['AE','VN','evisa_available','e-Visa',90,'E-visa available.','https://evisa.xuatnhapcanh.gov.vn/'],
  ['AE','EG','evisa_available','e-Visa',30,'E-visa available.','https://www.visa2egypt.gov.eg/'],
  ['AE','CN','visa_required','Tourist',30,'Visa required.',null],
  ['AE','RU','visa_required','Tourist',30,'Visa required.',null],
  ['AE','ID','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','KH','evisa_available','e-Visa',30,'E-visa available.',null],
  ['AE','ZA','visa_free',null,30,'Visa-free for tourism.',null],
  ['AE','KE','evisa_available','e-Visa',90,'E-visa available.','https://evisa.go.ke/'],
  ['AE','US','visa_required','B1/B2',180,'Visa required.',null],
  ['AE','CA','visa_required','Visitor',180,'Visa required.',null],
  ['AE','AU','visa_required','Visitor 600',90,'Visa required.',null],
  ['AE','NZ','visa_required','Visitor',90,'Visa required.',null],
  ['AE','GE','visa_free',null,90,'Visa-free for tourism.',null],
  ['AE','QA','visa_free',null,30,'Visa-free for GCC residents.',null],
  ['AE','SA','visa_free',null,30,'Visa-free for GCC residents.',null],
  ['AE','NP','visa_on_arrival','VoA',30,'Visa on arrival.',null],
  ['AE','LK','eta_required','ETA',30,'ETA required.','https://eta.gov.lk/'],
  ['AE','MX','visa_required','Tourist',180,'Visa required.',null],
  ['AE','BR','visa_required','Tourist',90,'Visa required.',null],
];

// Document requirements per destination
const DOCUMENTS = {
  'SG': { visa_type: 'Tourist', documents: [
    ['Passport', true, 'Valid passport with at least 6 months validity', 'Must have blank visa pages'],
    ['Visa Application Form', true, 'Completed and signed application form', null],
    ['Photograph', true, 'Recent passport-sized photograph (35mm x 45mm)', 'White background'],
    ['Flight Itinerary', true, 'Confirmed round-trip flight booking', null],
    ['Hotel Confirmation', true, 'Hotel booking confirmation for entire stay', null],
    ['Bank Statements', true, 'Last 6 months bank statements', 'Minimum SGD 2,000 balance'],
    ['Travel Insurance', false, 'Travel insurance for the duration of stay', 'Recommended'],
  ]},
  'TH': { visa_type: 'Tourist', documents: [
    ['Passport', true, 'Valid passport with at least 6 months validity', null],
    ['Return Ticket', true, 'Confirmed return flight ticket', null],
    ['Accommodation Proof', true, 'Hotel booking confirmation', null],
    ['Bank Statements', false, 'Proof of sufficient funds', 'May be requested at entry'],
  ]},
  'VN': { visa_type: 'e-Visa', documents: [
    ['Passport', true, 'Valid passport with at least 6 months validity', null],
    ['Digital Photograph', true, 'Passport-style photo (4x6cm)', 'White background, no glasses'],
    ['Application Form', true, 'Completed online e-visa form', null],
    ['Credit Card', true, 'For visa fee payment', null],
  ]},
  'TR': { visa_type: 'e-Visa', documents: [
    ['Passport', true, 'Valid passport with at least 6 months validity', null],
    ['Application Form', true, 'Online e-visa application at evisa.gov.tr', null],
    ['Credit/Debit Card', true, 'For visa fee payment online', null],
  ]},
  'IN': { visa_type: 'e-Visa', documents: [
    ['Passport', true, 'Valid passport with at least 6 months validity', 'Scanned bio page required'],
    ['Digital Photograph', true, 'Passport-style photo (2x2 inch)', 'White background'],
    ['Application Form', true, 'Completed online e-visa application', null],
    ['Credit Card', true, 'For visa fee payment', 'USD 25-100 depending on duration'],
    ['Return Ticket', true, 'Confirmed return flight', null],
  ]},
  'US': { visa_type: 'B1/B2', documents: [
    ['Passport', true, 'Valid passport valid for 6 months beyond stay', null],
    ['DS-160 Confirmation', true, 'Online visa application confirmation page', null],
    ['Photograph', true, 'Passport-style photo (2x2 inch)', 'White background, taken within 6 months'],
    ['Visa Fee Receipt', true, 'MRV fee payment receipt (USD 185)', null],
    ['Interview Appointment', true, 'Consular interview appointment confirmation', null],
    ['Bank Statements', true, 'Last 3 years financial documents', 'Proof of ties to home country'],
    ['Employment Letter', true, 'Letter from employer confirming position and leave', null],
    ['Travel Itinerary', true, 'Detailed travel plan', 'Optional but recommended'],
  ]},
  'GB': { visa_type: 'Standard Visitor', documents: [
    ['Passport', true, 'Valid passport with blank visa page', null],
    ['Application Form', true, 'Online visa application via gov.uk', null],
    ['Photograph', true, 'Passport-style color photograph', null],
    ['Biometrics', true, 'Biometric appointment at Visa Application Centre', null],
    ['Bank Statements', true, 'Last 6 months bank statements', 'Showing sufficient funds'],
    ['Employment Proof', true, 'Employment letter or business registration', null],
    ['Accommodation Proof', true, 'Hotel booking or invitation letter', null],
    ['Travel History', false, 'Previous visas and travel documents', 'Strengthens application'],
  ]},
  'JP': { visa_type: 'Tourist', documents: [
    ['Passport', true, 'Valid passport with blank pages', null],
    ['Visa Application Form', true, 'Completed application form from embassy website', null],
    ['Photograph', true, 'Passport photo (45mm x 45mm)', 'White background, taken within 3 months'],
    ['Bank Certificate', true, 'Original bank balance certificate', 'Equivalent to ¥1,000,000+ recommended'],
    ['Employment Letter', true, 'Letter from employer', null],
    ['Flight Reservation', true, 'Confirmed round-trip flight reservation', 'Not ticketed'],
    ['Hotel Bookings', true, 'Hotel reservations for entire stay', null],
  ]},
  'AU': { visa_type: 'Visitor 600', documents: [
    ['Passport', true, 'Valid passport', null],
    ['Application Form', true, 'Online application via immi.homeaffairs.gov.au', null],
    ['Photograph', true, 'Passport-style photograph', null],
    ['Bank Statements', true, 'Last 3 months financial evidence', null],
    ['Employment Proof', true, 'Employment letter or business documents', null],
    ['Health Insurance', false, 'Health insurance for duration of stay', 'Highly recommended'],
    ['Travel Itinerary', true, 'Planned travel itinerary', null],
  ]},
  'CA': { visa_type: 'Visitor', documents: [
    ['Passport', true, 'Valid passport', 'At least 1 blank page'],
    ['Application Form', true, 'Completed application via IRCC portal', null],
    ['Photograph', true, 'Passport photos meeting Canadian specs', null],
    ['Biometrics', true, 'Biometrics appointment at VAC', 'Fingerprints and photograph'],
    ['Bank Statements', true, 'Financial proof for the visit', null],
    ['Employment Letter', true, 'Employment verification letter', null],
    ['Travel History', true, 'Copy of previous visas', 'Optional but helpful'],
  ]},
  'EG': { visa_type: 'e-Visa', documents: [
    ['Passport', true, 'Valid passport with 8 months validity', null],
    ['Digital Photograph', true, 'Passport-style photo', null],
    ['Application Form', true, 'Online e-visa application', null],
    ['Hotel Booking', true, 'Hotel reservation', null],
    ['Flight Booking', true, 'Flight reservation', null],
  ]},
  'KE': { visa_type: 'e-Visa', documents: [
    ['Passport', true, 'Valid passport with 6 months validity', null],
    ['Digital Photograph', true, 'Passport photo (digital upload)', null],
    ['Application Form', true, 'Online e-visa application at evisa.go.ke', null],
    ['Yellow Fever Vaccination', true, 'Yellow fever vaccination certificate', 'Required for entry'],
    ['Flight Booking', true, 'Confirmed flight itinerary', null],
  ]},
  'SA': { visa_type: 'e-Visa', documents: [
    ['Passport', true, 'Valid passport with 6 months validity', null],
    ['Digital Photograph', true, 'Passport-style photo', null],
    ['Application Form', true, 'Online visa application', null],
    ['Travel Insurance', true, 'Valid travel medical insurance for Saudi Arabia', null],
    ['Flight Booking', true, 'Confirmed flight booking', null],
    ['Hotel Booking', true, 'Hotel reservation for stay', null],
  ]},
  'LK': { visa_type: 'ETA', documents: [
    ['Passport', true, 'Valid passport with 6 months validity', null],
    ['Online Application', true, 'ETA application at eta.gov.lk', null],
    ['Credit Card', true, 'For ETA fee payment', null],
    ['Return Ticket', true, 'Confirmed return flight', null],
    ['Accommodation Proof', true, 'Hotel booking confirmation', null],
  ]},
  'NP': { visa_type: 'VoA', documents: [
    ['Passport', true, 'Valid passport with 6 months validity', null],
    ['Photograph', true, 'Passport-sized photo', null],
    ['Visa Fee in Cash', true, 'USD cash for visa fee', 'Visa can be obtained at Tribhuvan International Airport'],
    ['Return Ticket', true, 'Confirmed return flight', null],
  ]},
  'KR': { visa_type: 'Tourist', documents: [
    ['Passport', true, 'Valid passport', null],
    ['Application Form', true, 'Completed visa application form', null],
    ['Photograph', true, 'Passport photo (35mm x 45mm)', 'White background'],
    ['Bank Statements', true, 'Recent bank statements', null],
    ['Employment Proof', true, 'Employment letter or proof of business', null],
    ['Travel Itinerary', true, 'Planned itinerary', null],
  ]},
};

// Visa fee data
const FEES = {
  'SG': { visa_type: 'Tourist', fee_amount: 30, fee_currency: 'SGD', processing_min: 3, processing_max: 5, notes: 'Visa application via authorized agents. Fee is non-refundable.' },
  'TH': { visa_type: 'Tourist', fee_amount: null, fee_currency: 'THB', processing_min: null, processing_max: null, notes: 'Visa-free for most nationalities. No visa fee required.' },
  'VN': { visa_type: 'e-Visa', fee_amount: 25, fee_currency: 'USD', processing_min: 3, processing_max: 5, notes: 'Single-entry e-visa: USD 25. Multiple-entry: USD 50.' },
  'TR': { visa_type: 'e-Visa', fee_amount: 50, fee_currency: 'USD', processing_min: 0, processing_max: 0, notes: 'Instant e-visa issued online.' },
  'IN': { visa_type: 'e-Visa', fee_amount: 25, fee_currency: 'USD', processing_min: 1, processing_max: 3, notes: '30-day: USD 25, 1-year: USD 40, 5-year: USD 100.' },
  'US': { visa_type: 'B1/B2', fee_amount: 185, fee_currency: 'USD', processing_min: 14, processing_max: 60, notes: 'MRV fee: USD 185. Interview wait times vary by location.' },
  'GB': { visa_type: 'Standard Visitor', fee_amount: 115, fee_currency: 'GBP', processing_min: 15, processing_max: 30, notes: 'Priority processing: +GBP 250. Super priority: +GBP 1000.' },
  'JP': { visa_type: 'Tourist', fee_amount: 30, fee_currency: 'USD', processing_min: 5, processing_max: 10, notes: 'Fee waived for certain nationalities. Check with embassy.' },
  'AU': { visa_type: 'Visitor 600', fee_amount: 190, fee_currency: 'AUD', processing_min: 14, processing_max: 35, notes: 'Online application fee: AUD 190.' },
  'CA': { visa_type: 'Visitor', fee_amount: 100, fee_currency: 'CAD', processing_min: 14, processing_max: 60, notes: 'Biometrics fee: CAD 85 additional.' },
  'EG': { visa_type: 'e-Visa', fee_amount: 25, fee_currency: 'USD', processing_min: 1, processing_max: 3, notes: 'Single entry: USD 25. Multiple entry: USD 60.' },
  'KE': { visa_type: 'e-Visa', fee_amount: 50, fee_currency: 'USD', processing_min: 2, processing_max: 5, notes: 'Single entry: USD 50. Transit: USD 20.' },
  'SA': { visa_type: 'e-Visa', fee_amount: 110, fee_currency: 'USD', processing_min: 1, processing_max: 3, notes: 'Includes medical insurance fee.' },
  'LK': { visa_type: 'ETA', fee_amount: 20, fee_currency: 'USD', processing_min: 0, processing_max: 1, notes: 'SAARC countries: Free. Other nationals: USD 20-35.' },
  'KR': { visa_type: 'Tourist', fee_amount: 40, fee_currency: 'USD', processing_min: 5, processing_max: 10, notes: 'Single entry: USD 40. Multiple entry: USD 60.' },
  'NP': { visa_type: 'VoA', fee_amount: 30, fee_currency: 'USD', processing_min: 0, processing_max: 0, notes: '15 days: USD 15, 30 days: USD 30, 90 days: USD 125. Cash only at airport.' },
  'ID': { visa_type: 'VoA', fee_amount: 35, fee_currency: 'USD', processing_min: 0, processing_max: 0, notes: 'Fee: USD 35. Extendable once for 30 days.' },
  'KH': { visa_type: 'e-Visa', fee_amount: 36, fee_currency: 'USD', processing_min: 1, processing_max: 3, notes: 'e-Visa: USD 36. Visa on arrival: USD 30.' },
};

function sqlVal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function generateCountryInsert(c) {
  return `INSERT INTO travel_countries (iso_code, name, flag_emoji, region, subregion, is_popular_destination, requires_eta, eta_url, official_visa_url, currency, languages)
 VALUES (${sqlVal(c.iso_code)}, ${sqlVal(c.name)}, ${sqlVal(c.flag_emoji)}, ${sqlVal(c.region)}, ${sqlVal(c.subregion)}, ${sqlVal(c.popular)}, ${sqlVal(c.eta)}, ${sqlVal(c.eta_url)}, ${sqlVal(c.visa_url)}, ${sqlVal(c.currency)}, ${sqlVal(JSON.stringify(c.langs))})
 ON CONFLICT (iso_code) DO NOTHING;`;
}

function generateVisaInsert(r) {
  return `INSERT INTO travel_visa_requirements (passport_country, destination_country, visa_status, visa_type, max_stay_days, notes, official_source_url, last_verified)
 VALUES (${sqlVal(r[0])}, ${sqlVal(r[1])}, ${sqlVal(r[2])}, ${sqlVal(r[3])}, ${sqlVal(r[4])}, ${sqlVal(r[5])}, ${sqlVal(r[6])}, ${sqlVal('2026-05-01')})
 ON CONFLICT (passport_country, destination_country) DO NOTHING;`;
}

let sql = '';

// Countries
sql += '-- Countries\n';
for (const c of COUNTRIES) {
  sql += generateCountryInsert(c) + '\n';
}

// Indian visa requirements
sql += '\n-- Indian Passport Visa Requirements\n';
for (const r of VISA_IN) {
  sql += generateVisaInsert(r) + '\n';
}

// US visa requirements
sql += '\n-- US Passport Visa Requirements\n';
for (const r of VISA_US) {
  sql += generateVisaInsert(r) + '\n';
}

// UK visa requirements
sql += '\n-- UK Passport Visa Requirements\n';
for (const r of VISA_GB) {
  sql += generateVisaInsert(r) + '\n';
}

// UAE visa requirements
sql += '\n-- UAE Passport Visa Requirements\n';
for (const r of VISA_AE) {
  sql += generateVisaInsert(r) + '\n';
}

// Document requirements
sql += '\n-- Document Requirements\n';
for (const [dest, data] of Object.entries(DOCUMENTS)) {
  let sort = 0;
  for (const [docType, required, desc, notes] of data.documents) {
    sql += `INSERT INTO visa_documents (destination_country, visa_type, document_type, is_required, description, notes, sort_order)
 VALUES (${sqlVal(dest)}, ${sqlVal(data.visa_type)}, ${sqlVal(docType)}, ${sqlVal(required)}, ${sqlVal(desc)}, ${sqlVal(notes)}, ${sort});
`;
    sort++;
  }
}

// Visa fees
sql += '\n-- Visa Fees\n';
for (const [dest, data] of Object.entries(FEES)) {
  sql += `INSERT INTO visa_fees (destination_country, visa_type, fee_amount, fee_currency, processing_time_days_min, processing_time_days_max, notes)
 VALUES (${sqlVal(dest)}, ${sqlVal(data.visa_type)}, ${sqlVal(data.fee_amount)}, ${sqlVal(data.fee_currency)}, ${sqlVal(data.processing_min)}, ${sqlVal(data.processing_max)}, ${sqlVal(data.notes)})
 ON CONFLICT (destination_country, visa_type) DO NOTHING;\n`;
}

console.log(sql);
