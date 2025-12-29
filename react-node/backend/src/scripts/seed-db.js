require("dotenv").config();
const { Pool } = require("pg");
const argon2 = require("argon2");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

(async () => {
  const client = await pool.connect();
  try {
    console.log("🌱 Starting database seed...");
    await client.query("BEGIN");

    // ========== USERS ==========
    await client.query(`
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role_id INTEGER,
        is_active BOOLEAN DEFAULT true,
        is_verified BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ========== ROLES ==========
    await client.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ========== USER REFRESH TOKENS ==========
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_refresh_tokens (
        id SERIAL PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ========== SEED ROLES ==========
    const roles = ["admin", "teacher", "student"];
    for (const role of roles) {
      await client.query(
        `INSERT INTO roles (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
        [role]
      );
    }

    // ========== SEED ADMIN USER ==========
    const adminEmail = "admin@school-admin.com";
    const adminPassword = "3OU4zn3q6Zh9";
    const passwordHash = await argon2.hash(adminPassword);

    const adminRoleId = (
      await client.query(`SELECT id FROM roles WHERE name = 'admin'`)
    ).rows[0].id;

    await client.query(
      `
      INSERT INTO users (name, email, password, role_id, is_active, is_verified)
      VALUES ($1, $2, $3, $4, true, true)
      ON CONFLICT (email) DO NOTHING
      `,
      ["Admin", adminEmail, passwordHash, adminRoleId]
    );

    await client.query("COMMIT");
    console.log("✅ Database seeded successfully");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Seeding failed:", err);
  } finally {
    client.release();
    process.exit();
  }
})();
