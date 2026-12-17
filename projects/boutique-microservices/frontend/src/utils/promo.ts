import { storeConfig } from '../config/store';

export interface AppliedPromo {
  code: string;
  percent: number;
}

const KEY = 'atelier-promo';

export const validatePromo = (raw: string): AppliedPromo | null => {
  const code = raw.trim().toUpperCase();
  const found = storeConfig.promoCodes[code];
  return found ? { code, percent: found.percent } : null;
};

export const savePromo = (promo: AppliedPromo | null) => {
  try {
    if (promo) sessionStorage.setItem(KEY, JSON.stringify(promo));
    else sessionStorage.removeItem(KEY);
  } catch {
    // storage unavailable, promo still applies for this view via state
  }
};

export const loadPromo = (): AppliedPromo | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validatePromo(parsed?.code ?? '') ?? null;
  } catch {
    return null;
  }
};
