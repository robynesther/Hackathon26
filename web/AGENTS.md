## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## SEA web conventions (read before editing)

- Product truth: `../PRODUCT.md` (written for the hackathon; this site is the SEA network site: events, clubs, join). Visual system: `../DESIGN.md` + `../design-system/` (imported via the `@ds` alias, never copied). Spanish only.
- Layout: every page is `Base.astro` → `<section class="sec">` → `<div class="col grid">` → blocks (`.blk`, `.blk--ink`, `.blk--red`) placed with `--x/--y` (16 cols, ≥1072px) and `--x12/--y12` (12 cols, 816–1071px); phones stack. Add `.snap` so heights round to whole cells. One red block per screen. No red text/marks on ink. Square corners. Mono speaks, Sans reads.
- Shared pieces: `src/components/ui/*` (Icon, Icons sprite, SampleTag), `EventCard.astro`, `ClubCard.astro`, `src/styles/site.css` (`.blk--link` pressable block, `.datebox`, `.chip`, `.stretch`, `.link-arrow`), `src/styles/motion.css` (`data-press`, `data-wipe`, `data-reveal` + `--d`). Don't edit shared files from a feature branch of work; put feature CSS in the component's `<style>`.
- Data: only through `getRepo()` (`src/lib/repo`) and types in `src/lib/domain/types.ts`. Placeholder data is `sample: true` and shows `<SampleTag>`. Dates: ISO UTC + `timeZone`, format with `src/lib/dates.ts`.
- Copy: `src/i18n/es.ts`. Tú, short, concrete, no corporate words, no invented figures.
- React islands: plain CSS, `motion` for animation, `react-aria-components` for dialogs/tabs/combobox, call `relayout()` from `src/lib/grid.ts` after height changes. Respect `prefers-reduced-motion`.
- Check: `npx astro check` and `npx astro build` must pass.
