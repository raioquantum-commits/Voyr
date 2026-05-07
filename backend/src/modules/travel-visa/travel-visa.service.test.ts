import { describe, expect, it, beforeAll, afterAll } from "vitest";
import pg from "pg";
import { createTravelVisaService } from "./travel-visa.service.js";

const { Pool } = pg;

describe("travel-visa service", () => {
  let service;
  let pool;

  beforeAll(() => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/tripora" });
    service = createTravelVisaService(pool);
  });

  afterAll(async () => { await pool.end(); });

  it("returns all countries", async () => {
    const countries = await service.getAllCountries();
    expect(countries.length).toBeGreaterThan(0);
    expect(countries[0]).toHaveProperty("iso_code");
  });

  it("returns popular destinations", async () => {
    const countries = await service.getPopularDestinations();
    for (const c of countries) expect(c.is_popular_destination).toBe(true);
  });

  it("returns a country by ISO code", async () => {
    const country = await service.getCountry("IN");
    expect(country).not.toBeNull();
    expect(country.iso_code).toBe("IN");
  });

  it("returns null for unknown country", async () => {
    expect(await service.getCountry("ZZ")).toBeNull();
  });

  it("checks visa IN- (visa-free)", async () => {
    const r = await service.checkVisa({ passport_country: "IN", destination_country: "TH" });
    expect(r.visa_status).toBe("visa_free");
  });

  it("checks visa IN- (visa required)", async () => {
    const r = await service.checkVisa({ passport_country: "IN", destination_country: "US" });
    expect(r.visa_status).toBe("visa_required");
  });

  it("checks visa US- (visa-free)", async () => {
    const r = await service.checkVisa({ passport_country: "US", destination_country: "GB" });
    expect(r.visa_status).toBe("visa_free");
  });

  it("checks visa IN- (e-visa)", async () => {
    const r = await service.checkVisa({ passport_country: "IN", destination_country: "VN" });
    expect(r.visa_status).toBe("evisa_available");
  });

  it("checks multiple destinations", async () => {
    const r = await service.checkMultipleVisas({ passport_country: "IN", destinations: ["TH", "VN", "US"] });
    expect(r.results).toHaveLength(3);
    expect(r.results).toHaveLength(3);
  });

  it("returns visa documents for SG", async () => {
    const docs = await service.getVisaDocuments("SG");
    expect(docs.length).toBeGreaterThan(0);
    expect(docs[0]).toHaveProperty("document_type");
  });

  it("returns visa fees for SG", async () => {
    const fees = await service.getVisaFees("SG");
    expect(fees.length).toBeGreaterThan(0);
    expect(fees[0]).toHaveProperty("fee_amount");
  });

  it("returns empty array for unknown country", async () => {
    expect(await service.getVisaDocuments("ZZ")).toHaveLength(0);
  });
});