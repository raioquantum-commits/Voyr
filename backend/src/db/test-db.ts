import dotenv from "dotenv";
dotenv.config();

import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});

pool.query("SELECT 1")
  .then(r => { console.log("OK:", JSON.stringify(r.rows)); process.exit(0); })
  .catch(e => { console.log("FAIL:", e.message); process.exit(1); });
