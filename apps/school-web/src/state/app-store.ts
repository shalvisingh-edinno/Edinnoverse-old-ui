'use client';

import { create } from 'zustand';
import { mockAuthUser, type AuthUser } from '../types/auth';

interface AppState {
  sidebarCollapsed: boolean;
  currentUser: AuthUser;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  currentUser: mockAuthUser,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));
