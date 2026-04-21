require("dotenv").config();
const { pool } = require("./db");
const bcrypt = require("bcryptjs");
const logger = require("../utils/logger");

async function seed() {
  const client = await pool.connect();
  logger.info("Seeding database...");

  try {
    await client.query("BEGIN");

    // ── Admin ──
    const adminHash = await bcrypt.hash("admin123", 12);
    const adminRes = await client.query(
      `
      INSERT INTO users (name, email, password, phone, role)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id
    `,
      [
        "Dr. Admin Khan",
        "admin@wellnessclinic.com",
        adminHash,
        "+92 300 000 0001",
        "ADMIN",
      ],
    );

    // ── Patient demo ──
    const patientHash = await bcrypt.hash("patient123", 12);
    await client.query(
      `
      INSERT INTO users (name, email, password, phone, role, blood_group)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO NOTHING
    `,
      [
        "Aisha Malik",
        "patient@wellnessclinic.com",
        patientHash,
        "+92 300 000 0002",
        "PATIENT",
        "B+",
      ],
    );

    // ── Services ──
    const services = [
      [
        "general-wellness",
        "General Wellness",
        "Your Foundation of Health",
        "Comprehensive health checkups and personalized wellness plans.",
        "🌿",
        "#7D9B76",
        "60–90 min",
        3000,
        6000,
      ],
      [
        "mental-health",
        "Mental Health",
        "Nurturing Mind & Soul",
        "Professional counseling, therapy and mindfulness programs.",
        "🧠",
        "#C9896A",
        "50–60 min",
        4000,
        8000,
      ],
      [
        "nutrition",
        "Nutrition & Diet",
        "Nourish From Within",
        "Science-backed nutrition planning for your unique body.",
        "🥗",
        "#7D9B76",
        "45–60 min",
        2500,
        5000,
      ],
      [
        "physical-therapy",
        "Physical Therapy",
        "Restore Movement & Strength",
        "Expert rehabilitation and pain management therapy.",
        "💪",
        "#C9896A",
        "45–75 min",
        3500,
        7000,
      ],
      [
        "skin-aesthetics",
        "Skin & Aesthetics",
        "Radiance Redefined",
        "Medical-grade skincare and aesthetic procedures.",
        "✨",
        "#7D9B76",
        "60–120 min",
        5000,
        15000,
      ],
      [
        "cardiology",
        "Cardiology",
        "Heart Health First",
        "Comprehensive cardiac care and preventive cardiology.",
        "🫀",
        "#C9896A",
        "60–90 min",
        4000,
        10000,
      ],
    ];

    const serviceIds = {};
    for (const s of services) {
      const res = await client.query(
        `
        INSERT INTO services (slug, name, tagline, description, icon, color, duration, price_min, price_max)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
        RETURNING id, slug
      `,
        s,
      );
      serviceIds[res.rows[0].slug] = res.rows[0].id;
    }

    // ── Doctors ──
    const doctors = [
      {
        name: "Dr. Sarah Khan",
        email: "sarah@wellnessclinic.com",
        specialty: "General Wellness",
        qual: "MBBS, FCPS",
        exp: 12,
        fee: 3000,
      },
      {
        name: "Dr. Ahmed Raza",
        email: "ahmed@wellnessclinic.com",
        specialty: "Mental Health",
        qual: "MBBS, MRCPsych",
        exp: 9,
        fee: 4000,
      },
      {
        name: "Dr. Fatima Ali",
        email: "fatima@wellnessclinic.com",
        specialty: "Nutrition",
        qual: "BSc Nutrition, MSc",
        exp: 7,
        fee: 2500,
      },
      {
        name: "Dr. Omar Sheikh",
        email: "omar@wellnessclinic.com",
        specialty: "Physical Therapy",
        qual: "DPT, MSPT",
        exp: 15,
        fee: 3500,
      },
      {
        name: "Dr. Zara Malik",
        email: "zara@wellnessclinic.com",
        specialty: "Skin & Aesthetics",
        qual: "MBBS, DDVL",
        exp: 8,
        fee: 5000,
      },
      {
        name: "Dr. Hassan Q.",
        email: "hassan@wellnessclinic.com",
        specialty: "Cardiology",
        qual: "MBBS, FACC",
        exp: 18,
        fee: 6000,
      },
    ];

    const doctorHash = await bcrypt.hash("doctor123", 12);
    const doctorIds = {};

    for (const d of doctors) {
      const userRes = await client.query(
        `
        INSERT INTO users (name, email, password, phone, role)
        VALUES ($1, $2, $3, $4, 'DOCTOR')
        ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
        RETURNING id
      `,
        [
          d.name,
          d.email,
          doctorHash,
          "+92 300 000 00" + Math.floor(Math.random() * 90 + 10),
        ],
      );

      const userId = userRes.rows[0].id;

      const docRes = await client.query(
        `
        INSERT INTO doctors (user_id, specialty, qualification, experience_years, consultation_fee, rating, total_reviews, is_available)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (user_id) DO UPDATE SET specialty = EXCLUDED.specialty
        RETURNING id
      `,
        [
          userId,
          d.specialty,
          d.qual,
          d.exp,
          d.fee,
          4.5 + Math.random() * 0.5,
          Math.floor(Math.random() * 50 + 10),
          true,
        ],
      );

      doctorIds[d.email] = docRes.rows[0].id;

      // Default schedule Mon-Fri
      for (let day = 1; day <= 5; day++) {
        await client.query(
          `
          INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration, is_available)
          VALUES ($1, $2, '09:00', '17:00', 30, true)
          ON CONFLICT (doctor_id, day_of_week) DO NOTHING
        `,
          [docRes.rows[0].id, day],
        );
      }
    }

    // ── Sample appointment ──
    const patientRow = await client.query(
      `SELECT id FROM users WHERE email = $1`,
      ["patient@wellnessclinic.com"],
    );
    const sarahId = doctorIds["sarah@wellnessclinic.com"];
    const svcId = serviceIds["general-wellness"];

    if (patientRow.rows[0] && sarahId && svcId) {
      await client.query(
        `
        INSERT INTO appointments (patient_id, doctor_id, service_id, date, time_slot, status, confirmation_code)
        VALUES ($1, $2, $3, $4, $5, 'CONFIRMED', $6)
        ON CONFLICT (confirmation_code) DO NOTHING
      `,
        [
          patientRow.rows[0].id,
          sarahId,
          svcId,
          "2026-04-20",
          "10:00 AM",
          "WCTEST01",
        ],
      );
    }

    await client.query("COMMIT");
    logger.success("Database seeded successfully!");
    logger.info("Admin:   admin@wellnessclinic.com   / admin123");
    logger.info("Patient: patient@wellnessclinic.com / patient123");
    logger.info("Doctor:  sarah@wellnessclinic.com   / doctor123");
  } catch (err) {
    await client.query("ROLLBACK");
    logger.error("Seed failed:", err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
