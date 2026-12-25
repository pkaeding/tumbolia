# How to add a chamber
A chamber is two files that register themselves. `rising` is the worked example: read both of its files first.

1. **Words**: `src/content/chambers/<id>.ts`, default export `satisfies Chamber`. `src/content/types.ts` explains each field.
2. **Scene**: `src/chambers/<id>/index.ts`, exporting `build: Build`. `src/engine/kit.ts` explains the kit.
3. **Logic**: anything with a right answer goes in `src/core/<name>.ts` (no three, no DOM) with a test against a known value.
4. **Browser test**: `e2e/<id>.spec.ts`, using `e2e/helpers.ts`. It opens the chamber, works its toy, finds its secret and calls `fine()`.

Do not edit shared files for one chamber's sake. If the kit lacks something, say so in your report.

## The space
A ball of radius 40 about the origin, y up. The camera's home is `home` (focus, yaw, pitch, dist); its field of view is 42 degrees. A home distance of 18 to 28 suits most. Yaw 0 looks from +z.
The visitor scrolls from the skin of the ball (seeing everything from 40 away) to home, then on into the seed. **Nothing may stand between home and the seed**, and the seed must not hide the main thing. Make the seed belong to the scene: something holds it, carries it or grows it. It is drawn for you at `seed`, `seedRadius` (0.7 to 1.2).
The words cover the bottom left on wide screens and the bottom on phones. Keep the main thing in the middle.
Fill the space: a main thing, something near, and something far that fades into the paper (`kit.haze`).

## The look
- Solid things: `kit.ink({ color, density, round, glow })` with `kit.mesh`. `density` is lines per unit, 4 to 10. `round: true` for spheres, cones and cylinders. `InstancedMesh` works; instance colours work too. Do not clone an ink material, make another.
- Lamps, threads, letters: `flat(color, opacity?, add?)` and `thread(color)` from `src/engine/ink.ts`. Anything see-through must use these or `seeThrough()`, or outlines break.
- Use only the plate's four colours and pale or dark shifts of them. It is a print.
- Flat shaded, crisp silhouettes read best. Avoid thin tubes under 0.04 across.
- Text in the scene: draw it on a canvas texture with `Courier Prime` or `Gloock` (await `document.fonts.load`), on a `flat` material.
- Shadows reach 20 units about the origin.

## Behaviour
- `update(dt, t, here)` runs for the chamber you are in and the next one inward. When `here` is false make no sound.
- With `kit.calm`, nothing moves unless the visitor made it move. Nothing flashes more than three times a second.
- Under 400,000 triangles on low quality; scale crowds by `kit.quality.amount`.
- Sound goes through `kit.sound` (`pluck`, `blend`, `tick`, or `desk` for your own). It does nothing before the first touch. Schedule notes on `kit.sound.now`. Never needed to understand.
- `kit.letGo('a few words')` when the visitor stops, deletes or blows out something. `kit.secret('...')` when they find the chamber's secret: something you find by *doing* the chamber's idea.
- `controls()` is built afresh each time Play opens, so read the present state. Every control has a `data-toy` id. Everything that can be done by touching the scene can also be done from the panel, because not everyone can see or point.

## Voice
Write for someone who has never heard of any of this. Four places must need no background at all, and `tests/plain.test.ts` watches them:
- `wonder`: makes you want to touch it.
- `idea`: the whole chamber in one plain sentence. It opens Why.
- `play`: three things to do, in order. Name controls in curly quotes exactly as they are written on them.
- `why`: start from something the reader already knows (a biscuit cutter, a film with a dream in it), then the idea, then its name.
Technical terms belong in Dig, and are explained there. In the Play panel, show what the three steps need and fold the rest into `more(...)`.
Wonder first, plain words, short sentences, concrete things. British spelling. Show it, then name it. Speak to one curious person.
No em dashes, no "not just X but Y", no "testament", "nestled", "mind-blowing", "delve", "tapestry".
Nothing is copied from the book: no sentences, no dialogues, no figures. Credit ideas to who had them. Check facts; if you could not check one, leave it out. Links only to addresses you know are right.
The dialogue is new, 8 to 24 lines, and its *form* does the chamber's idea. Achilles and the Tortoise come from Zeno and Lewis Carroll and are free to use. The Crab, the Anteater and the rest are Hofstadter's: invent your own.
Escher's pictures are in copyright: name them, never imitate one closely.

## Looking at it
```bash
npx vite build --outDir /tmp/<id>-dist && npx vite preview --outDir /tmp/<id>-dist --port <yours> --strictPort &
URL=http://localhost:<yours> OUT=/tmp/<id>-shots node scripts/shots.mjs <id> <id>@0.2 <id>@0.8 <id>+play
SIZE=390x844 URL=... OUT=... node scripts/shots.mjs <id> <id>+play
```
Look with your own eyes, several times, and improve it each time. Would somebody stop scrolling for this? Is the idea visible before a word is read? Is there one clear thing to look at?

### Weighing it
`URL=... node scripts/measure.mjs <id>` prints triangles, draw calls, script time and flashes a second, which must stay under 3.

## Committing
Stage by name, then `scripts/commit.sh <slug> "<subject>" < decisions.md`, where the text is the "Key decisions": what you chose and why.
