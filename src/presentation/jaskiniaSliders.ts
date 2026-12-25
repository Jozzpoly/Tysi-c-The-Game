import { applyMotion } from './motion.js';
import { tableTuning } from './tableTuning.js';

type Tuning = typeof tableTuning;
interface Slider {
  nazwa: string;
  od?: number;
  do?: number;
  krok?: number;
  jedn?: string;
  wybor?: [string, string][];
}

const SLIDERS: Record<keyof Tuning, Slider> = {
  motion: { nazwa: 'Ruch kart', wybor: [['system', 'jak system'], ['always', 'tak'], ['never', 'nie']] },
  deal: { nazwa: 'Rozdawanie kart', od: 0.1, do: 6, krok: 0.02, jedn: 's' },
  boldness: { nazwa: 'Jak śmiało licytują boty', od: -60, do: 150, krok: 5, jedn: 'pkt' },
  talon: { nazwa: 'Jak długo leży musik', od: 0, do: 10, krok: 0.1, jedn: 's' },
  thinking: { nazwa: 'Namysł przeciwnika', od: 0, do: 6, krok: 0.05, jedn: 's' },
  flight: { nazwa: 'Lot karty przeciwnika', od: 0.05, do: 2, krok: 0.01, jedn: 's' },
  trick: { nazwa: 'Jak długo leży lewa', od: 0, do: 8, krok: 0.02, jedn: 's' },
};

/**
 * In a Jaskinia window the numbers of this table become her sliders, steps, undo and link
 * (umowa okna, „Gra, która już jest”). On its own page the game asks her for nothing.
 */
export function installJaskiniaSliders() {
  if (window.parent === window) return;
  const opis = Object.fromEntries(Object.entries(SLIDERS).map(([key, slider]) => [key, { ...slider, domyslna: tableTuning[key as keyof Tuning] }]));
  const source: string = 'https://jaskinia.jozzpoly.workers.dev/jaskinia/jk.js';
  import(/* @vite-ignore */ source).then(() => {
    const { jk } = window as unknown as { jk: { podepnij: (read: () => Tuning, options: object) => unknown } };
    jk.podepnij(() => tableTuning, { nazwa: 'Tysiąc', format: 'tysiac/1', opis, poZmianie: applyMotion });
  }, () => {});
}
