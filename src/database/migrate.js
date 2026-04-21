require("dotenv").config();
const { pool } = require("./db");
const logger = require("../utils/logger");

const SQL = `
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name             VARCHAR(100) NOT NULL,
  email            VARCHAR(150) UNIQUE NOT NULL,
  password         VARCHAR(255) NOT NULL,
  phone            VARCHAR(20),
  role             VARCHAR(20)  NOT NULL DEFAULT 'PATIENT'
                     CHECK (role IN ('PATIENT','DOCTOR','ADMIN')),
  date_of_birth    DATE,
  blood_group      VARCHAR(5),
  allergies        TEXT,
  emergency_contact VARCHAR(100),
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctors (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID          UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  specialty        VARCHAR(100)  NOT NULL,
  qualification    VARCHAR(255)  NOT NULL,
  experience_years INTEGER       NOT NULL DEFAULT 0,
  consultation_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  bio              TEXT,
  photo_url        VARCHAR(500),
  rating           DECIMAL(3,2)  NOT NULL DEFAULT 0,
  total_reviews    INTEGER       NOT NULL DEFAULT 0,
  is_available     BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctor_schedules (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id     UUID        NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  day_of_week   INTEGER     NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time    VARCHAR(5)  NOT NULL,
  end_time      VARCHAR(5)  NOT NULL,
  slot_duration INTEGER     NOT NULL DEFAULT 30,
  is_available  BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(doctor_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS services (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        VARCHAR(100)  UNIQUE NOT NULL,
  name        VARCHAR(100)  NOT NULL,
  tagline     VARCHAR(200),
  description TEXT          NOT NULL,
  long_desc   TEXT,
  icon        VARCHAR(10),
  color       VARCHAR(20),
  duration    VARCHAR(50),
  price_min   DECIMAL(10,2),
  price_max   DECIMAL(10,2),
  is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id        UUID        NOT NULL REFERENCES users(id),
  doctor_id         UUID        NOT NULL REFERENCES doctors(id),
  service_id        UUID        NOT NULL REFERENCES services(id),
  date              DATE        NOT NULL,
  time_slot         VARCHAR(15) NOT NULL,
  status            VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                      CHECK (status IN ('PENDING','CONFIRMED','COMPLETED','CANCELLED','RESCHEDULED')),
  symptoms          TEXT,
  notes             TEXT,
  confirmation_code VARCHAR(20) UNIQUE NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     UUID        NOT NULL REFERENCES users(id),
  doctor_id      UUID        NOT NULL REFERENCES doctors(id),
  appointment_id UUID        UNIQUE NOT NULL REFERENCES appointments(id),
  rating         INTEGER     NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment        TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_resets (
  id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID         UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ  NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contacts (
  id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL,
  phone      VARCHAR(20),
  subject    VARCHAR(200) NOT NULL,
  message    TEXT         NOT NULL,
  is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_verifications (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  otp        VARCHAR(6)  NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  verified   BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor  ON appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date    ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_appointments_status  ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_doctors_specialty    ON doctors(specialty);
CREATE INDEX IF NOT EXISTS idx_users_email          ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role           ON users(role);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='trg_users_updated') THEN
    CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='trg_doctors_updated') THEN
    CREATE TRIGGER trg_doctors_updated BEFORE UPDATE ON doctors FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='trg_apts_updated') THEN
    CREATE TRIGGER trg_apts_updated BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
END $$;
`;

async function migrate() {
  logger.info("Running migrations on Neon...");
  const client = await pool.connect();
  try {
    await client.query(SQL);
    logger.success("All tables created!");
  } catch (err) {
    logger.error("Migration failed:", err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
