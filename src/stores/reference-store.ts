import { create } from 'zustand';

interface Role {
  id: number;
  name: string;
}

interface ReferenceState {
  roles: Role[];
  rolesLoading: boolean;
  fetchRoles: () => Promise<void>;
}

/**
 * ============================================================
 * HARDCODED DATA - Replace with API call when backend is ready
 * ============================================================
 * Example API call in fetchRoles():
 * const res = await axiosInstance.get('/roles/all');
 * set({ roles: res.data.data || [] });
 * ============================================================
 */
const DEMO_ROLES: Role[] = [
  { id: 1, name: 'super-admin' },
  { id: 2, name: 'admin' },
  { id: 3, name: 'user' },
];

export const useReferenceStore = create<ReferenceState>((set, get) => ({
  roles: DEMO_ROLES,
  rolesLoading: false,
  
  fetchRoles: async () => {
    const state = get();
    if (state.rolesLoading) return;
    
    set({ rolesLoading: true });
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 100));
    set({ 
      roles: DEMO_ROLES,
      rolesLoading: false,
    });
  },
}));
