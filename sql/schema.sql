-- Run this in Supabase SQL Editor (or any Postgres client) before starting the app.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT,
  name VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL,
  provider_user_id VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT auth_providers_provider_user_unique UNIQUE (provider, provider_user_id)
);

CREATE INDEX IF NOT EXISTS idx_auth_providers_user_id ON auth_providers(user_id);

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  topic VARCHAR,
  difficulty VARCHAR, 
  source VARCHAR,  
  source_url TEXT,
  created_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS current_question (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id),
  assigned_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic);
CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_source ON questions(source);
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON questions(created_at);
CREATE INDEX IF NOT EXISTS idx_current_question_question_id ON current_question(question_id);
CREATE INDEX IF NOT EXISTS idx_current_question_assigned_at ON current_question(assigned_at);

CREATE TABLE IF NOT EXISTS user_question_state (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  times_seen INT DEFAULT 0,
  last_seen_at TIMESTAMP,
  last_status VARCHAR, 
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  PRIMARY KEY (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_user_question_state_user_id ON user_question_state(user_id);
CREATE INDEX IF NOT EXISTS idx_user_question_state_question_id ON user_question_state(question_id);
CREATE INDEX IF NOT EXISTS idx_user_question_state_last_status ON user_question_state(last_status);
