// Each map is drawn with characters:
//   .  water    #  path    S  robot start    G  flag    b  battery (on the path)
// facing: the way the robot points at the start (N, E, S, W)
// cards:  which cards the player may use    slots: how many cards fit in the program
export const LEVELS = [
  {
    name: 'First steps', facing: 'E', cards: ['F1'], slots: 3,
    tip: 'Hi! Pick cards to tell me how to get to the flag, then press Go.',
    map: ['S#G'],
  },
  {
    name: 'Around the corner', facing: 'E', cards: ['F1', 'R'], slots: 5,
    tip: 'Turning spins me on the spot. I need a move card to go forward again.',
    map: ['S#.', '.#.', '.G.'],
  },
  {
    name: 'The other way', facing: 'E', cards: ['F1', 'L', 'R'], slots: 6,
    tip: 'Left or right? Pretend you are me and look where my eyes point.',
    map: ['..G', '..#', 'S##'],
  },
  {
    name: 'Staircase', facing: 'E', cards: ['F1', 'L', 'R'], slots: 10,
    tip: 'Down the stairs we go. Look for a pattern that repeats!',
    map: ['S#..', '.##.', '..#G'],
  },
  {
    name: 'Long strides', facing: 'E', cards: ['F1', 'F2', 'F3', 'L', 'R'], slots: 5,
    tip: 'New cards! Move 3 takes me three tiles in one go. You only have 5 spaces.',
    map: ['S###', '...#', '...#', 'G###'],
  },
  {
    name: 'Wrong way round', facing: 'W', cards: ['F1', 'F2', 'F3', 'L', 'R', 'U'], slots: 5,
    tip: 'Oops, I am facing the water. The Turn around card can help.',
    map: ['..G', '..#', 'S##'],
  },
  {
    name: 'Dead end', facing: 'E', cards: ['F1', 'F2', 'F3', 'L', 'R', 'U'], slots: 7,
    tip: 'Not every tile leads to the flag. Trace the way with your finger first.',
    map: ['S##.#', '..#.#', '..###', '..#..', '..##G'],
  },
  {
    name: 'Low battery', facing: 'E', cards: ['F1', 'F2', 'F3', 'L', 'R', 'U'], slots: 8,
    tip: 'I need to pick up the battery before I finish at the flag.',
    map: ['..b..', '..#..', 'S###G'],
  },
  {
    name: 'Broken bridge', facing: 'S', cards: ['F1', 'F2', 'F3', 'L', 'R', 'U'], slots: 8,
    tip: 'The short way has a hole in it. Let us take the long way.',
    map: ['#####', '#...#', 'S...G', '##.##'],
  },
  {
    name: 'Two batteries', facing: 'E', cards: ['F1', 'F2', 'F3', 'L', 'R', 'U'], slots: 8,
    tip: 'Two batteries this time. I can roll over the flag and come back to it.',
    map: ['S#b', '#.#', 'b#G'],
  },
  {
    name: 'Snail shell', facing: 'E', cards: ['F1', 'F2', 'F3', 'L', 'R', 'U'], slots: 12,
    tip: 'Round and round to the middle. This one needs lots of cards!',
    map: ['S####', '....#', '##G.#', '#...#', '#####'],
  },
  {
    name: 'The big trip', facing: 'E', cards: ['F1', 'F2', 'F3', 'L', 'R', 'U'], slots: 14,
    tip: 'The last path. Battery first, then the flag. You can do it!',
    map: ['..b.G', '..#.#', 'S.###', '#.#..', '###..'],
  },
];
