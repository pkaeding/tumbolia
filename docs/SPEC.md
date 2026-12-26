# Tumbolia: a strange loop you can walk into

> Hofstadter's word for where things go when they stop: hiccups once cured, flames once
> blown out.

## Goal
Make people *feel* the ideas of *Gödel, Escher, Bach* before anyone explains them, and
leave them wanting the book. The test of success is a visitor who says "wait, how am I
back here?" and then goes round again to find out.

## The shape of the world
Eleven chambers in one cycle. Each holds the next as a small object, its **seed**. To
travel you fly into the seed: it grows, surrounds you, and is the next chamber. The last
chamber's seed is the first chamber. So you can go inward for ever, or outward for ever,
and either way you come home. No screen says so until it has happened to you once.

| # | id | Chamber | What you meet | Strange thing in it |
|---|---|---|---|---|
| 1 | `rising` | The stair that only climbs | An impossible stair, an endlessly rising canon | Ever up, and back at the start |
| 2 | `crab` | The crab's ribbon | Bach's crab canon on a Möbius band | One tune is its own companion, backwards |
| 3 | `mu` | The MIU garden | A tree of theorems that grows as you apply rules | You can only answer the puzzle by leaving it |
| 4 | `figure` | Figure and ground | Tilings with no background; primes as what is left over | A shape defined only by what it is not |
| 5 | `recursion` | The wood of G | Self-made trees, the Q sequence, the butterfly graph | Order that contains itself |
| 6 | `record` | The record that breaks its player | A phonograph and records cut to shatter it | For every player there is such a record |
| 7 | `ants` | The colony | Ants that carry a message none of them can read | Meaning lives on one level only |
| 8 | `typo` | The strand workshop | Strands that are both the program and the data | One that copies itself |
| 9 | `halting` | The machine that may not stop | BlooP and FlooP, wondrous numbers | No machine can tell in advance |
| 10 | `godel` | The sentence | Numbering, quining, and building G by hand | It says that it cannot be proved |
| 11 | `mirror` | The mirror | Video feedback, tangled levels, a self | The thing looking is the thing seen, and inside it is chamber 1 |

**Tumbolia** is not on the map. Things a visitor stops, deletes or blows out are kept
there. It is reached by letting go: when you have let enough things go and then do nothing
for a while, you are offered the way in. It is only an offer: nobody is moved who did not ask
to be. Everything you lost is there, drifting. It appears on the map afterwards.

## What you do here
- **Move.** Drag to look, scroll or pinch to go in and out. "Further in" and "Back out"
  buttons and keys do the same. A map jumps to any chamber.
- **Layers.** Every chamber has three, and none is locked:
  1. **Play**: something moves when you touch it, with no words needed.
  2. **Why**: a few short sentences and the idea's proper name.
  3. **Dig**: the real thing. A derivation the site checks, a program it runs, a sentence
     you build.
- **Voices.** A quiet narrator, and one new dialogue per chamber. A dialogue must *do*
  its idea: a palindrome in the crab chamber, one that calls itself in the wood, one that
  runs out of page in the halting chamber. Speakers are Achilles and the Tortoise (from
  Zeno and Lewis Carroll) and others of our own.
- **Sound.** Made live in the browser. Silent until the visitor asks for it, with an off
  switch always in sight, and never needed to understand anything.
- **Secrets.** At least one per chamber, found by acting on the chamber's own idea.
  Found secrets are kept in this browser only. Nothing needed is hidden: a secret is a
  gift, not a gate.

## Acceptance criteria
### The loop
- Eleven steps inward from any chamber return to it, with no visible jump, for any number
  of laps. The same outward. Precision does not degrade: the camera's numbers stay within
  one chamber's range for ever.
- Deep links `#/<id>` and a map. Back and forward buttons work.

### Every chamber
- All three layers, a dialogue, a secret, sources, and a text account of the scene for
  people who cannot see it.
- At least one toy that changes the picture. All facts it shows come from `src/core`.
- Unit tests for its logic, and a browser test that it opens and its toy works.

| Chamber | Must also |
|---|---|
| `rising` | Loudness curve lets the tune climb an octave and match its start exactly |
| `crab` | One marker runs both ways along the band and the parts agree with Bach's |
| `mu` | Visitor derives strings; MU is never reachable; the mod 3 reason is discoverable |
| `figure` | Tiles cover the plane without gaps or overlaps; tile and gap can swap roles |
| `recursion` | G, H and Q drawn from their own definitions |
| `record` | For any player the visitor designs, a breaking record is made |
| `ants` | Pattern readable from afar, invisible close up, and it survives losing ants |
| `typo` | Strands run by the published rules; visitor can edit and run one |
| `halting` | Visitor's program runs with a step budget and can be stopped (it goes to Tumbolia) |
| `godel` | Each step of building G is a real operation on strings and numbers |
| `mirror` | Feedback responds to the visitor; leads into chamber 1 |

## Principles
1. **True underneath.** A toy may be playful, but it computes the real thing. Simplifying
   is allowed, and the Dig layer says where we did it.
2. **Show it, then name it.** Never the other way round.
3. **Scales to the hardware.** Phones and weak laptops get smooth first, then rich.
   Quality steps down by itself; `?q=low|medium|high` forces it.
4. **Private and offline.** No network calls beyond the site's own files.
5. **Everyone aboard.** Keyboard, screen reader, touch, reduced motion (crossings become
   fades), captions for sound, no flashing over three times a second.

## Rights
- M. C. Escher's pictures are in copyright. We name them and never reproduce, trace or
  closely imitate one. Our stairs, tiles and mirrors are our own geometry of ideas that
  belong to everybody (Penrose stairs, tessellations, feedback).
- Bach's notes are in the public domain. The encoding is ours.
- The book's prose, dialogues and figures are never copied. Formal systems and sequences
  are ideas, credited to Hofstadter where he devised them.
- No photographs or recordings without a licence listed in `docs/CREDITS.md`.

## Architecture
Vite, TypeScript, three.js. Static files with relative paths.

| Folder | Holds | May import |
|---|---|---|
| `src/core` | Pure logic: formal systems, sequences, music, the loop. No three, no DOM | nothing |
| `src/content` | Words: layers, dialogues, sources. Plain data | `core` types |
| `src/engine` | Renderer, nested loop, camera, quality, sound | `core`, three |
| `src/chambers` | One folder per chamber: its scene and toys | `engine`, `core`, `ui` widgets |
| `src/ui` | Panels, map, routing, what is let go | `content`, `core` |

Chambers register by being in the folder (`import.meta.glob`).

### The nested loop
Every chamber is built in its own units inside a ball of radius 40, and is always drawn in
those units, so nothing loses precision however far you go. Its seed is a small ball. The
seed's skin is a window: the next chamber is drawn first, with the camera moved into that
chamber's units, and the skin shows that picture exactly in place. When the camera reaches
the skin the window fills the view, so stepping through changes nothing you can see.
Where you are is one number, `depth`, which counts chambers and has no end either way.
`src/engine/journey.ts` holds the mathematics and `src/engine/theatre.ts` the drawing.

### The look
Everything is an engraving. Light becomes lines (`src/engine/ink.ts`), edges are inked and
the paper has a grain (`src/engine/passes.ts`). Each chamber is a plate of its own: a paper,
an ink and two colours. Pale plates and dark scratchboard plates take turns, so each seed
stands out from the chamber that holds it.

## Testing
- `tests/`: core against published values; invariants; content rules; import rules.
- `e2e/`: the full loop both ways, each chamber and its toy, axe checks, phone size.
