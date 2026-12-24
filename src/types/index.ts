export type UserStatus = 'active' | 'inactive';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  /** Role name, see `Role.name`. */
  role: string;
  status: UserStatus;
  company: string | null;
  job_title: string | null;
  address: string | null;
  /** ISO 8601. `null` when the data source does not know it. */
  created_at: string | null;
}

/** Payload for creating or updating a user. `password` is write-only. */
export type UserInput = Partial<Omit<User, 'id' | 'created_at'>> & {
  password?: string;
  password_confirmation?: string;
};

export interface Role {
  id: number;
  name: string;
  description: string | null;
  /** `['*']` means every permission. */
  permissions: string[];
  /** Built-in roles can be neither renamed nor deleted. */
  is_system: boolean;
  users_count: number;
}

export type RoleInput = Partial<Pick<Role, 'name' | 'description' | 'permissions'>>;

export const ACCENTS = ['sky', 'violet', 'emerald', 'rose', 'amber'] as const;
export type Accent = (typeof ACCENTS)[number];

/** Texts may be `null`: Laravel stores empty input that way by default. */
export interface GeneralSettings {
  site_name: string;
  site_description: string | null;
  /** Absolute URL, path on the backend, or `data:image/...`. Empty means "use the initial". */
  site_logo: string | null;
  site_logo_style: 'icon_name' | 'icon_only';
  accent: Accent;
  contact_email: string | null;
  contact_phone: string | null;
}

/** The part of the settings that visitors may read before signing in. */
export type PublicSettings = Pick<
  GeneralSettings,
  'site_name' | 'site_description' | 'site_logo' | 'site_logo_style' | 'accent'
>;

export interface MailSettings {
  host: string | null;
  port: number;
  username: string | null;
  encryption: 'none' | 'tls' | 'ssl';
  from_address: string | null;
  /** The password itself is write-only and never sent to the browser. */
  has_password: boolean;
}

export type MailSettingsInput = Omit<MailSettings, 'has_password'> & { password?: string };

export interface NotificationSettings {
  new_user: boolean;
  security_alerts: boolean;
  weekly_report: boolean;
}

/** `settings` is a resource whose ids are these keys. */
export interface SettingsMap {
  public: PublicSettings;
  general: GeneralSettings;
  mail: MailSettings;
  notifications: NotificationSettings;
}

/** The signed-in user, as returned by `useGetIdentity`. */
export type Identity = User;
