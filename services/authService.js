const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");
const config = require("../config");

const SALT_ROUNDS = 12;
const EMAIL_PROVIDER = "email";
const GOOGLE_PROVIDER = "google";

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function findUserByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, email, password_hash, name, created_at, updated_at FROM users WHERE email = $1`,
    [email.toLowerCase()]
  );
  return rows[0] || null;
}

async function findUserById(id) {
  const { rows } = await pool.query(
    `SELECT id, email, name, created_at, updated_at FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function signupWithEmail({ email, password, name }) {
  const normalized = email.trim().toLowerCase();
  const existing = await findUserByEmail(normalized);
  if (existing) {
    const err = new Error("Email already registered");
    err.code = "EMAIL_IN_USE";
    throw err;
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const userRes = await client.query(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, name, created_at, updated_at`,
      [normalized, password_hash, name?.trim() || null]
    );
    const user = userRes.rows[0];
    await client.query(
      `INSERT INTO auth_providers (user_id, provider, provider_user_id)
       VALUES ($1, $2, $3)`,
      [user.id, EMAIL_PROVIDER, normalized]
    );
    await client.query("COMMIT");
    return { user, token: signToken(user) };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

async function loginWithEmail({ email, password }) {
  const normalized = email.trim().toLowerCase();
  const user = await findUserByEmail(normalized);
  if (!user || !user.password_hash) {
    const err = new Error("Invalid email or password");
    err.code = "INVALID_CREDENTIALS";
    throw err;
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    const err = new Error("Invalid email or password");
    err.code = "INVALID_CREDENTIALS";
    throw err;
  }
  delete user.password_hash;
  return { user, token: signToken(user) };
}

async function upsertGoogleUser({ googleSub, email, name }) {
  const normalizedEmail = email.trim().toLowerCase();
  const displayName = name?.trim() || null;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const linked = await client.query(
      `SELECT user_id FROM auth_providers WHERE provider = $1 AND provider_user_id = $2 FOR UPDATE`,
      [GOOGLE_PROVIDER, googleSub]
    );

    let userId = linked.rows[0]?.user_id;

    if (userId) {
      await client.query(
        `UPDATE users SET name = COALESCE($2, name), updated_at = now() WHERE id = $1`,
        [userId, displayName]
      );
      const { rows } = await client.query(
        `SELECT id, email, name, created_at, updated_at FROM users WHERE id = $1`,
        [userId]
      );
      await client.query("COMMIT");
      return { user: rows[0], token: signToken(rows[0]) };
    }

    const existingUser = await client.query(
      `SELECT id FROM users WHERE email = $1 FOR UPDATE`,
      [normalizedEmail]
    );

    if (existingUser.rows[0]) {
      userId = existingUser.rows[0].id;
      const ins = await client.query(
        `INSERT INTO auth_providers (user_id, provider, provider_user_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (provider, provider_user_id) DO NOTHING
         RETURNING user_id`,
        [userId, GOOGLE_PROVIDER, googleSub]
      );
      if (!ins.rows[0]) {
        const again = await client.query(
          `SELECT user_id FROM auth_providers WHERE provider = $1 AND provider_user_id = $2`,
          [GOOGLE_PROVIDER, googleSub]
        );
        userId = again.rows[0].user_id;
      }
      await client.query(
        `UPDATE users SET name = COALESCE($2, users.name), updated_at = now() WHERE id = $1`,
        [userId, displayName]
      );
    } else {
      const insUser = await client.query(
        `INSERT INTO users (email, password_hash, name)
         VALUES ($1, NULL, $2)
         RETURNING id`,
        [normalizedEmail, displayName]
      );
      userId = insUser.rows[0].id;
      await client.query(
        `INSERT INTO auth_providers (user_id, provider, provider_user_id)
         VALUES ($1, $2, $3)`,
        [userId, GOOGLE_PROVIDER, googleSub]
      );
    }

    const { rows } = await client.query(
      `SELECT id, email, name, created_at, updated_at FROM users WHERE id = $1`,
      [userId]
    );
    await client.query("COMMIT");
    const user = rows[0];
    return { user, token: signToken(user) };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

module.exports = {
  signToken,
  findUserById,
  signupWithEmail,
  loginWithEmail,
  upsertGoogleUser,
  verifyToken,
  EMAIL_PROVIDER,
  GOOGLE_PROVIDER,
};
