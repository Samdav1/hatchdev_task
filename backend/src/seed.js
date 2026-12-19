// Seed fixtures: a demo account, sample employees, and two weeks of attendance.
// Usage: npm run seed  (idempotent — safe to run more than once)
import bcrypt from "bcryptjs";
import { sequelize } from "./db.js";
import { AttendanceRecord, Employee, User } from "./models.js";

const DEMO_NAME = process.env.SEED_NAME || "Demo User";
const DEMO_EMAIL = (process.env.SEED_EMAIL || "demo@example.com").toLowerCase();
const DEMO_PASSWORD = process.env.SEED_PASSWORD || "demo1234";

const EMPLOYEE_NAMES = [
  "Alice Johnson",
  "Bob Smith",
  "Carla Diaz",
  "David Lee",
  "Emma Wilson",
  "Frank Okafor",
];
const STATUSES = ["present", "present", "present", "present", "late", "absent"];

function localDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

async function seed() {
  await sequelize.sync();

  let user = await User.findOne({ where: { email: DEMO_EMAIL } });
  if (!user) {
    user = await User.create({
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
    });
    console.log(`Created demo user ${DEMO_EMAIL}`);
  } else {
    console.log(`Demo user ${DEMO_EMAIL} already exists`);
  }

  let employees = await Employee.findAll({ order: [["createdAt", "ASC"]] });
  if (employees.length === 0) {
    employees = [];
    for (const name of EMPLOYEE_NAMES) {
      employees.push(await Employee.create({ name }));
    }
    console.log(`Created ${employees.length} employees`);
  } else {
    console.log(`Employees already exist (${employees.length}) — skipping`);
  }

  let created = 0;
  for (let daysAgo = 1; daysAgo <= 14; daysAgo++) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    if (d.getDay() === 0 || d.getDay() === 6) continue; // skip weekends
    const date = localDate(daysAgo);

    for (const [index, employee] of employees.entries()) {
      const existing = await AttendanceRecord.findOne({
        where: { employeeId: employee.id, date },
      });
      if (existing) continue;
      const status = STATUSES[(index + daysAgo) % STATUSES.length];
      await AttendanceRecord.create({ employeeId: employee.id, date, status });
      created++;
    }
  }

  console.log(`Created ${created} attendance records`);
  console.log(`Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

seed()
  .then(() => sequelize.close())
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await sequelize.close().catch(() => {});
    process.exit(1);
  });
