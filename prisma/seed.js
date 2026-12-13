/**
 * Idempotent seed. Never deletes data.
 *
 *  - Always: ensures the base categories exist.
 *  - SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD: creates that super admin if no
 *    super admin exists yet (password must be >= 12 characters).
 *  - DEMO_MODE=true or SEED_DEMO=true: ensures demo personas and inserts the
 *    real-news demo dataset when the cases table is empty.
 */
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { ensureCategories, seedDemoData } = require('./demo-seed');

const prisma = new PrismaClient();

async function ensureAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const existing = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (existing) return existing;
  if (!email || !password) {
    console.warn('Belum ada SUPER_ADMIN. Set SEED_ADMIN_EMAIL dan SEED_ADMIN_PASSWORD lalu jalankan seed lagi.');
    return null;
  }
  if (password.length < 12) throw new Error('SEED_ADMIN_PASSWORD minimal 12 karakter.');
  const admin = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name: process.env.SEED_ADMIN_NAME || 'Redaksi',
      role: 'SUPER_ADMIN',
      passwordHash: await bcrypt.hash(password, 12),
    },
    update: { role: 'SUPER_ADMIN' },
  });
  console.log(`SUPER_ADMIN siap: ${email}`);
  return admin;
}

async function main() {
  await ensureCategories(prisma);
  if (process.env.DEMO_MODE === 'true' || process.env.SEED_DEMO === 'true') {
    const res = await seedDemoData(prisma, { reset: false });
    console.log(res.skipped ? `Demo dilewati (${res.cases} kasus sudah ada).` : `Demo siap: ${res.cases} kasus nyata dimuat.`);
  } else {
    await ensureAdmin();
  }
  console.log('Seed selesai.');
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
