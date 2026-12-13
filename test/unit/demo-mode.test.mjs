import { describe, it, expect } from 'vitest';
import env from '../../src/config/env.js';
import demoAccounts from '../../src/lib/demoAccounts.js';
import { buildTrends } from '../../src/lib/durations.js';
import { slugify } from '../../src/lib/slug.js';
import dataset from '../../prisma/real-cases-demo.json' with { type: 'json' };

const { parseEnv } = env;
const { DEMO_ACCOUNTS, PUBLIC_DEMO_ACCOUNTS, findDemoAccount } = demoAccounts;
const base = { DATABASE_URL: 'postgresql://x', JWT_SECRET: 'a'.repeat(32) };

describe('demo mode config and accounts', () => {
  it('defaults DEMO_MODE to false and parses true explicitly', () => {
    expect(parseEnv(base).env.DEMO_MODE).toBe(false);
    expect(parseEnv({ ...base, DEMO_MODE: 'true' }).env.DEMO_MODE).toBe(true);
    expect(parseEnv({ ...base, DEMO_MODE: 'false' }).env.DEMO_MODE).toBe(false);
  });

  it('defines all four roles and never leaks passwords in public metadata', () => {
    expect(DEMO_ACCOUNTS.map((a) => a.role)).toEqual(['SUPER_ADMIN', 'EDITOR', 'VIEWER', 'CONTRIBUTOR']);
    for (const acc of PUBLIC_DEMO_ACCOUNTS) {
      expect(acc).not.toHaveProperty('password');
      expect(acc.email).toMatch(/@demo\.sampaimana\.id$/);
    }
  });

  it('finds demo accounts by role or email and rejects unknown accounts', () => {
    expect(findDemoAccount({ role: 'EDITOR' })?.email).toBe('editor@demo.sampaimana.id');
    expect(findDemoAccount({ email: 'ADMIN@demo.sampaimana.id' })?.role).toBe('SUPER_ADMIN');
    expect(findDemoAccount({ email: 'random@example.com' })).toBeNull();
    expect(findDemoAccount({})).toBeNull();
  });
});

describe('real-cases-demo.json dataset integrity', () => {
  it('covers all 5 statuses and all 5 categories with unique slugs and case numbers', () => {
    const slugs = new Set();
    const numbers = new Set();
    const statuses = new Set();
    const categories = new Set();

    for (const c of dataset.cases) {
      const slug = slugify(c.title);
      expect(slugs.has(slug), `duplicate slug: ${slug}`).toBe(false);
      expect(numbers.has(c.caseNumber), `duplicate caseNumber: ${c.caseNumber}`).toBe(false);
      slugs.add(slug);
      numbers.add(c.caseNumber);
      categories.add(c.category);
      expect(c.stages.length).toBeGreaterThan(0);
      statuses.add(c.stages[c.stages.length - 1].stageType);

      for (const st of c.stages) {
        for (const src of st.sources || []) {
          expect(src.url).toMatch(/^https:\/\//);
          expect(src.url).not.toContain('vertexaisearch');
        }
      }
    }

    expect([...statuses].sort()).toEqual(['PELAPORAN', 'PENUNTUTAN', 'PENYIDIKAN', 'PERSIDANGAN', 'PUTUSAN']);
    expect([...categories].sort()).toEqual(['ham', 'korupsi', 'lingkungan', 'perdata', 'pidana-umum']);
  });

  it('produces ranked institution trends with verified PENYIDIKAN and PUTUSAN stages', () => {
    const rows = dataset.cases.map((c) => ({
      institution: c.institution,
      court: c.court,
      region: c.region,
      currentStatus: c.stages[c.stages.length - 1].stageType,
      category: { name: c.category, slug: c.category },
      stages: c.stages.map((s) => ({
        stageType: s.stageType,
        startedAt: s.startedAt,
        endedAt: s.endedAt,
        verified: (s.sources || []).some((src) => src.isVerified),
      })),
    }));

    const trends = buildTrends(rows, 'institution');
    const ranked = trends.groups.filter((g) => !g.lowSample && g.samples >= trends.minSamples);
    expect(trends.coverage.measuredCases).toBeGreaterThanOrEqual(9);
    expect(ranked.length).toBeGreaterThanOrEqual(3);
  });
});
