import { afterEach, describe, expect, it } from 'vitest';
import {
  PLAYOK_3P_800_CANDIDATE,
  actingSeat,
  createMatch,
  legalCommands,
  productBotCommand,
  type GameEvent,
} from '../src/core/index.js';
import { tableTuning } from '../src/presentation/tableTuning.js';
import {
  TRICK_COMPLETION_PRESENTATION_MS,
  TRICK_COMPLETION_TIMELINE,
  opponentFlightMs,
  opponentThinkingMs,
  presentationFrameDuration,
  trickCompletionTimeline,
} from '../src/presentation/trickPresentation.js';
import { commandEnvelope } from '../src/remote/room-client.js';

const untouched = { ...tableTuning };
afterEach(() => { Object.assign(tableTuning, untouched); });

const play: GameEvent[] = [{ type: 'card-played', audience: 'public', seat: 1, card: 'diamonds:J' }];
const talon: GameEvent[] = [
  { type: 'auction-won', audience: 'public', seat: 1, value: 110 },
  { type: 'talon-revealed', audience: 'public', cards: ['spades:9', 'clubs:A', 'hearts:Q'] },
];
const deal: GameEvent[] = [{ type: 'hand-started', audience: 'public', handNumber: 2, dealer: 1 }];

describe('table tuning', () => {
  it('leaves the pinned cadence alone until somebody moves a slider', () => {
    const { totalMs, ...stages } = trickCompletionTimeline();
    expect(stages).toEqual(TRICK_COMPLETION_TIMELINE);
    expect(totalMs).toBe(TRICK_COMPLETION_PRESENTATION_MS);
    expect(opponentFlightMs()).toBe(230);
    expect(opponentThinkingMs()).toBe(0);
    expect([play, talon, deal].map(presentationFrameDuration)).toEqual([300, 300, 620]);
  });

  it('gives every slider its own time', () => {
    tableTuning.flight = 1;
    expect(presentationFrameDuration(play)).toBe(1070);
    tableTuning.trick = 2;
    const timeline = trickCompletionTimeline();
    // the last card lands after 1 s and the trick lies for 2 s more, with the winner named early
    expect(timeline.collectMs).toBe(3000);
    expect(timeline.resolveMs).toBeLessThan(1300);
    tableTuning.talon = 1.5;
    expect(presentationFrameDuration(talon)).toBe(1930);
    tableTuning.deal = 2;
    expect(presentationFrameDuration(deal)).toBe(2000);
  });

  it('keeps the stages in order at both ends of every slider', () => {
    for (const flight of [0.05, 2]) for (const trick of [0, 8]) {
      Object.assign(tableTuning, { flight, trick });
      const { resolveMs, collectMs, consequenceMs, settleMs, totalMs } = trickCompletionTimeline();
      expect(resolveMs).toBeGreaterThanOrEqual(0);
      expect([resolveMs, collectMs, consequenceMs, settleMs, totalMs]).toEqual([resolveMs, collectMs, consequenceMs, settleMs, totalMs].sort((a, b) => a - b));
    }
  });
});

describe('bot temper in the auction', () => {
  const firstBids = (boldness?: number) => Array.from({ length: 60 }, (_, seed) => {
    const state = createMatch(PLAYOK_3P_800_CANDIDATE, seed + 1, 0);
    const seat = actingSeat(state)!;
    const command = productBotCommand(state, seat, boldness);
    expect(legalCommands(state, seat)).toContainEqual(command);
    return command.type === 'bid' ? command.value : 0;
  });
  const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

  it('bids exactly as before when nobody asks for anything else', () => {
    expect(firstBids(0)).toEqual(firstBids());
  });

  it('passes more when timid, bids more when bold, and never past the legal cap', () => {
    const [timid, ordinary, bold] = [firstBids(-60), firstBids(0), firstBids(150)];
    expect(total(timid)).toBeLessThan(total(ordinary));
    expect(total(bold)).toBeGreaterThan(total(ordinary));
    expect(bold.every((value) => value >= 120)).toBe(true);
  });

  it('travels with a command only when it was changed', () => {
    const projection = { observation: { revision: 7 } } as Parameters<typeof commandEnvelope>[0];
    expect(commandEnvelope(projection, { type: 'pass', seat: 0 })).not.toHaveProperty('botBoldness');
    tableTuning.boldness = 40;
    expect(commandEnvelope(projection, { type: 'pass', seat: 0 })).toMatchObject({ botBoldness: 40 });
  });
});
