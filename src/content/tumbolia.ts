import type { Chamber } from './types';
/** Not in the loop, and not on the map until you have been. */
export const TUMBOLIA: Chamber = {
  id: 'tumbolia', name: 'Tumbolia', strands: [],
  wonder: 'So this is where they go.',
  seen: 'A dusk without a floor. Hundreds of dead light bulbs turn slowly around a single lit candle, and among them float flames with no candles. Everything you have let go is here, each in a bulb of its own.',
  play: ['Touch a dark bulb and it will remember for a moment. The larger ones are yours. When you are ready to be somewhere again, scroll, or press Back out.'],
  why: [
    'You got here by stopping. Nothing on the way pointed to it, because it is not on the way.',
    'We say that a flame goes out, and that a hiccup goes away. Our words insist that whatever ends must have gone somewhere. Ask where, and the question turns to smoke. Hofstadter gave the nowhere they go to a name, and once a place has a name it is very hard not to picture it.',
    'A tune, a flame, a whirlpool, a game of chess: none is a thing. Each is something that other things are doing. When they stop doing it nothing has been taken away, and yet something is gone.',
  ],
  ask: 'If you are something that a great many cells are doing, where do you go when you are asleep?',
  dig: [
    'A flame is a pattern that gas passes through. No part of it stays for longer than a moment, but the flame stays. The same is true of a wave, a river, a colony of ants and most of your own body.',
    'So there are two honest answers to “where did it go?” One is that nothing went anywhere, for nothing was ever there but wax and air. The other is that the pattern was real, as real as anything we care about, and has ended. Much of the book you are standing in is an attempt to hold on to both.',
    'What you see here is kept in this browser and nowhere else. If you clear this site’s data, all of it will go to Tumbolia.',
  ],
  dialogue: {
    title: 'Out',
    trick: 'Each line is shorter than the one before it. The last speaker does not stop talking. The talk simply goes out.',
    lines: [
      { who: 'Achilles', says: 'Tortoise, I had a perfectly good hiccup a moment ago and I seem to have put it down somewhere.' },
      { who: 'Tortoise', says: 'Have you looked in the last place you had it, which I believe was your chest?' },
      { who: 'Achilles', says: 'It is not there. I held my breath, and when I let go, so did it.' },
      { who: 'Tortoise', says: 'Then it is here, with the flames and the ends of songs.' },
      { who: 'Achilles', says: 'It is very quiet, for a place with songs in it.' },
      { who: 'Tortoise', says: 'Only the ends of them, I said.' },
      { who: 'Achilles', says: 'And how do we get out?' },
      { who: 'Tortoise', says: 'Out? We are out.' },
      { who: 'Achilles', says: 'Oh.' },
      { who: 'Tortoise', says: '' },
    ],
  },
  sources: [{ title: 'Gödel, Escher, Bach, where the word is first spoken by one of its characters' }, { title: 'Michael Faraday, The Chemical History of a Candle (1861)', url: 'https://www.gutenberg.org/ebooks/14474' }],
  plate: { paper: '#1d1a30', ink: '#ece2f7', accent: '#ffb35c', second: '#8a94e6', dark: true },
  seed: [0, 0, 0], seedRadius: 1,
  home: { focus: [0, 0, 0], yaw: 0.3, pitch: 0.12, dist: 21 },
};
