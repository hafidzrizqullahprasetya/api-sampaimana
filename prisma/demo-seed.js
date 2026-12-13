const bcrypt = require('bcryptjs');
const { slugify } = require('../src/lib/slug');
const { DEMO_ACCOUNTS, DEMO_PASSWORD } = require('../src/lib/demoAccounts');
const dataset = require('./real-cases-demo.json');

const CATEGORIES = [
  { slug: 'korupsi', name: 'Korupsi & Pencucian Uang', color: '#b42318', icon: 'landmark' },
  { slug: 'pidana-umum', name: 'Pidana Umum', color: '#1d4ed8', icon: 'gavel' },
  { slug: 'perdata', name: 'Perdata & Gugatan Warga', color: '#b45309', icon: 'scale' },
  { slug: 'lingkungan', name: 'Lingkungan & Agraria', color: '#15803d', icon: 'trees' },
  { slug: 'ham', name: 'Hak Asasi Manusia', color: '#7e22ce', icon: 'shield' },
];

const d = (s) => new Date(`${s}T09:00:00+07:00`);

async function ensureCategories(prisma) {
  for (const c of CATEGORIES) {
    await prisma.category.upsert({ where: { slug: c.slug }, create: c, update: {} });
  }
}

async function ensureDemoAccounts(prisma) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const usersByRole = {};
  for (const acc of DEMO_ACCOUNTS) {
    const user = await prisma.user.upsert({
      where: { email: acc.email },
      create: {
        email: acc.email,
        name: acc.name,
        role: acc.role,
        passwordHash,
        emailNotifications: true,
      },
      update: {
        name: acc.name,
        role: acc.role,
        bannedAt: null,
        failedLogins: 0,
        lockedUntil: null,
        totpSecret: null,
        totpEnabledAt: null,
        totpLastStep: null,
        recoveryCodes: [],
      },
    });
    usersByRole[acc.role] = user;
  }
  return usersByRole;
}

