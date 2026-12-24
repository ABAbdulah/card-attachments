import { create } from 'zustand';
import type { Rewards } from '../api/types';

type Toast = {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
};

type Celebration = {
  title: string;
  subtitle?: string;
  rewards?: Rewards | null;
};

type UiState = {
  toast: Toast | null;
  celebration: Celebration | null;
  showToast: (message: string, tone?: Toast['tone']) => void;
  hideToast: () => void;
  celebrate: (celebration: Celebration) => void;
  endCelebration: () => void;
};

let toastId = 0;

export const useUi = create<UiState>(set => ({
  toast: null,
  celebration: null,
  showToast: (message, tone = 'info') =>
    set({ toast: { id: ++toastId, message, tone } }),
  hideToast: () => set({ toast: null }),
  celebrate: celebration => set({ celebration }),
  endCelebration: () => set({ celebration: null }),
}));

export const toast = (message: string, tone?: Toast['tone']) =>
  useUi.getState().showToast(message, tone);

/**
 * Confirms a finished action in one line. A new badge gets a mention; XP does not,
 * it only shows on the Savings tab. Full celebrations are kept for cancellations.
 */
export function toastDone(message: string, rewards?: Rewards | null) {
  const badge = rewards?.newBadges[0];
  toast(badge ? `${message}. New badge: ${badge.name}` : message, 'success');
}
