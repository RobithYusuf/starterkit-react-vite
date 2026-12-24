import type {
  BaseKey,
  BaseRecord,
  CrudFilters,
  CrudSorting,
  DataProvider,
  HttpError,
} from '@refinedev/core';
import { coversPermissions, SUPER_ADMIN_ROLE, WILDCARD_PERMISSION } from '@/config/permissions';
import { readDemoDb, updateDemoDb, type DemoDb } from '@/lib/demo-db';
import { authProvider } from '@/providers/auth';
import type { Identity, MailSettingsInput, Role, RoleInput, SettingsMap, User, UserInput } from '@/types';

type FieldErrors = Record<string, string>;

/** Mimics the latency of a real API so loading states stay visible. */
const LATENCY = import.meta.env.MODE === 'test' ? 0 : 250;
const delay = () => new Promise((resolve) => setTimeout(resolve, LATENCY));

const httpError = (statusCode: number, message: string, errors?: FieldErrors): HttpError => ({
  statusCode,
  message,
  errors,
});

const nextId = (rows: { id: number }[]) => Math.max(0, ...rows.map((row) => row.id)) + 1;

function toRole(db: DemoDb, role: DemoDb['roles'][number]): Role {
  return { ...role, users_count: db.users.filter((user) => user.role === role.name).length };
}

function findOrFail<T extends { id: number }>(rows: T[], id: BaseKey, label: string): T {
  const row = rows.find((item) => item.id === Number(id));
  if (!row) throw httpError(404, `${label} not found.`);
  return row;
}

/* ------------------------------------------------------------------ rules */
// The same rules belong in your backend. They live here so the demo behaves
// like the real thing, including its error messages.

const permissionsOf = (db: DemoDb, roleName: string | undefined) =>
  db.roles.find((role) => role.name === roleName)?.permissions ?? [];

/** The signed-in user. Not read from the demo session, because sign-in can be real. */
interface Actor {
  id: number | undefined;
  permissions: string[];
}

async function getActor(): Promise<Actor> {
  const [me, permissions] = await Promise.all([
    authProvider.getIdentity?.(),
    authProvider.getPermissions?.(),
  ]);
  return { id: (me as Identity | null)?.id, permissions: (permissions ?? []) as string[] };
}

/**
 * Prevents privilege escalation. Without this, anyone who may edit users could
 * set the password of an administrator, or give themselves a stronger role.
 */
function assertMayManage(db: DemoDb, actor: Actor, ...roles: (string | undefined)[]): void {
  if (!roles.every((role) => coversPermissions(actor.permissions, permissionsOf(db, role)))) {
    throw httpError(403, 'You cannot manage users with more permissions than you have.');
  }
}

function assertMayGrant(actor: Actor, ...permissions: (readonly string[] | undefined)[]): void {
  if (!permissions.every((list) => coversPermissions(actor.permissions, list ?? []))) {
    throw httpError(403, 'You cannot manage permissions that you do not have.');
  }
}

function assertSuperAdminRemains(db: DemoDb): void {
  if (!db.users.some((user) => user.role === SUPER_ADMIN_ROLE && user.status === 'active')) {
    throw httpError(409, 'At least one active super admin is required.');
  }
}

function validateUser(db: DemoDb, input: UserInput, id?: number): void {
  const errors: FieldErrors = {};
  const email = input.email?.trim().toLowerCase();
  if (email && db.users.some((user) => user.id !== id && user.email.toLowerCase() === email)) {
    errors.email = 'This email address is already in use.';
  }
  if (input.role !== undefined && !db.roles.some((role) => role.name === input.role)) {
    errors.role = 'This role does not exist.';
  }
  if (Object.keys(errors).length > 0) throw httpError(422, 'Please check the form.', errors);
}

function validateRole(db: DemoDb, input: RoleInput, id?: number): void {
  if (input.name && db.roles.some((role) => role.id !== id && role.name === input.name)) {
    throw httpError(422, 'Please check the form.', { name: 'This role name is already in use.' });
  }
  if (input.permissions?.includes(WILDCARD_PERMISSION)) {
    throw httpError(422, 'Please check the form.', {
      permissions: 'Only the super admin role can have every permission.',
    });
  }
}

/** Passwords are never written to the demo database. */
function withoutPassword(input: UserInput): Partial<User> {
  const user = { ...input };
  delete user.password;
  delete user.password_confirmation;
  return user;
}

/* ---------------------------------------------------------------- writes */