async function seedDemoData(prisma, { reset = false } = {}) {
  await ensureCategories(prisma);
  const demoUsers = await ensureDemoAccounts(prisma);
  const admin = demoUsers.SUPER_ADMIN;
  const editor = demoUsers.EDITOR;
  const contributor = demoUsers.CONTRIBUTOR;

  if (reset) {
    const demoEmails = DEMO_ACCOUNTS.map((a) => a.email);
    await prisma.$transaction([
      prisma.notification.deleteMany({}),
      prisma.follow.deleteMany({}),
      prisma.correctionRequest.deleteMany({}),
      prisma.caseContribution.deleteMany({}),
      prisma.caseRevision.deleteMany({}),
      prisma.source.deleteMany({}),
      prisma.article.deleteMany({}),
      prisma.caseStage.deleteMany({}),
      prisma.defendant.deleteMany({}),
      prisma.case.deleteMany({}),
      prisma.activityLog.deleteMany({}),
      prisma.jobRun.deleteMany({}),
      prisma.user.deleteMany({ where: { email: { notIn: demoEmails } } }),
    ]);
  } else if ((await prisma.case.count()) > 0) {
    return { skipped: true, cases: await prisma.case.count(), users: demoUsers };
  }

  const cats = Object.fromEntries((await prisma.category.findMany()).map((c) => [c.slug, c.id]));
  const casesBySlug = {};

  for (const item of dataset.cases) {
    const lastStage = item.stages[item.stages.length - 1];
    const slug = slugify(item.title);
    const lastDateStr = lastStage.endedAt || lastStage.startedAt;

    const createdCase = await prisma.$transaction(async (tx) => {
      const c = await tx.case.create({
        data: {
          slug,
          caseNumber: item.caseNumber,
          title: item.title,
          summary: item.summary,
          description: item.description,
          categoryId: cats[item.category],
          currentStatus: lastStage.stageType,
          institution: item.institution,
          court: item.court,
          region: item.region,
          filedAt: d(item.stages[0].startedAt),
          lastActivityAt: d(lastDateStr),
          createdAt: d(item.stages[0].startedAt),
          defendants: {
            create: item.defendants.map((def) => ({
              name: def.name,
              role: def.role,
              slug: slugify(def.name) || 'pihak',
            })),
          },
        },
      });

      for (const [idx, st] of item.stages.entries()) {
        const isLast = idx === item.stages.length - 1;
        const stage = await tx.caseStage.create({
          data: {
            caseId: c.id,
            stageType: st.stageType,
            status: isLast ? 'AKTIF' : 'SELESAI',
            title: st.title,
            summary: st.content.slice(0, 180),
            startedAt: d(st.startedAt),
            endedAt: st.endedAt ? d(st.endedAt) : null,
            dueAt: st.dueAt ? d(st.dueAt) : null,
            createdById: idx % 2 === 0 ? admin.id : editor.id,
          },
        });

        await tx.article.create({
          data: {
            title: st.title,
            content: st.content,
            stageId: stage.id,
            authorId: idx % 2 === 0 ? admin.id : editor.id,
            publishedAt: d(st.startedAt),
          },
        });

        for (const src of st.sources || []) {
          await tx.source.create({
            data: {
              caseId: c.id,
              stageId: stage.id,
              title: src.title,
              url: src.url,
              publisher: src.publisher || null,
              type: src.type || 'MEDIA',
              publishedAt: src.publishedAt ? d(src.publishedAt) : null,
              isVerified: Boolean(src.isVerified),
              verifiedById: src.isVerified ? editor.id : null,
              verifiedAt: src.isVerified ? d(src.publishedAt || st.startedAt) : null,
            },
          });
        }

        await tx.caseRevision.create({
          data: {
            caseId: c.id,
            userId: idx % 2 === 0 ? admin.id : editor.id,
            action: idx === 0 ? 'CASE_CREATED' : 'STATUS_CHANGED',
            summary: idx === 0 ? `Kasus mulai dipantau pada tahap ${st.title}` : `Memasuki tahap: ${st.title}`,
            reason: srcReason(st),
            createdAt: d(st.startedAt),
          },
        });
      }

      return c;
    });

    casesBySlug[slug] = createdCase;
  }

  const findCase = (keyword) => {
    const key = Object.keys(casesBySlug).find((s) => s.includes(keyword));
    return key ? casesBySlug[key] : Object.values(casesBySlug)[0];
  };

  const cHaji = findCase('kuota-haji');
  const cTelkom = findCase('telkom');
  const cPertamina = findCase('pertamina');
  const cTimah = findCase('timah');
  const cTannur = findCase('ronald-tannur');
  const cMbg = findCase('motor-listrik');
  const cNikel = findCase('nikel');

  // Realistic contributions (2 PENDING for moderation queue + 1 APPROVED for contributor history)
  if (cHaji && cTelkom && cPertamina) {
    await prisma.caseContribution.createMany({
      data: [
        {
          caseId: cHaji.id,
          userId: contributor.id,
          description:
            'Jadwal pembacaan vonis terdakwa Yaqut Cholil Qoumas di Pengadilan Tipikor Jakarta Pusat telah ditetapkan pada Selasa, 22 Desember 2026 setelah seluruh rangkaian duplik selesai.',
          proposedStage: 'PERSIDANGAN',
          status: 'PENDING',
          proofLinks: [
            'https://nasional.kompas.com/read/2026/12/11/17281111/vonis-untuk-yaqut-cholil-qoumas-akan-diketok-pada-22-desember-2026',
            'https://news.detik.com/berita/d-8793972/sidang-vonis-eks-menag-yaqut-digelar-22-desember',
          ],
          proofFiles: [],
          createdAt: d('2026-12-12'),
        },
        {
          caseId: cTelkom.id,
          userId: contributor.id,
          description:
            'KPK merilis perkembangan penyidikan dugaan korupsi terkait dana siap pakai BNPB dan pendalaman aliran dana pasca-OTT, serta konfirmasi masa penahanan 20 hari pertama tersangka pengadaan fiktif PT Telkom Group hingga 19 Desember 2026.',
          proposedStage: 'PENYIDIKAN',
          status: 'PENDING',
          proofLinks: [
            'https://www.kpk.go.id/id/ruang-informasi/berita/kpk-tahan-tersangka-pengadaan-fiktif-di-pt-telkom-group-kerugian-keuangan-negara-rp3336-miliar',
          ],
          proofFiles: [],
          createdAt: d('2026-12-11'),
        },
        {
          caseId: cPertamina.id,
          userId: contributor.id,
          description:
            'Mahkamah Agung resmi menolak kasasi JPU dan terdakwa Riva Siahaan pada 1 Oktober 2026 sehingga putusan banding 7 tahun penjara berkekuatan hukum tetap.',
          proposedStage: 'PUTUSAN',
          status: 'APPROVED',
          proofLinks: ['https://tirto.id/kasasi-ditolak-ma-riva-siahaan-tetap-dibui-7-tahun-hDvk'],
          proofFiles: [],
          reviewedById: editor.id,
          reviewedAt: d('2026-10-03'),
          createdAt: d('2026-10-02'),
        },
      ],
    });
  }

  // Realistic correction requests (1 OPEN + 1 RESOLVED)
  if (cTimah && cTannur) {
    await prisma.correctionRequest.createMany({
      data: [
        {
          caseId: cTimah.id,
          name: 'Dimas Prakoso',
          email: 'dimas.peneliti@contoh.id',
          relation: 'Peneliti antikorupsi',
          message:
            'Mohon tambahkan nomor perkara kasasi Mahkamah Agung (5009 K/PID.SUS/2025) secara eksplisit pada ringkasan atas perkara Harvey Moeis agar mudah dikutip peneliti.',
          status: 'OPEN',
          createdAt: d('2026-12-10'),
        },
        {
          caseId: cTannur.id,
          name: 'Larasati Dewi',
          email: 'laras.pembaca@contoh.id',
          relation: 'Pembaca publik',
          message:
            'Tanggal eksekusi penangkapan Gregorius Ronald Tannur oleh Kejaksaan adalah 27 Oktober 2024, lima hari setelah putusan kasasi MA.',
          status: 'RESOLVED',
          response: 'Terima kasih atas koreksinya. Tanggal eksekusi 27 Oktober 2024 sudah dipastikan dan dicantumkan pada catatan tahap Putusan.',
          handledById: editor.id,
          handledAt: d('2026-11-18'),
          createdAt: d('2026-11-17'),
        },
      ],
    });
  }

  // Follows for demo users
  const contributorFollows = [cHaji, cPertamina, cTimah, cTelkom].filter(Boolean);
  for (const c of contributorFollows) {
    await prisma.follow.upsert({
      where: { userId_caseId: { userId: contributor.id, caseId: c.id } },
      create: { userId: contributor.id, caseId: c.id },
      update: {},
    });
  }
  const editorFollows = [cMbg, cNikel].filter(Boolean);
  for (const c of editorFollows) {
    await prisma.follow.upsert({
      where: { userId_caseId: { userId: editor.id, caseId: c.id } },
      create: { userId: editor.id, caseId: c.id },
      update: {},
    });
  }

  // Notifications for demo contributor (3 unread so header badge lights up)
  if (cHaji && cPertamina && cTelkom && cTimah) {
    await prisma.notification.createMany({
      data: [
        {
          userId: contributor.id,
          caseId: cHaji.id,
          type: 'STAGE_UPDATE',
          title: 'Jadwal vonis Kuota Haji ditetapkan',
          body: 'Majelis hakim Pengadilan Tipikor Jakarta Pusat menjadwalkan pembacaan vonis pada 22 Desember 2026.',
          link: `/kasus/${cHaji.slug}`,
          createdAt: d('2026-12-12'),
        },
        {
          userId: contributor.id,
          caseId: cTelkom.id,
          type: 'STATUS_CHANGE',
          title: 'Penahanan 3 tersangka PT Telkom Group',
          body: 'KPK resmi menahan tiga tersangka kasus pengadaan fiktif Rp333,6 miliar untuk 20 hari pertama.',
          link: `/kasus/${cTelkom.slug}`,
          createdAt: d('2026-12-01'),
        },
        {
          userId: contributor.id,
          caseId: cPertamina.id,
          type: 'CONTRIBUTION_REVIEWED',
          title: 'Kontribusi Anda disetujui redaksi',
          body: 'Tautan sumber putusan kasasi Riva Siahaan telah diverifikasi dan ditambahkan ke linimasa.',
          link: `/kasus/${cPertamina.slug}`,
          createdAt: d('2026-10-03'),
        },
        {
          userId: contributor.id,
          caseId: cTimah.id,
          type: 'ARTICLE_PUBLISHED',
          title: 'Putusan kasasi perkara Timah inkrah',
          body: 'MA menolak kasasi Harvey Moeis; pidana 20 tahun penjara berkekuatan hukum tetap.',
          link: `/kasus/${cTimah.slug}`,
          readAt: d('2026-09-01'),
          createdAt: d('2025-07-02'),
        },
      ],
    });
  }

  // Activity logs for /redaksi/log
  await prisma.activityLog.createMany({
    data: [
      {
        userId: admin.id,
        action: 'SEED_DEMO',
        entity: 'System',
        metadata: { cases: dataset.cases.length, mode: 'demo' },
        createdAt: d('2026-12-12'),
      },
      {
        userId: editor.id,
        action: 'VERIFY_SOURCE',
        entity: 'Case',
        entityId: cHaji?.id || null,
        metadata: { publisher: 'Kompas.com', caseSlug: cHaji?.slug },
        createdAt: d('2026-12-11'),
      },
      {
        userId: editor.id,
        action: 'APPROVE_CONTRIBUTION',
        entity: 'CaseContribution',
        entityId: cPertamina?.id || null,
        metadata: { contributor: contributor.email },
        createdAt: d('2026-10-03'),
      },
      {
        userId: editor.id,
        action: 'RESOLVE_CORRECTION',
        entity: 'CorrectionRequest',
        entityId: cTannur?.id || null,
        metadata: { caseSlug: cTannur?.slug },
        createdAt: d('2026-11-18'),
      },
    ],
  });

  return { skipped: false, cases: dataset.cases.length, users: demoUsers };
}

function srcReason(stage) {
  const first = stage.sources?.[0];
  return first ? `Berdasarkan sumber ${first.publisher || 'terverifikasi'}: ${first.title}` : null;
}

module.exports = { CATEGORIES, ensureCategories, ensureDemoAccounts, seedDemoData };
