// Deals random cards for games with several players. The mix is close to the board game's:
// plenty of short moves and quarter turns, few long moves. Wait and Stop are never dealt, because everyone always has them.
const DECK = { F1: 18, F2: 12, F3: 6, L: 18, R: 18, U: 6 };
export const HAND = 8;
export const ALWAYS = ['W', 'X'];

// One shuffled deck is shared out, a hand for each player, sorted so cards are easy to find.
export function deal(players, random = Math.random) {
  const kinds = Object.keys(DECK);
  for (;;) {
    const deck = kinds.flatMap((id) => Array(DECK[id]).fill(id));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const hands = Array.from({ length: players }, (_, n) =>
      deck.slice(n * HAND, (n + 1) * HAND).sort((a, b) => kinds.indexOf(a) - kinds.indexOf(b)));
    if (hands.every((hand) => hand.some((id) => id[0] === 'F'))) return hands;   // nobody is left unable to move
  }
}
