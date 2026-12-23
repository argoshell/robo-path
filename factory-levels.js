// Each map is drawn with characters:
//   .  floor      ~  water     *  trap       #  wall
//   > < ^ v  belts             u r d l  laser firing up, right, down, left
//   - \ | /  mirrors           T  laser target    D  door (open while every target is lit)
//   =  bridge   n e s w  belts going up, right, down, left (these two work only while every target is lit)
//   S  start      G  flag      1-9  checkpoints   b  battery
//   B  box        x  a place for a box
// facing: the way the robot points at the start (N, E, S, W)
// round:  how many cards are played in one round
// cards:  which cards the player may use (all of them if left out)
// robots: the other robots, each repeating its own program (powered: true sleeps until every target is lit)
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
  {
    name: 'Bridge of light', part: 'Bridges', facing: 'E', round: 5,
    tip: 'Light can hold up a bridge! It is only there while the target is lit. Tilt the mirror, then walk across.',
    map: ['##d####', 'S.-.T##', '...~~..', '...==.G'],
  },
  {
    name: 'Two lights', part: 'Bridges', facing: 'E', round: 5,
    tip: 'With two targets, both must be lit at the same time. Fetch the battery and bring it to the flag.',
    map: ['##d##d###', 'S.-T.-T##', '......~~~', '......==b', 'G.....~~~'],
  },
  {
    name: 'Wrong way belt', part: 'Power belts', facing: 'E', round: 5, cards: SMALL,
    tip: 'A belt with a lamp runs only while the target is lit. This one keeps carrying me back. Can you switch it off?',
    map: ['##d###', 'S.\\.T#', '..####', '..wwwG'],
  },
  {
    name: 'Box express', part: 'Power belts', facing: 'E', round: 5,
    tip: 'I cannot pass the laser, but a box can. Switch the belt on and let it carry the box to its place.',
    map: ['##d#####', 'S.-.Td##', '..###.##', '.Beeeex#', 'G.######'],
  },
  {
    name: 'Wake up!', part: 'Sleepy robots', facing: 'E', round: 5,
    tip: 'That robot is asleep. Light wakes it up, and it starts playing its cards. Let it do the pushing for you!',
    map: ['##d#####', 'S.-.T###', '..######', 'G.######', '###.B.x#'],
    robots: [{ x: 3, y: 4, facing: 'E', program: ['F1'], powered: true }],
  },
  {
    name: 'Out of my way', part: 'Sleepy robots', facing: 'E', round: 5,
    tip: 'A sleeping robot is in the way, and there is a wall behind it. Look at its cards. What will it do when it wakes up?',
    map: ['##d####', 'S.-.T##', '..##G##', '...#.##', '.....##', '####.##', '####.##'],
    robots: [{ x: 4, y: 4, facing: 'S', program: ['F1', 'W'], powered: true }],
  },

  // Portals: O is orange, P is blue. Things keep the way they were going.
  {
    name: 'First hop', part: 'Portals', facing: 'E', round: 4,
    tip: 'Drive onto a portal and I hop to the other one! How else could I get over the water?',
    map: ['S.O~~~~', '~~~~~~~', '~~~~P.G'],
  },
  {
    name: 'Same way out', part: 'Portals', facing: 'E', round: 5,
    tip: 'I come out facing the way I went in, and I keep rolling. Watch out for the trap!',
    map: ['S.O####', '#######', '..P..*.', '###.###', '...G...'],
  },
  {
    name: 'Portal post', part: 'Portals', facing: 'E', round: 5,
    tip: 'Boxes can go through portals too. Push this one in and see where it comes out.',
    map: ['SB.O###', '#######', 'P...x.G', '.......'],
  },
  {
    name: 'Bend the light', part: 'Portals', facing: 'E', round: 5,
    tip: 'Light goes through portals as well! Bump the mirror and see where the beam comes out.',
    map: ['#d#####', 'S-.O.##', '.......', '#####D#', 'P..T#.G'],
  },
  {
    name: 'Plug the portal', part: 'Portals', facing: 'N', round: 5,
    tip: 'A beam from the portal is in my way. What could stop the light before it goes in?',
    map: ['r.....O', '..B....', '..S....', '.......', 'P......', '###G###'],
  },
  {
    name: 'Round and round', part: 'Portals', facing: 'S', round: 5,
    tip: 'The purple robot races round through the portals, two tiles at a time, and it is coming the other way! Watch for a gap.',
    map: ['#S#####', 'P.....O', '#####G#'],
    robots: [{ x: 1, y: 1, facing: 'W', program: ['F2'] }],
  },

  // Missions: bigger boards that combine the machines
  {
    name: 'Battery run', part: 'Mission', facing: 'E', round: 5,
    tip: 'Three batteries are scattered around the factory. Collect them all and bring them to the flag.',
    map: [
      'S...#....b',
      '.##.#.##..',
      '.#b...*.#.',
      '.####.>>>v',
      '......^*.v',
      '.*###.^<<<',
      '.~~~#...#.',
      '.~~~##.##.',
      '....#..*..',
      'b.*...#..G',
    ],
  },
  {
    name: 'Post office', part: 'Mission', facing: 'E', round: 5,
    tip: 'Two parcels to deliver! The belts can carry a box for you, but watch where they let go of it.',
    map: [
      'S..#......',
      '.B.>>>>..x',
      '...#......',
      '##.###.##.',
      '..........',
      '.B..#..*..',
      '....#.....',
      '..x...~~~~',
      '....#.~...',
      '~~..#....G',
    ],
  },
  {
    name: 'Grand tour', part: 'Mission', facing: 'E', round: 5,
    tip: 'Visit the checkpoints in order: 1, 2, 3, 4. Two robots are on patrol, so look at their cards first.',
    map: [
      'S..*..2...',
      '.#.*.##.#.',
      '.#......#.',
      '.###.#.##.',
      '1....<<<<.',
      '.##.###.#.',
      '.#.....*.3',
      '.#.##.#.#.',
      '..........',
      '*.#.4*#.*G',
    ],
    robots: [
      { x: 0, y: 8, facing: 'E', program: ['F3', 'F3', 'F3', 'U'] },
      { x: 9, y: 2, facing: 'S', program: ['F2', 'U', 'F2', 'U'] },
    ],
  },
  {
    name: 'Power station', part: 'Mission', facing: 'E', round: 5,
    tip: 'Use the light. First it is in your way, then you need it to hold up the bridge.',
    map: [
      'S...#.b...',
      '.##.#.##..',
      '.#....#...',
      '...#.#..#.',
      '.#.#.##...',
      '....|...|.',
      'b##..~~~..',
      '..#..~~~..',
      '.....~~~T.',
      '####uG==..',
    ],
  },
  {
    name: 'Night shift', part: 'Mission', facing: 'E', round: 5,
    tip: 'The factory is asleep. Switch on the light to wake the robot and start the belts, then fetch the battery.',
    map: [
      '###d######',
      'S..-...T##',
      '...#######',
      '.........#',
      '##.####..#',
      'b#.#.B.x.#',
      '.#.#######',
      'wwwwwww..#',
      '~~~~~~~..#',
      'G........#',
    ],
    robots: [{ x: 4, y: 5, facing: 'E', program: ['F1', 'W'], powered: true }],
  },
  {
    name: 'The whole works', part: 'Mission', facing: 'E', round: 5,
    tip: 'Everything at once! Take it one job at a time: checkpoint, box, light, battery, flag.',
    map: [
      'S..#d#....',
      '.B.#.#.b..',
      '....-....T',
      '.x.#.#....',
      '...#.#.*..',
      '1.........',
      '####.#####',
      '~~~~=~~~~~',
      '.>>>....*.',
      'G..<<<...*',
    ],
    robots: [{ x: 9, y: 5, facing: 'W', program: ['F3', 'F3', 'F2', 'U'] }],
  },

  {
    name: 'Lighthouse', part: 'Mission', facing: 'E', round: 5,
    tip: 'The purple robot keeps bumping the mirror, so the light sweeps round. When does it reach the door?',
    map: [
      'S..#d#...b',
      '.#.#.#.#..',
      '.#.#.#....',
      '.#..-..O..',
      '...#...#..',
      '.#........',
      '.#.*.####D',
      '......#...',
      'P....T#.*.',
      '.....b#..G',
    ],
    robots: [
      { x: 3, y: 3, facing: 'E', program: ['F1', 'W'] },
    ],
  },
  {
    name: 'Special portal delivery', part: 'Mission', facing: 'E', round: 5,
    tip: 'Post the box through the portal, fetch the battery, then cross the blinking bridge. Count the bumps!',
    map: [
      'S...~~P..x',
      '.B.O~~....',
      '....~~.##.',
      '....~~.#b.',
      '####~~.##*',
      '....==....',
      'G...~~....',
      '###d######',
      '#..-....T#',
    ],
    robots: [
      { x: 2, y: 8, facing: 'E', program: ['F1', 'W'] },
      { x: 6, y: 2, facing: 'S', program: ['F2', 'U'] },
    ],
  },

  // Arena: open boards for 2 to 4 players. Each S is a start, used in reading order; faces says which way each one looks.
  {
    name: 'Dash to the middle', part: 'Arena', facing: 'E', faces: 'ESNW', round: 5,
    tip: 'Everyone wants that flag. Bump the others out of your way!',
    map: ['S.......S', '.........', '..#.*.#..', '.........', '..*.G.*..', '.........', '..#.*.#..', '.........', 'S.......S'],
  },
  {
    name: 'Merry-go-round', part: 'Arena', facing: 'E', faces: 'ESNW', round: 5,
    tip: 'The belts go round and round. Can you hop off in the middle?',
    map: ['S.......S', '.........', '..>>>>v..', '..^...v..', '..^.G.v..', '..^...v..', '..^<<<<..', '.........', 'S.......S'],
  },
  {
    name: 'Cross the river', part: 'Arena', facing: 'E', faces: 'EEEE', round: 5,
    tip: 'Two crossings and a portal. Which way is quickest, and who will get a push into the water?',
    map: ['....~~....', 'S...~~....', '..........', 'S...~~....', '...O~~P..G', 'S...~~....', '..........', 'S...~~....', '....~~....'],
  },
  {
    name: 'Rush hour races', part: 'Arena', facing: 'E', faces: 'EEEE', round: 5,
    tip: 'Cross two busy belts, then slip past the guard in front of the flag.',
    map: ['...v......', 'S..v..^...', '...v..^...', 'S..v..^...', '...v..^..G', 'S..v..^...', '...v..^...', 'S..v..^...', '......^...'],
    robots: [{ x: 8, y: 2, facing: 'S', program: ['F2', 'F2', 'U'] }],
  },
  {
    name: 'Laser tag', part: 'Arena', facing: 'E', faces: 'ESNW', round: 5,
    tip: 'Bump a mirror to swing its beam at someone else. Just do not stand in the way yourself!',
    map: ['S...d...S', '.........', '....-....', '.........', 'r.|.G.|.l', '.........', '....-....', '.........', 'S...u...S'],
  },
  {
    name: 'Grand prix', part: 'Arena', facing: 'N', faces: 'NNNN', round: 5,
    tip: 'One lap round the lake: touch 1, 2 and 3 in order, then stop on the flag.',
    map: ['..........', '.1......2.', '...~~~~...', '...~~~~...', 'SSS~~~~...', '.S.~~~~...', '...~~~~...', '.G......3.', '..........'],
  },
];
