import type { CompletedTrick, GameEvent, PlayedCard } from '../core/index.js';
import { tableTuning } from './tableTuning.js';

export type TrickPresentationKind = 'static' | 'ordinary-play' | 'trick-completion';
export type TrickCompletionStage = 'arrival' | 'resolve' | 'collect' | 'consequence' | 'settled';

export interface TrickPresentationPlan {
  kind: TrickPresentationKind;
  freshPlay: PlayedCard | null;
  completedTrick: CompletedTrick | null;
  durationMs: number;
}

// Final friend-build cadence: ordinary play stays safely longer than the 230 ms
// material opponent-card flight, while removing the old extra quarter-second of
// dead playback. Heavier events retain progressively longer causal readability.
export const NORMAL_PRESENTATION_MS = 300;
export const MARRIAGE_PRESENTATION_MS = 500;
export const TRICK_COMPLETION_PRESENTATION_MS = 720;
// Dealing is deliberately unchanged: the last staggered card completes its
// physical flight at roughly 552 ms, so 620 ms remains the safe material gate.
export const DEAL_PRESENTATION_MS = 620;

export const TRICK_COMPLETION_TIMELINE = {
  resolveMs: 175,
  collectMs: 310,
  consequenceMs: 500,
  settleMs: 650,
} as const;

export const TALON_TRANSFER_TOTAL_MS = 430;

// tableTuning moves this cadence away from the constants above by the difference it asks
// for. Untouched, it asks for none and every frame lasts exactly as pinned.
const milliseconds = (seconds: number) => Math.round(Math.max(0, Number(seconds) || 0) * 1000);
const DEFAULT_FLIGHT_MS = milliseconds(tableTuning.flight);
const DEFAULT_TRICK_REST_MS = milliseconds(tableTuning.trick);

export const opponentFlightMs = () => milliseconds(tableTuning.flight);
export const opponentThinkingMs = () => milliseconds(tableTuning.thinking);
export const talonRestMs = () => milliseconds(tableTuning.talon);
/** Without motion a complete trick is gone at once; it lies still for as long as somebody asked beyond the default. */
export const stillTrickMs = () => Math.max(0, milliseconds(tableTuning.trick) - DEFAULT_TRICK_REST_MS);
export const dealPresentationMs = () => milliseconds(tableTuning.deal);
export const normalPresentationMs = () => NORMAL_PRESENTATION_MS + opponentFlightMs() - DEFAULT_FLIGHT_MS;

export function trickCompletionTimeline() {
  const flight = opponentFlightMs() - DEFAULT_FLIGHT_MS;
  const rest = milliseconds(tableTuning.trick) - DEFAULT_TRICK_REST_MS;
  return {
    // The winner is named soon after the last card lands, however long the trick then lies.
    resolveMs: Math.max(0, TRICK_COMPLETION_TIMELINE.resolveMs + flight + Math.min(300, Math.round(rest / 2))),
    collectMs: TRICK_COMPLETION_TIMELINE.collectMs + flight + rest,
    consequenceMs: TRICK_COMPLETION_TIMELINE.consequenceMs + flight + rest,
    settleMs: TRICK_COMPLETION_TIMELINE.settleMs + flight + rest,
    totalMs: TRICK_COMPLETION_PRESENTATION_MS + flight + rest,
  };
}

function lastEventOfType<T extends GameEvent['type']>(
  events: readonly GameEvent[],
  type: T,
): Extract<GameEvent, { type: T }> | null {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event.type === type) return event as Extract<GameEvent, { type: T }>;
  }
  return null;
}

export function presentationFrameDuration(events: readonly GameEvent[]): number {
  if (events.some((event) => event.type === 'trick-completed')) return trickCompletionTimeline().totalMs;
  if (events.some((event) => event.type === 'marriage-declared')) return Math.max(MARRIAGE_PRESENTATION_MS, normalPresentationMs());
  if (events.some((event) => event.type === 'hand-started' || event.type === 'four-nines-redeal')) return dealPresentationMs();
  if (talonRestMs() > 0 && events.some((event) => event.type === 'talon-revealed')) return talonRestMs() + TALON_TRANSFER_TOTAL_MS;
  return normalPresentationMs();
}

export function trickCompletionStageAt(elapsedMs: number): TrickCompletionStage {
  const elapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0);
  const timeline = trickCompletionTimeline();
  if (elapsed < timeline.resolveMs) return 'arrival';
  if (elapsed < timeline.collectMs) return 'resolve';
  if (elapsed < timeline.consequenceMs) return 'collect';
  if (elapsed < timeline.settleMs) return 'consequence';
  return 'settled';
}

export function planTrickPresentation(events: readonly GameEvent[]): TrickPresentationPlan {
  const played = lastEventOfType(events, 'card-played');
  const completed = lastEventOfType(events, 'trick-completed');

  if (completed) {
    return {
      kind: 'trick-completion',
      freshPlay: played ? { seat: played.seat, card: played.card } : null,
      completedTrick: {
        ...completed.trick,
        plays: completed.trick.plays.map((play) => ({ ...play })),
      },
      durationMs: presentationFrameDuration(events),
    };
  }

  if (played) {
    return {
      kind: 'ordinary-play',
      freshPlay: { seat: played.seat, card: played.card },
      completedTrick: null,
      durationMs: presentationFrameDuration(events),
    };
  }

  return {
    kind: 'static',
    freshPlay: null,
    completedTrick: null,
    durationMs: presentationFrameDuration(events),
  };
}
