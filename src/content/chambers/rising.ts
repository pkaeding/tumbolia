import type { Chamber } from '../types';
export default {
  id: 'rising', name: 'The stair that only climbs', strands: ['B', 'E'],
  wonder: 'Everyone on this stair is going up. Follow one of them with your eye until they pass the place where you started.',
  seen: 'A square stair of twelve pale steps floats on tall towers, seen from above. Small hooded figures climb it without end. Slender red-capped towers fade into cream paper all round. A glass ball hangs over the courtyard, with another place inside it.',
  play: 'Tap a step to hear its note. Press Climb and listen for the moment when the tune comes back down. Then drag the picture sideways.',
  why: [
    'Every step is higher than the last, and every note is higher than the last. After twelve of them you are where you began.',
    'The eye and the ear are being fooled in the same way. Each only compares neighbours: this step with the next step, this note with the next note. Every comparison is honest. It is only the whole that cannot be true.',
    'Hofstadter calls this a strange loop: you keep moving in one direction through the levels of something, and find yourself back at the level you left.',
    'Bach wrote a canon in the Musical Offering that ends one tone higher than it starts, so it can be joined to itself and played again, climbing. After six times round it has gone up an octave. On paper it rises for ever. Bach wrote in the margin that the King’s glory should do the same.',
  ],
  ask: 'When you walk round the whole loop, which step was the false one?',
  dig: [
    'The stair was drawn by Lionel and Roger Penrose in 1958, and Escher built his lithograph Ascending and Descending on it in 1960. The one here is solid, and you can walk round it. It really climbs, and it really does not join up.',
    'From one point in space, anything may slide along your line of sight without the picture changing. So the stair needs only to end somewhere on the line from your eye to its first step. Its steps shrink a little as they come nearer, by 28 per cent in all, so that the step after the last hides the first exactly. Move your head and the trick opens.',
    'The tune is Roger Shepard’s, from 1964. Each note is nine notes at once, an octave apart. The middle ones are loud and the outer ones fade to nothing. As they all climb, the top one slips away unheard while a new one steals in at the bottom. Twelve semitones up, the set of sounds is exactly the set you began with. There is no join to hear, because there is no join.',
    'Diana Deutsch played people two such tones exactly half an octave apart. Some heard the pair go up and others, in the same room, heard it go down. The bars under Play show the voices as they sound.',
  ],
  dialogue: {
    title: 'One More Step',
    trick: 'Its last line leads into its first. Read it round once more, and notice that nobody has said anything false.',
    lines: [
      { who: 'Achilles', says: 'One more step and we can rest, Tortoise.' },
      { who: 'Tortoise', says: 'You said so at the last one.' },
      { who: 'Achilles', says: 'And I was right! We took one more step. We are higher than we were.' },
      { who: 'Tortoise', says: 'Higher than we were a moment ago, certainly. Are we higher than we were at lunch?' },
      { who: 'Achilles', says: 'We must be. We have done nothing but climb since lunch.' },
      { who: 'Tortoise', says: 'Then whose sandwich crusts are these?' },
      { who: 'Achilles', says: 'Some climber who was here before us. With my handwriting on the wrapper.' },
      { who: 'Tortoise', says: 'What does it say?' },
      { who: 'Achilles', says: 'It says: “One more step and we can rest, Tortoise.”' },
    ],
  },
  sources: [
    { title: 'Gödel, Escher, Bach, the Introduction: A Musico-Logical Offering' },
    { title: 'L. S. and R. Penrose, Impossible Objects: A Special Type of Visual Illusion, British Journal of Psychology 49 (1958)' },
    { title: 'R. N. Shepard, Circularity in Judgments of Relative Pitch, Journal of the Acoustical Society of America 36 (1964)' },
    { title: 'Diana Deutsch, the tritone paradox', url: 'https://deutsch.ucsd.edu/psychology/pages.php?i=206' },
  ],
  plate: { paper: '#f1e6cf', ink: '#1d2a4d', accent: '#de5233', second: '#e0a63a', dark: false },
  seed: [2.9, 2.6, 1.7], seedRadius: 0.8,
  home: { focus: [0, 0.4, 0], yaw: Math.PI / 4, pitch: 0.66, dist: 25 },
} satisfies Chamber;