const writers = {
  users: {
    create: (db: DemoDb, actor: Actor, input: UserInput): User => {
      assertMayManage(db, actor, input.role);
      validateUser(db, input);
      const user: User = {
        name: '',
        email: '',
        phone: null,
        avatar_url: null,
        role: 'user',
        status: 'active',
        company: null,
        job_title: null,
        address: null,
        ...withoutPassword(input),
        id: nextId(db.users),
        created_at: new Date().toISOString(),
      };
      db.users.push(user);
      return user;
    },
    update: (db: DemoDb, actor: Actor, id: BaseKey, input: UserInput): User => {
      const user = findOrFail(db.users, id, 'User');
      assertMayManage(db, actor, user.role, input.role);
      if (user.id === actor.id && (input.role ?? user.role) !== user.role) {
        throw httpError(409, 'You cannot change your own role.');
      }
      validateUser(db, input, user.id);
      Object.assign(user, withoutPassword(input), { id: user.id });
      assertSuperAdminRemains(db);
      return user;
    },
    remove: (db: DemoDb, actor: Actor, id: BaseKey): User => {
      const user = findOrFail(db.users, id, 'User');
      assertMayManage(db, actor, user.role);
      if (user.id === actor.id) {
        throw httpError(409, 'You cannot delete your own account.');
      }
      db.users = db.users.filter((item) => item.id !== user.id);
      assertSuperAdminRemains(db);
      return user;
    },
  },
  roles: {
    create: (db: DemoDb, actor: Actor, input: RoleInput): Role => {
      validateRole(db, input);
      assertMayGrant(actor, input.permissions);
      const role = {
        id: nextId(db.roles),
        name: input.name ?? '',
        description: input.description ?? null,
        permissions: input.permissions ?? [],
        is_system: false,
      };
      db.roles.push(role);
      return toRole(db, role);
    },
    update: (db: DemoDb, actor: Actor, id: BaseKey, input: RoleInput): Role => {
      const role = findOrFail(db.roles, id, 'Role');
      if (role.name === SUPER_ADMIN_ROLE) {
        throw httpError(403, 'The super admin role cannot be changed.');
      }
      if (role.is_system && input.name !== undefined && input.name !== role.name) {
        throw httpError(403, 'Built-in roles cannot be renamed.');
      }
      validateRole(db, input, role.id);
      assertMayGrant(actor, role.permissions, input.permissions);
      const previousName = role.name;
      role.name = input.name ?? role.name;
      role.description = input.description === undefined ? role.description : input.description;
      role.permissions = input.permissions ?? role.permissions;
      for (const user of db.users) {
        if (user.role === previousName) user.role = role.name;
      }
      return toRole(db, role);
    },
    remove: (db: DemoDb, actor: Actor, id: BaseKey): Role => {
      const role = toRole(db, findOrFail(db.roles, id, 'Role'));
      if (role.is_system) throw httpError(403, 'Built-in roles cannot be deleted.');
      assertMayGrant(actor, role.permissions);
      if (role.users_count > 0) {
        throw httpError(
          409,
          `This role is still assigned to ${role.users_count} user(s). Reassign them first.`,
        );
      }
      db.roles = db.roles.filter((item) => item.id !== role.id);
      return role;
    },
  },
};

/* --------------------------------------------------------------- settings */

function readSettings(db: DemoDb, id: BaseKey): SettingsMap[keyof SettingsMap] {
  const { general, mail, notifications } = db.settings;
  switch (id) {
    case 'public': {
      const { site_name, site_description, site_logo, site_logo_style, accent } = general;
      return { site_name, site_description, site_logo, site_logo_style, accent };
    }
    case 'general':
      return general;
    case 'mail':
      return mail;
    case 'notifications':
      return notifications;
    default:
      throw httpError(404, 'Unknown settings group.');
  }
}

function writeSettings(db: DemoDb, id: BaseKey, input: unknown): void {
  switch (id) {
    case 'general':
      Object.assign(db.settings.general, input);
      return;
    case 'notifications':
      Object.assign(db.settings.notifications, input);
      return;
    case 'mail': {
      // Remember that a password was set, but never store the password itself.
      const { password, ...mail } = input as MailSettingsInput;
      const has_password = Boolean(password) || db.settings.mail.has_password;
      db.settings.mail = { ...mail, has_password };
      return;
    }
    default:
      throw httpError(404, 'Unknown settings group.');
  }
}

/* ---------------------------------------------------------------- queries */

type Row = Record<string, unknown>;

const SEARCH_FIELDS: Record<string, string[]> = {
  users: ['name', 'email', 'phone', 'company'],
  roles: ['name', 'description'],
};

