import { tableTuning } from './tableTuning.js';

const system = window.matchMedia?.('(prefers-reduced-motion: reduce)');

/** Cards stay put when the system asks for calm, unless this table was told otherwise. */
export function motionReduced(): boolean {
  return tableTuning.motion === 'system' ? system?.matches ?? false : tableTuning.motion === 'never';
}

/** The stylesheets follow the same answer through <html data-motion>. */
export function applyMotion() {
  document.documentElement.dataset.motion = motionReduced() ? 'reduced' : 'full';
}

export function installMotion() {
  applyMotion();
  system?.addEventListener('change', applyMotion);
}
