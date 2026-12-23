// Each map is drawn with characters:
//   .  floor      ~  water     *  trap       #  wall
//   > < ^ v  belts             u r d l  laser firing up, right, down, left
//   - \ | /  mirrors           T  laser target    D  door (open while every target is lit)
//   S  start      G  flag      1-9  checkpoints   b  battery
//   B  box        x  a place for a box
// facing: the way the robot points at the start (N, E, S, W)
// round:  how many cards are played in one round
// cards:  which cards the player may use (all of them if left out)
// robots: the other robots, each repeating its own program
const SMALL = ['F1', 'L', 'R', 'U', 'W', 'X'];

export const FACTORY = [
  {
    name: 'Moving floor', part: 'Belts', facing: 'E', round: 4, cards: ['F1', 'W', 'X'],
    tip: 'A belt carries me one tile after every card. Move onto it, then play Wait to stand still and ride along. Finish with Stop on the flag.',
    map: ['S>>>G'],
  },
  {
    name: 'Rush hour', part: 'Belts', facing: 'N', round: 5, cards: SMALL,
    tip: 'These belts go different ways. Work out where each one leaves me before you pick the next card.',
    map: ['...G.', '>>>>>', '<<<<<', '>>>>>', '.S...'],
  },
  {
    name: 'Watch your step', part: 'Traps', facing: 'E', round: 5, cards: SMALL,
    tip: 'Traps and water cost me a heart. Touch tile 1 on the way: it is a checkpoint, and I come back there if I fall in.',
    map: ['S.*.', '..1.', '*..G'],
  },
  {
    name: 'Slippery edge', part: 'Traps', facing: 'E', round: 5,
    tip: 'The belt runs straight into a trap. Get across before it carries me away! Checkpoint first, then the flag.',
    map: ['S.*...', '.*..*G', '.>>>*.', '..1.*.', '*.....'],
  },
  {
    name: 'Special delivery', part: 'Boxes', facing: 'E', round: 5,
    tip: 'I can push boxes. Put the box on the square with the dashed line, then stop on the flag.',
    map: ['S.B.x', '.....', '....G'],
  },
  {
    name: 'Two parcels', part: 'Boxes', facing: 'E', round: 5,
    tip: 'I can only push, never pull. Think about which side of the box I need to stand on.',
    map: ['S....', '.B.x.', '..B..', '.x..G'],
  },
  {
    name: 'Block the light', part: 'Lasers', facing: 'E', round: 5,
    tip: 'Lasers are always on. If I touch the beam I lose a heart and bounce back. A box can block the light!',
    map: ['##d###', 'SB....', '.....G'],
  },
  {
    name: 'Hide behind the box', part: 'Lasers', facing: 'E', round: 5,
    tip: 'This hallway is one long laser beam. Boxes stop light, so what could I push in front of me?',
    map: ['S.######', '.B.....l', '#####.##', '####G.##'],
  },
  {
    name: 'Tilt the light', part: 'Mirrors', facing: 'E', round: 5,
    tip: 'The beam is in my way. When I bump into a mirror, it tilts the way the little arrow on that side points. Tilt the light away!',
    map: ['###d#G#', 'S..\\...', '...#...', '.......'],
  },
  {
    name: 'Light power', part: 'Mirrors', facing: 'E', round: 5,
    tip: 'Light is power! Tilt the two mirrors to send the beam to the round target, and the door will open.',
    map: ['.S....', 'r..|..', '...-T.', '......', '##D###', '##G###'],
  },
  {
    name: 'Busy crossing', part: 'Robots', facing: 'N', round: 5, cards: SMALL,
    tip: 'Tap the other robot to see its cards. It plays them over and over. Robots push each other, so cross when it is out of the way.',
    map: ['###G###', '.......', '###S###'],
    robots: [{ x: 1, y: 1, facing: 'E', program: ['F2', 'F2', 'U'] }],
  },
  {
    name: 'Perfect timing', part: 'Robots', facing: 'E', round: 5,
    tip: 'The other robot keeps bumping the mirror, so the door only opens now and then. Read its cards and be ready!',
    map: ['###.#####', 'r..-#S...', '###.#....', '###T###D#', '#######G#'],
    robots: [{ x: 3, y: 0, facing: 'S', program: ['F1', 'W'] }],
  },
];