function applyFilters(rows: Row[], filters: CrudFilters, searchFields: string[]): Row[] {
  return filters.reduce((result, filter) => {
    if (!('field' in filter) || filter.value === undefined || filter.value === '') return result;
    const { field, operator, value } = filter;
    if (field === 'search') {
      const needle = String(value).trim().toLowerCase();
      return result.filter((row) =>
        searchFields.some((key) =>
          String(row[key] ?? '')
            .toLowerCase()
            .includes(needle),
        ),
      );
    }
    switch (operator) {
      case 'eq':
        return result.filter((row) => String(row[field]) === String(value));
      case 'ne':
        return result.filter((row) => String(row[field]) !== String(value));
      case 'in':
        return result.filter((row) => (value as unknown[]).map(String).includes(String(row[field])));
      case 'contains':
        return result.filter((row) =>
          String(row[field] ?? '')
            .toLowerCase()
            .includes(String(value).toLowerCase()),
        );
      default:
        throw httpError(400, `The demo provider does not support the "${operator}" filter.`);
    }
  }, rows);
}

function applySorting(rows: Row[], sorters: CrudSorting): Row[] {
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  return rows.toSorted((a, b) => {
    for (const { field, order } of sorters) {
      const result = collator.compare(String(a[field] ?? ''), String(b[field] ?? ''));
      if (result !== 0) return order === 'desc' ? -result : result;
    }
    return 0;
  });
}

function readRows(db: DemoDb, resource: string): Row[] {
  if (resource === 'users') return db.users as unknown as Row[];
  if (resource === 'roles') return db.roles.map((role) => toRole(db, role)) as unknown as Row[];
  throw httpError(404, `The demo provider has no "${resource}" resource.`);
}

function getWriter(resource: string) {
  if (resource === 'users' || resource === 'roles') return writers[resource];
  throw httpError(405, `"${resource}" is read-only in the demo provider.`);
}

/** Casts plain rows to the generic record type that Refine asks for. */
const as = <T>(value: unknown) => value as T;

export const demoDataProvider: DataProvider = {
  getApiUrl: () => 'demo://local',

  getList: async <TData extends BaseRecord>({
    resource,
    pagination,
    filters = [],
    sorters = [],
  }: Parameters<DataProvider['getList']>[0]) => {
    await delay();
    const { currentPage = 1, pageSize = 10, mode = 'server' } = pagination ?? {};
    const filtered = applyFilters(
      readRows(readDemoDb(), resource),
      filters,
      SEARCH_FIELDS[resource] ?? [],
    );
    const sorted = applySorting(filtered, sorters);
    const start = (currentPage - 1) * pageSize;
    return {
      data: as<TData[]>(mode === 'server' ? sorted.slice(start, start + pageSize) : sorted),
      total: filtered.length,
    };
  },

  getOne: async <TData extends BaseRecord>({
    resource,
    id,
  }: Parameters<DataProvider['getOne']>[0]) => {
    await delay();
    const db = readDemoDb();
    if (resource === 'settings') return { data: as<TData>(readSettings(db, id)) };
    const rows = readRows(db, resource) as { id: number }[];
    return { data: as<TData>(findOrFail(rows, id, resource === 'users' ? 'User' : 'Role')) };
  },

  create: async <TData extends BaseRecord>({
    resource,
    variables,
  }: {
    resource: string;
    variables: unknown;
  }) => {
    await delay();
    const writer = getWriter(resource);
    const actor = await getActor();
    return { data: as<TData>(updateDemoDb((db) => writer.create(db, actor, variables as object))) };
  },

  update: async <TData extends BaseRecord>({
    resource,
    id,
    variables,
  }: {
    resource: string;
    id: BaseKey;
    variables: unknown;
  }) => {
    await delay();
    if (resource === 'settings') {
      updateDemoDb((db) => writeSettings(db, id, variables));
      return { data: as<TData>(readSettings(readDemoDb(), id)) };
    }
    const writer = getWriter(resource);
    const actor = await getActor();
    return { data: as<TData>(updateDemoDb((db) => writer.update(db, actor, id, variables as object))) };
  },

  deleteOne: async <TData extends BaseRecord>({
    resource,
    id,
  }: {
    resource: string;
    id: BaseKey;
  }) => {
    await delay();
    const writer = getWriter(resource);
    const actor = await getActor();
    return { data: as<TData>(updateDemoDb<unknown>((db) => writer.remove(db, actor, id))) };
  },
};
