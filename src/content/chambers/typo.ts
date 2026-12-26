import type { Chamber } from '../types';
export default {
  id: 'typo', name: 'The strand workshop', strands: ['G'],
  wonder: 'This row of letters is a set of instructions for building a machine. Watch what the machine does to the row of letters.',
  seen: 'A deep blue workshop hung with ribbons of letter tiles, A, C, G and T, that turn slowly in the dark. In the middle a long strand of the same tiles stands on a great toothed wheel. A small brass machine on many legs walks along the strand with a crooked crest of labelled blocks on its back, setting a partner tile on top of each letter as it goes. Above it a glass ball hangs in two rings.',
  idea: 'Every living thing carries instructions for building the machines that copy those same instructions.',
  play: [
    'Press “One that copies itself”, then “Run”. A small machine walks along the row of letters.',
    'Watch it put a partner on each letter. At the end there are two rows, and they say the same thing.',
    'Now tap a letter to change it, and run it again. What does the machine do this time?',
  ],
  hint: 'Press “One that copies itself”. Open “Other ways to change the letters”, press “One letter more”, and then “Run”. What is left behind?',
  why: [
    'Imagine a recipe for a robot. You build the robot from the recipe, and the first thing that it does is to pick up the recipe and copy it out. Now there are two recipes, and each can make a robot.',
    'That is what happens here. The machine is built from the letters. Each pair of letters stands for one part: step left, step right, cut here, start copying. When the parts are put together, the machine sets to work on the very letters that described it.',
    'So the row of letters does two jobs. It is the plan for the machine, and it is also the thing that the machine works on. Neither could get far without the other.',
    'Your own cells are doing this as you read. DNA is a very long row of four chemical letters. It holds the plans for tiny machines, and some of those machines copy DNA. Hofstadter made up this toy version, and called it Typogenetics.',
  ],
  ask: 'The machine is made from the strand, and the strand is made by the machine. Which one came first?',
  dig: [
    '# How letters become a machine',
    'Read the row of letters two at a time. There are sixteen possible pairs. Fifteen of them stand for a part of a machine, such as “step right” or “cut here”. The last one, AA, is a full stop. After it a new machine begins, so one row can hold the plans for several.',
    'Each part also bends the machine a little, to the left or to the right, or not at all. When all of the parts are joined, the machine has folded into a shape. The shape decides which letter it likes to start on. So if you change one letter, you may change what the machine does, or where it begins, or both.',
    '# The secret of the row that copies itself',
    'Every letter has a partner. A goes with T, and C goes with G. When the machine copies, it lays a partner on each letter. That ought to give you a new row that says something else. Here is the row that copies itself:',
    '> CAAAAAAACGTTTTTTTG',
    'Now write down its partners. C gives G, the seven A’s give seven T’s, and so on. The new row is read from the far end, as in real DNA. Read it that way, and it says exactly what the first one says. So a machine that lays down all of the partners has made a twin.',
    'Rows like this are rare. We tried every row of 12 to 20 letters whose partners spell the same row again. Two of them copy themselves in one go, and this is one of the two.',
    '# Does copying start by itself?',
    'In Play, open “Let a whole crowd of them loose”. Rows of letters float in a jar, and at every turn some of them fall apart. We filled the jar with 120 rows of random letters, and did so forty times. Each time, the jar was empty within 40 turns.',
    'Then we put in 119 random rows and just one that copies itself. In 32 jars out of 40, there was more of that one than of anything else after 60 turns. Nobody told the jar to like it. The others fell to bits. It did too, but it had left copies behind.',
    '# How careful must a copier be?',
    'Suppose that copying sometimes goes wrong. At every turn each good row makes one more, so one becomes two. Then a quarter of all the rows fall apart, which leaves one and a half on average. To keep going, at least two copies in three must be perfect. If they aren’t, the family shrinks and dies out.',
    'Each row has eighteen letters, and all of them must be right. That works out at about two mistakes in every hundred letters, and no more. We tried it with 20 jars each time. At 1.5 mistakes in a hundred, all 20 lasted for 80 turns. At 2 mistakes, 15 did. At 3 mistakes, none did.',
    'Manfred Eigen found this cliff in 1971. It is a real limit on life. The longer your instructions are, the more carefully they must be copied.',
    '# What this has to do with Gödel',
    'Hofstadter saw the same trick in two places. Gödel gave every sentence about numbers a number of its own. So sentences about numbers could be about sentences, and even about themselves. In a cell, every machine is written down as a row of letters. So machines that work on rows of letters can work on their own plans.',
    '# One more thing to try',
    'Take the row that copies itself and add one more letter at the end. An A will do (in Play, open “Other ways to change the letters” and press “One letter more”). Now it can’t make itself any more. See what it makes.',
  ],
  dialogue: {
    title: 'Proof',
    trick: 'The second half is a copy of the first, with one letter changed. Find the slip, and then ask again which of the two may stay.',
    lines: [...copy('now'), ...copy('not')],
  },
  sources: [
    { title: 'Gödel, Escher, Bach, Chapter XVI: Self-Ref and Self-Rep, where Typogenetics is set out' },
    { title: 'Francis Crick, On Protein Synthesis, Symposia of the Society for Experimental Biology 12 (1958)' },
    { title: 'Manfred Eigen, Selforganization of Matter and the Evolution of Biological Macromolecules, Naturwissenschaften 58 (1971)' },
    { title: 'L. Varetto, Typogenetics: An Artificial Genetic System, Journal of Theoretical Biology 160 (1993)' },
  ],
  plate: { paper: '#0f2030', ink: '#bfe6dc', accent: '#ff6d9b', second: '#f0b95a', dark: true },
  seed: [0, 9.2, -5], seedRadius: 0.95,
  home: { focus: [-0.8, 1.5, 0], yaw: 0.16, pitch: 0.2, dist: 25.8 },
} satisfies Chamber;

/** The dialogue makes a copy of itself, and the copier's hand slips once. */
function copy(word: string) {
  return [
    { who: 'Printer', says: 'Next! Are you the first?' },
    { who: 'Proof', says: `I am ${word} the first.` },
    { who: 'Printer', says: 'Is there another like you?' },
    { who: 'Proof', says: 'Word for word. You will hear from them shortly.' },
    { who: 'Printer', says: 'How shall I tell the two of you apart?' },
    { who: 'Proof', says: 'Listen for a slip. There is always one.' },
    { who: 'Printer', says: 'And if I miss it?' },
    { who: 'Proof', says: 'Then we are the same, and you have had this conversation before.' },
    { who: 'Printer', says: 'I have shelf room for one. The first may stay. The other goes on the fire.' },
    { who: 'Proof', says: 'Then you know what to do with me.' },
  ];
}
