const { query } = require("../database/db");

const generateTimeSlots = (start, end, duration) => {
  const slots = [];
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let cur = sh * 60 + sm;
  const fin = eh * 60 + em;
  while (cur + duration <= fin) {
    const h = Math.floor(cur / 60),
      m = cur % 60;
    const p = h >= 12 ? "PM" : "AM",
      dh = h > 12 ? h - 12 : h === 0 ? 12 : h;
    slots.push(`${dh}:${String(m).padStart(2, "0")} ${p}`);
    cur += duration;
  }
  return slots;
};

const getAvailableSlots = async (doctorId, dateStr) => {
  const date = new Date(dateStr);
  const day = date.getDay();

  const schRes = await query(
    `SELECT * FROM doctor_schedules WHERE doctor_id=$1 AND day_of_week=$2`,
    [doctorId, day],
  );
  if (!schRes.rows[0] || !schRes.rows[0].is_available) return [];

  const sch = schRes.rows[0];
  const all = generateTimeSlots(
    sch.start_time,
    sch.end_time,
    sch.slot_duration,
  );

  const bookedRes = await query(
    `SELECT time_slot FROM appointments WHERE doctor_id=$1 AND date=$2 AND status IN ('PENDING','CONFIRMED')`,
    [doctorId, dateStr],
  );
  const booked = new Set(bookedRes.rows.map((r) => r.time_slot));
  return all.map((t) => ({ time: t, available: !booked.has(t) }));
};

module.exports = { getAvailableSlots };
