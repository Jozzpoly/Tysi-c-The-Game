/**
 * The few numbers of this table a player can feel, in the units a player would use.
 *
 * They are read at the moment of use, so a change works from the next card on. The
 * object lives as long as the page: a new hand or a new game keeps the table as it was
 * set. The defaults are the pinned friend-build cadence (trickPresentation.ts), and none
 * of this is a rule of the game. In the order a hand goes: deal, auction, talon, play.
 */
export const tableTuning = {
  /** Whether cards travel: as the system prefers, always or never. */
  motion: 'system' as 'system' | 'always' | 'never',
  /** Seconds the whole deal takes. */
  deal: 0.62,
  /** Points the bots promise in the auction above, or below, what they count in their hand. */
  boldness: 0,
  /** Seconds the revealed talon lies open before the declarer takes it. */
  talon: 0,
  /** Seconds an opponent thinks before a move. */
  thinking: 0,
  /** Seconds an opponent's card travels to the table. */
  flight: 0.23,
  /** Seconds a complete trick lies on the table before the winner takes it. */
  trick: 0.08,
};
