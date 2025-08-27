// netlify/functions/db.js
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // postgresql://neondb_owner:npg_ZPsqD6AG5OVK@ep-quiet-base-a9vxlc7n-pooler.gwc.azure.neon.tech/Media-and-Digital-Event?sslmode=require&channel_binding=require
  ssl: { rejectUnauthorized: false }
});

export async function handler(event, context) {
  try {
    const result = await pool.query("SELECT NOW()");
    return {
      statusCode: 200,
      body: JSON.stringify({ serverTime: result.rows[0] }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: "DB Error: " + err.message,
    };
  }
}
