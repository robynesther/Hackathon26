---
version: 1
slug: "web-src-pages-index-astro"
primary_target: "web/src/pages/index.astro"
related_targets: []
---

# Surface brief: SEA web · portada (/)

Scope: landing of the SEA network site (Astro + React, `web/`). Mode: Persuade.
Audience: university students (UC3M, Comillas/ICADE, UCJC, UPM, UPV) arriving on phones from Instagram/WhatsApp; secondary: club leads.
Job: understand SEA in 5 s (red de clubs de emprendimiento entre universidades), find their uni, act: Únete a SEA (estudiante) or ver eventos. Club path: Registra tu club.
Proof: the member universities themselves, real upcoming events (placeholder data labelled Ejemplo until the DB is live). No invented figures, logos, photos or testimonials.
Constraints: DESIGN.md world (poster on grid, ink/white/one red, Noto Sans Mono speaks, Noto Sans reads, no red on black, whole cells). Spanish only. WCAG 2.2 AA, reduced motion. User wants a reactive page with motion and fluidity.

## Direction contract

THESIS: The member universities ARE the poster. The first viewport is a wall of giant acronyms on the grid, not a headline-over-buttons hero with a logo strip underneath.

OWN-WORLD: Paper ground with visible 80/64/48 px grid; acronyms in Noto Sans Mono 600 at mega scale, cropped by their cell edges; cells alternate paper and ink; exactly one red block per screen; hard 5 px lift only on pressables; square corners; tags carry facts.

STORY: The visitor sees their own university in huge type, reads "Emprender no se hace solo.", learns each acronym hides a club and its next event, browses upcoming events and clubs, then joins (student) or registers a club.

FIRST VIEWPORT: Desktop 16 cells: acronym cells UC3M / UPM / UPV / UCJC / COMILLAS / CUNEF fill rows 1-6 at 4-6 cells wide each; a red block (cols 7-14, rows 3-5) carries the rotating h1 ("Hazlo como SEA." / "Spanish Entrepreneurship Association" / "SEA", with a visible Pausar; the user supplied the "Hazlo como SEA" / "Sea como sea" slogans), the line "Emprender no se hace solo." moved into the support lead and the primary "Únete a SEA" (ink button) plus "Ver eventos"; a "+ la tuya" cell closes the wall. Acronyms run past the cell padding and the cell crops their foot. Hover on an acronym flips its cell (touch goes straight to the club) to show club name + next event. Phone: acronyms stack two per row, red block first after the first row.

FORM: "Las siglas son el póster", position 5 on my ordered list of 7, dealt by the roll (indices 4-6) and locked by the user. seed: seed:a8532e88e5641d84 (.impeccable/questions/roll.json)

SIGNATURE INTERACTION + MOTION: "Pegar el póster": on load the acronym cells arrive lifted 5 px with their hard shadow and press onto the wall in a diagonal x+y stagger (40 ms), once. Acronym cell flip on hover/focus. Astro view transitions morph an event block into its detail page. Motion inside islands (filters reorder with layout animation). Everything rests under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
