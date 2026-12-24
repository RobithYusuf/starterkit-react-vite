import { z } from 'zod';
import { SUPER_ADMIN_ROLE, SYSTEM_ROLES, WILDCARD_PERMISSION } from '@/config/permissions';
import { readJson, writeJson } from '@/lib/storage';
import { ACCENTS, type GeneralSettings, type MailSettings, type NotificationSettings } from '@/types';

/**
 * A tiny database in localStorage, so the starter kit is fully usable without a
 * backend. Demo data only: anyone with this browser can read and change it.
 */
const STORAGE_KEY = 'starterkit:demo-db:v1';

const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  avatar_url: z.string().nullable(),
  role: z.string(),
  status: z.enum(['active', 'inactive']),
  company: z.string().nullable(),
  job_title: z.string().nullable(),
  address: z.string().nullable(),
  created_at: z.string().nullable(),
});

const roleSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  permissions: z.array(z.string()),
  is_system: z.boolean(),
});

const dbSchema = z.object({
  users: z.array(userSchema),
  roles: z.array(roleSchema),
  settings: z.object({
    general: z.object({
      site_name: z.string(),
      site_description: z.string().nullable(),
      site_logo: z.string().nullable(),
      site_logo_style: z.enum(['icon_name', 'icon_only']),
      accent: z.enum(ACCENTS),
      contact_email: z.string().nullable(),
      contact_phone: z.string().nullable(),
    }),
    mail: z.object({
      host: z.string().nullable(),
      port: z.number(),
      username: z.string().nullable(),
      encryption: z.enum(['none', 'tls', 'ssl']),
      from_address: z.string().nullable(),
      has_password: z.boolean(),
    }),
    notifications: z.object({
      new_user: z.boolean(),
      security_alerts: z.boolean(),
      weekly_report: z.boolean(),
    }),
  }),
});

export type DemoDb = z.infer<typeof dbSchema>;

export const DEFAULT_GENERAL_SETTINGS: GeneralSettings = {
  site_name: 'Admin Panel',
  site_description: 'Admin Panel Starterkit',
  site_logo: '',
  site_logo_style: 'icon_name',
  accent: 'sky',
  contact_email: 'admin@example.com',
  contact_phone: '',
};

const DEFAULT_MAIL_SETTINGS: MailSettings = {
  host: '',
  port: 587,
  username: '',
  encryption: 'tls',
  from_address: 'no-reply@example.com',
  has_password: false,
};

const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  new_user: true,
  security_alerts: true,
  weekly_report: false,
};

const FIRST_NAMES = ['Ayu', 'Bima', 'Citra', 'Dewi', 'Eko', 'Fajar', 'Gita', 'Hana', 'Indra', 'Joko'];
const LAST_NAMES = ['Pratama', 'Santoso', 'Wijaya', 'Lestari', 'Nugroho'];
const COMPANIES = ['Nusantara Digital', 'Karya Mandiri', 'Samudra Tech', 'Lintas Data'];
const JOB_TITLES = ['Engineer', 'Designer', 'Product Manager', 'Support Specialist', 'Analyst'];
const CITIES = ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Denpasar', 'Medan'];

const DAY = 86_400_000;

function createSeed(): DemoDb {
  const now = Date.now();
  const accounts = [
    { name: 'Admin User', email: 'admin@example.com', role: SUPER_ADMIN_ROLE },
    { name: 'Manager User', email: 'manager@example.com', role: 'admin' },
    { name: 'Editor User', email: 'editor@example.com', role: 'editor' },
    { name: 'Regular User', email: 'user@example.com', role: 'user' },
  ];
  const people = Array.from({ length: 44 }, (_, i) => {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length];
    return {
      name: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      role: i % 11 === 0 ? 'admin' : i % 5 === 0 ? 'editor' : 'user',
    };
  });

  return {
    users: [...accounts, ...people].map((person, i) => ({
      ...person,
      id: i + 1,
      phone: `+62 812 5550 ${String(1000 + i)}`,
      avatar_url: null,
      status: i >= accounts.length && i % 7 === 0 ? 'inactive' : 'active',
      company: COMPANIES[i % COMPANIES.length],
      job_title: JOB_TITLES[i % JOB_TITLES.length],
      address: `${CITIES[i % CITIES.length]}, Indonesia`,
      created_at: new Date(now - i * 3 * DAY).toISOString(),
    })),
    roles: [
      {
        id: 1,
        name: SUPER_ADMIN_ROLE,
        description: 'Full access to everything',
        permissions: [WILDCARD_PERMISSION],
        is_system: true,
      },
      {
        id: 2,
        name: 'admin',
        description: 'Manages users and settings',
        permissions: [
          'dashboard.view',
          'users.view',
          'users.create',
          'users.update',
          'users.delete',
          'roles.view',
          'settings.view',
          'settings.update',
        ],
        is_system: true,
      },
      {
        id: 3,
        name: 'user',
        description: 'Read-only access to the dashboard',
        permissions: ['dashboard.view'],
        is_system: true,
      },
      {
        id: 4,
        name: 'editor',
        description: 'Example of a custom role',
        permissions: ['dashboard.view', 'users.view', 'users.update'],
        is_system: false,
      },
    ],
    settings: {
      general: DEFAULT_GENERAL_SETTINGS,
      mail: DEFAULT_MAIL_SETTINGS,
      notifications: DEFAULT_NOTIFICATION_SETTINGS,
    },
  };
}

/** A stored database is only usable if the built-in roles and a super admin survived. */
function isUsable(db: DemoDb): boolean {
  return (
    SYSTEM_ROLES.every((name) => db.roles.some((role) => role.name === name)) &&
    db.users.some((user) => user.role === SUPER_ADMIN_ROLE && user.status === 'active')
  );
}

export function readDemoDb(): DemoDb {
  const stored = readJson(localStorage, STORAGE_KEY, dbSchema);
  if (stored && isUsable(stored)) return stored;
  const seed = createSeed();
  writeJson(localStorage, STORAGE_KEY, seed);
  return seed;
}

/** Applies `mutate` to a fresh copy and saves it. Nothing is saved if it throws. */
export function updateDemoDb<T>(mutate: (db: DemoDb) => T): T {
  const db = structuredClone(readDemoDb());
  const result = mutate(db);
  if (!writeJson(localStorage, STORAGE_KEY, db)) {
    throw new Error('Browser storage is full or blocked, the change was not saved.');
  }
  return result;
}

export function resetDemoDb(): void {
  localStorage.removeItem(STORAGE_KEY);
}
