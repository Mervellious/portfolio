# Merve Uzuner, Portfolio

My UX/UI design portfolio: a one-page homepage (hero, Projects, My story, What I bring, CV, How I work with AI) plus case study pages. Plain HTML, CSS and vanilla JavaScript: no frameworks, no build step.

## How to run

- **Locally:** double-click `index.html`, or open it from your browser (File → Open). That's it.
- **Live preview while editing (optional):** use the VS Code "Live Server" extension and click "Go Live".
- **GitHub Pages:** push the folder to a repository, then go to Settings → Pages → Deploy from branch → `main` / root. All paths are relative, so it works as is.

Fonts (Geist and Instrument Sans) load from Google Fonts, so you need an internet connection to see them. Offline, the page falls back to system fonts.

## Files

```
index.html               the homepage
work/dreamlab.html       the Dreamlab case study
work/waitwell.html       the WaitWell case study
studio.html              the Studio page: a hand-drawn studio with the wall images on top
assets/css/base.css      reset, design tokens (colours, fonts, gutter, side menu width), shared text styles
assets/css/layout.css    shared parts (header, side menu, footer) + homepage sections (hero, My story…)
assets/css/work.css      the homepage's Projects section (WaitWell, Dreamlab) + the CV row's hover peek
assets/css/cv.css        the homepage's "View my CV" row and CV sheet
assets/css/case.css      patterns shared by the case study pages
assets/css/studio.css    the Studio stage and wall frames
assets/css/sheet.css     the work sheets and artwork sheets (home page About tiles, Studio)
assets/js/main.js        hero typed word, side menu, project video and scroll movement (homepage), hero video, screen strips, CV sheet
assets/js/reveal.js      scroll reveal on the case study pages
assets/js/sheet.js       the work sheet (<dialog>): the home page's About tiles and the Studio wall items open it
assets/cv/               the CV: cv.png (shown in the sheet), CV_Merve_Uzuner.pdf (download), cv-peek.png (hover peek)
assets/img/covers/       the WaitWell cover (the case page's og:image)
assets/img/research-note.png  the handwritten note under the last About paragraph (it slides up each time it comes into view, main.js)
assets/img/dreamlab/     Dreamlab case study images, and the homepage laptop (dreamlab_desktop.png)
assets/img/waitwell/     WaitWell case study images (screens/ also gives the homepage's three phones)
assets/img/studio/       studio-bg.svg (the drawing), the artworks and the work sheet images
assets/video/dreamlab/   the homepage project video, the case study hero video and the patient flow video, with posters
assets/video/waitwell/   the WaitWell hero video and its poster
```

Handoff note: "How I work with AI" sits on the page background, after the full-width AI tools ticker. The heading sits in the left column, like What I bring (above the content below ~1092 px). From top to bottom: an intro paragraph; the prompting techniques as tilted pills next to the prompt checklist with tick badges (side by side from 1100 px); then three principle cards (3 across, slightly tilted, from 1200 px). Below those widths each row stacks. It is no longer notebook-style, and the notebook styles (paper, ruled lines, red margin line) have been removed from the site.

## Adding a page that uses the side menu

