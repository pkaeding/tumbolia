# Tumbolia: a strange loop you can walk into

> Tumbolia is Douglas Hofstadter's word for the place where things go when they stop:
> hiccups once they are cured, flames once they are blown out.

Eleven chambers, each one hidden inside another. Fly into the small bright thing in the
middle of a chamber and it becomes the next chamber. Keep going inward and you arrive
back where you began. Along the way: a stair and a tune that climb for ever, a canon that
reads the same backwards, a garden where theorems grow, a colony that knows what no ant
knows, a machine that may never stop, and a sentence that speaks about itself.

A companion to, and a love letter to, *Gödel, Escher, Bach: An Eternal Golden Braid* by
Douglas R. Hofstadter. The words, pictures and code here are new. Read the book.

Sibling of [Somnium](https://github.com/pkaeding/somnium), a dream of the night sky, and
[Ogygia](https://github.com/pkaeding/ogygia), voyages to the ancient world.

```bash
npm install
npm run dev        # then open the address it prints
```

## Working on it
```bash
npm test                              # the logic, the music and the loop, in seconds
npm run e2e -- --trace off            # the whole loop in a real browser
git config core.hooksPath .githooks   # once per clone: code commits need a prompt log entry
```
- [docs/SPEC.md](docs/SPEC.md): what it is for and how it is put together
- [docs/PROGRESS.md](docs/PROGRESS.md): what is done and what is next
- [docs/CREDITS.md](docs/CREDITS.md): sources and rights
- [prompts/](prompts): the prompts that produced the code ([method](https://jackdanger.com/promptlog/))

## Publishing
`publish-gh-pages.yml` tests, builds and publishes each push to `main`. It has to be put
in place by hand, once:

```bash
mkdir -p .github/workflows && git mv publish-gh-pages.yml .github/workflows/
```

Then choose **GitHub Actions** under Settings > Pages > Source.
