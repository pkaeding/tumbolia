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
  hint: 'Make the strand that copies itself one letter longer, and run it. Then look hard at what it leaves behind.',
  why: [
    'Imagine a recipe for a robot. You build the robot from the recipe, and the first thing that it does is to pick up the recipe and copy it out. Now there are two recipes, and each can make a robot.',
    'That is what happens here. The machine is built from the letters. Each pair of letters stands for one part: step left, step right, cut here, start copying. When the parts are put together, the machine sets to work on the very letters that described it.',
    'So the row of letters does two jobs. It is the plan for the machine, and it is also the thing that the machine works on. Neither could get far without the other.',
    'Your own cells are doing this as you read. DNA is a very long row of four chemical letters. It holds the plans for tiny machines, and some of those machines copy DNA. Hofstadter made up this toy version, and called it Typogenetics.',
  ],
  ask: 'The machine is made from the strand, and the strand is made by the machine. Which one came first?',
  dig: [
    'There are sixteen pairs of letters. Fifteen are parts and one, AA, is a full stop, so a strand can hold plans for several machines. Each part also bends the machine left, right or not at all. When the machine has folded, the way its last part points decides which letter it likes to land on. So changing one letter can change what the machine does, where it starts, or both.',
    'A partner always pairs A with T and C with G. The partner runs the other way, so it is read from the far end. Now look for the trick in the strand that copies itself:',
    '> CAAAAAAACGTTTTTTTG',
    'Read its partner backwards and you get the same eighteen letters. A machine that lays down a whole partner has therefore made a twin. We searched every strand of 12 to 20 letters that is its own other half, landing at the first or the last letter the machine likes. Two copy themselves in one go. This is one of them.',
    'Does copying arise by itself? In our jar it does not. Forty times we began with 120 strands of eighteen letters written blind. Every jar was empty within 40 turns. But put a single copier in among 119 blind strands, and in 32 jars out of 40 it was the commonest thing there after 60 turns. Nobody told the jar to like copiers. The rest fell to bits, and it did not.',
    'Then let the copying slip. Each turn a quarter of the strands fall apart, so two copies leave one and a half on average, and all eighteen letters must be right. That allows about 2.2 slips in a hundred letters, and no more. In the jar, 20 colonies out of 20 lasted 80 turns at 1.5 in a hundred, 15 at 2, one at 2.5, and none at 3. Manfred Eigen found this cliff in 1971. It limits how long a message can be if life is careless with it.',
    'Now the braid. Gödel gave every formula a number, so that arithmetic, which talks about numbers, could be made to talk about formulas. A cell gives every protein a strand, so that proteins, which work on strands, can be made to work on their own descriptions. Biologists call the way from DNA to RNA to protein the Central Dogma. Hofstadter set the two side by side: strand and number, protein and statement, and at the end of each road something that refers to itself.',
    'One more thing to try. Give that copier one letter too many, at the end: an A will do. It can no longer make itself. See what it makes.',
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
