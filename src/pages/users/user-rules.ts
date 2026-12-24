import { SUPER_ADMIN_ROLE } from '@/config/permissions';
import type { Identity, User } from '@/types';

/** Reasons why an action is off limits. `undefined` means it is allowed. */
interface UserBlocks {
  edit?: string;
  delete?: string;
  deactivate?: string;
  changeRole?: string;
}

/** Mirrors rules that the server enforces, so the UI does not offer dead ends. */
export function getUserBlocks(
  user: User,
  me: Identity | null | undefined,
  /** From `useRoleOptions`. */
  isAboveMe: (role: string) => boolean,
): UserBlocks {
  const blockAll = (reason: string): UserBlocks => ({
    edit: reason,
    delete: reason,
    deactivate: reason,
    changeRole: reason,
  });
  if (!me) return blockAll('Your account is still loading.');
  if (user.role === SUPER_ADMIN_ROLE && me.role !== SUPER_ADMIN_ROLE) {
    return blockAll('Only a super admin can manage super admin accounts.');
  }
  if (user.id !== me.id && isAboveMe(user.role)) {
    return blockAll('This user has more permissions than you have.');
  }
  if (user.id === me.id) {
    return {
      delete: 'You cannot delete your own account.',
      deactivate: 'You cannot deactivate your own account.',
      changeRole: 'You cannot change your own role.',
    };
  }
  return {};
}
