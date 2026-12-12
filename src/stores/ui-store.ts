import { create } from "zustand";

type UIState = { isMobileMenuOpen: boolean; setMobileMenuOpen: (open: boolean) => void };

export const useUIStore = create<UIState>((set) => ({
  isMobileMenuOpen: false,
  setMobileMenuOpen: (isMobileMenuOpen) => set({ isMobileMenuOpen }),
}));