Put `<div class="side-menu-anchor">` with the `<aside class="side-menu">` inside it where the menu should start (right after the hero on the homepage and on a case study page). `main.js` pins the menu when that anchor reaches the top of the screen. Mark sections with `data-nav="work|about"` (matching each menu link's `data-nav-link`) and dark sections with `data-dark`.

## Homepage hero

The hero types one word at a time after "I'm a/an", with a sentence under it: designer, maker, thinker, observer. The four words and sentences are written in `index.html` (the `.hero-variant--ghost` copies); `main.js` reads them from there, so to change one, edit it in the HTML. The ghost copies are invisible but take up space, so the hero never changes size while the word changes. Screen readers get the h1's `aria-label` and the hidden list under it instead of the animation. With "reduce motion" on, the words just swap, with no typing.

Every page has the same header: the blue dot (back to the top of the homepage), then Work, Studio, About and Contact, on the right. From 900 px it scrolls away with the page and the side menu takes over once the hero has scrolled off; below 900 px it's sticky.

## Homepage projects

The Projects section (`id="work"`) has one row per case study: title, description, "Case study" and the arrow link on the left, the mockups on the right (both link to the case study).

- **WaitWell:** three phone screens from `assets/img/waitwell/screens/`, stacked by `.mockup--left`, `--right` and `--main` in `work.css`. To change a screen, change the `src` (keep the 532 × 1003 size).
- **Dreamlab:** a laptop and a phone. The laptop is `assets/img/dreamlab/dreamlab_desktop.png` (transparent background). The phone is the looping video `assets/video/dreamlab/dreamlab_cover.mp4`, with `dreamlab_cover-poster.jpg` (its first frame) as its poster; the video's background isn't transparent, so `work.css` clips it to the phone's shape (`.project-video`). If you re-export the video with a different phone size or position, update that clip. `main.js` plays it only while it's on screen, and never with "reduce motion" on (the poster shows instead).

**Scroll movement (900 px and wider):** as a row passes through the screen, its text moves from 100 px below to 100 px above its place, the mockups from 150 px below to 150 px above, and the images shrink from 1.1 to 1. The values glide towards their targets (10% of the distance per frame), so the movement goes on smoothly for about a second after you stop scrolling. It's off below 900 px, with "reduce motion" on, and for a row whose mockups have wrapped under its text. Add `?debug` to the address (`index.html?debug`) to see in the console whether it's on or off, and why.

## Studio wall items

The wall items in `studio.html` are buttons with an image inside. Each one's position and size come from the drawing's pixels (`--x`, `--y`, `--w`, `--h` on the button, on the original 1600 × 900 area, the middle of the 2400 × 900 drawing), and `--tilt` turns it slightly.

- **Artworks (ART 1–6):** `class="studio-frame studio-art"`. The sheet shows the button's image uncropped, with `data-title` and `data-note` as the handwritten text beside it. Keep the button's `aria-label` and the image's `alt` in line with them.
- **Work boxes (the strip, 1–5):** `class="studio-frame studio-work"` with `data-sheet="elle"` and so on. Each sheet's title, captions and images come from the `SHEETS` object in `assets/js/sheet.js` (styles: `assets/css/sheet.css`). The images are in `assets/img/studio/` (`work1_cover.jpg`, `work1_a.jpg`…).

On desktop the drawing fills the screen below the header at full height. It is sized so the safe zone, x −170 to 1580 of the drawing, always fits the width; the blank paper and lines beyond it are cropped. Below 960 px wide the stage is 960 px wide and scrolls sideways.

## CV

The homepage's "View my CV" button (after What I bring; `id="cv"` is on the box around it) opens the CV sheet. The footer CV links open it too: `#cv` on the homepage, `index.html#cv` (or `../index.html#cv`) on the other pages, which scrolls to the button and opens the sheet straight away.

The sheet shows `assets/cv/cv.png` (the whole CV as one tall image, 1630 × 4466 px: the PDF's pages joined, without the page break), and the "Download PDF" link downloads `assets/cv/CV_Merve_Uzuner.pdf` (saved under that name). The hover peek is `assets/cv/cv-peek.png`: the top of cv.png at 312 × 441 (the 156 × 220 peek at 2×). To update the CV:

1. Replace `cv.png` and `CV_Merve_Uzuner.pdf` (keep the names).
2. Make a new `cv-peek.png`: crop the top of cv.png to the 312 : 441 shape (full width) and resize it to 312 × 441.
3. If cv.png's size changed, update `aspect-ratio` in `.cv-pages > .cv-page` (assets/css/cv.css) to its width / height.
4. Raise the `?v=` number on the three paths (`CV_PAGES` and `CV_PEEK` in assets/js/main.js, the Download link in index.html) so browsers don't show the old CV from cache.

## How the side menu works (desktop, 900 px and wider)

- Its main items are Work, Studio, About and Contact. The blue dot at the top links to the top of the homepage.
- Sub-lists are drawn as a tree (a thin blue line with a tick to each sub-item), inside the main nav right under their item:
  - Homepage: under About (Background, which links to My story; What I bring, CV, How I work with AI). It slides open only while About is the current item, and closes again after.
  - Case study pages: "On this page", under Work, always open. A sub-item's own sub-headings (e.g. Research's) slide open as a smaller tree only while that sub-item is current.
  - The sub-item whose section is in view is blue.
- It appears once the hero heading has scrolled clear of it on the homepage (`data-pin-after=".hero-title"` on the anchor), and once the hero has scrolled away on the case study pages. When it reaches the top of the screen it becomes `position: fixed`, and it fades out before the footer.
- While it's pinned, the header nav is hidden.
- An IntersectionObserver turns it white over the blue My story box and the blue AI tools band (each item separately, line and ticks too).
- The current section's item is blue (ink over the blue My story box, where the other items are white).
- Below 900 px there is no side menu. The header is sticky instead.

## Cache-busting

The pages load the changed CSS and JS with a `?v=` number (for example `main.js?v=3`). When you change one of those files, raise its number on every page that loads it, so visitors don't get the old file from their browser's cache.

## TODO

- Dreamlab: re-export the site map and task flow images, which still say "clinician"
