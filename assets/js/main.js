/* =========================================================
   main.js
   1. Hero: the typed word (homepage)
   2. Side menu: pins on desktop, adapts its colour,
      highlights the section in view
   3. Row peeks ("View my CV"): hide the peek if it doesn't fit
   4. Case study hero video: height limit below the header
   5. Screens strip arrow buttons (case studies)
   6. CV: "View my CV" row + CV sheet (homepage)
   7. Project video (homepage): plays on screen, not with reduced motion
   8. Projects: text and mockups scroll at their own pace (homepage, desktop)
   9. About: the big headings slide up into view (homepage)
   10. Image viewer: screens open large over the page (case studies)
   11. About photo strip: fades only while a tile is on screen (homepage)
   12. Blue dot journey: keyboard focus on a row that hasn't opened yet (homepage)
   13. Smooth scrolling with Lenis (homepage, blue dot journey only)
   ========================================================= */

'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// The home page's blue dot journey (journey.css) runs: 1200px and up,
// motion allowed, and a browser with scroll-driven animations
const journeyWide = window.matchMedia('(min-width: 1200px)');
const journeyOn = () => document.querySelector('.journey-dot') !== null && journeyWide.matches &&
  !reducedMotion.matches && CSS.supports('animation-timeline: view()');
// Its smooth scrolling (Lenis, section 13), while it runs
let journeyLenis = null;

// Debug messages in the console: off by default.
// Add ?debug to the address to turn them on (e.g. index.html?debug).
const DEBUG = new URLSearchParams(window.location.search).has('debug');


/* =========================================================
   1. Hero: the typed word (homepage)
   The four words and sentences come from the hidden "ghost" copies
   in index.html. The live copy types a word letter by letter, then
   its sentence fades in, holds, and both fade out; the next word is
   swapped in while they're hidden.
   Off screen: the loop stops (no timers left running). Each time the
   heading comes back into view (scrolling back up, or the Back button
   restoring the page), it starts over from the first word.
   Reduced motion: no typing, the word and sentence just swap.
   ========================================================= */
function initHeroWords() {
  const live = document.querySelector('.hero-variant--live');
  const ghosts = document.querySelectorAll('.hero-variant--ghost');
  if (!live || !ghosts.length) return;

  const article = live.querySelector('.hero-article');
  const word = live.querySelector('.hero-word');
  const sentence = live.querySelector('.hero-sentence');

  const items = Array.from(ghosts).map((ghost) => ({
    article: ghost.querySelector('.hero-article').textContent,
    word: ghost.querySelector('.hero-word').textContent,
    sentence: ghost.querySelector('.hero-sentence').textContent
  }));

  // Timings (ms)
  const START = 400;          // first word, after load
  const LETTER_GAP = 90;      // between letters
  const LETTER_TIME = 300;    // one letter's fade + rise
  const SENTENCE_TIME = 400;  // sentence fade + rise
  const HOLD = 3200;          // word + sentence fully shown
  const FADE_OUT = 400;
  const HIDDEN_WAIT = 450;    // after fading out, before switching
  const BEFORE_TYPE = 350;    // after switching, before typing

  let index = 0;
  let fadeOuts = [];          // the running fade-out animations
  let timers = [];            // pending timeouts, cleared by stop()

  // setTimeout that stop() can cancel
  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  // Put item i in the live copy, one <span> per letter
  function show(i) {
    article.textContent = items[i].article;
    sentence.textContent = items[i].sentence;
    word.textContent = '';
    for (const char of items[i].word) {
      const letter = document.createElement('span');
      letter.className = 'hero-letter';
      letter.textContent = char;
      word.appendChild(letter);
    }
  }

  function next() {
    index = (index + 1) % items.length;
    show(index);
  }

  function type() {
    // The fade-out kept the word and sentence hidden until now
    fadeOuts.forEach((animation) => animation.cancel());
    fadeOuts = [];
    live.classList.add('is-running');

    if (reducedMotion.matches) {
      later(() => { next(); type(); }, HOLD);
      return;
    }

    const letters = word.querySelectorAll('.hero-letter');
    const count = letters.length;   // local, so the last letter's delay is right
    letters.forEach((letter, i) => {
      letter.animate(
        [{ opacity: 0, transform: 'translateY(.25em)' }, { opacity: 1, transform: 'none' }],
        { duration: LETTER_TIME, delay: i * LETTER_GAP, easing: 'ease-out', fill: 'backwards' }
      );
    });

    // The sentence starts when the last letter has landed
    const sentenceDelay = (count - 1) * LETTER_GAP + LETTER_TIME;
    sentence.animate(
      [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: SENTENCE_TIME, delay: sentenceDelay, easing: 'ease-out', fill: 'backwards' }
    );

    later(hide, sentenceDelay + SENTENCE_TIME + HOLD);
  }

  function hide() {
    // fill: 'forwards' keeps them hidden until type() cancels it
    fadeOuts = [word, sentence].map((el) =>
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_OUT, easing: 'ease', fill: 'forwards' })
    );
    later(() => {
      next();
      later(type, BEFORE_TYPE);
    }, FADE_OUT + HIDDEN_WAIT);
  }

  // Stop everything: timers, and the letter / sentence / fade animations
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    live.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    fadeOuts = [];
  }

  // Start over from the first word. Without .is-running the live word
  // and sentence are hidden (CSS) until type() runs.
  function start() {
    stop();
    index = 0;
    live.classList.remove('is-running');
    show(0);
    if (reducedMotion.matches) type();
    else later(type, START);
  }

  // Runs while the heading is on screen, starts over when it comes back
  let onScreen = false;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === onScreen) return;
    onScreen = entry.isIntersecting;
    if (onScreen) start();
    else stop();
  }).observe(live.closest('.hero-title'));

  // Back button: the page comes back from the browser's cache as it was
  // left, so start over if the heading is on screen
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && onScreen) start();
  });
}


/* =========================================================
   2. Side menu (desktop only, hidden by CSS below 900px)
   ========================================================= */
function initSideMenu() {
  const menu = document.querySelector('.side-menu');
  const anchor = document.querySelector('.side-menu-anchor');
  if (!menu || !anchor) return;

  // Main links only (the sub-lists sit inside .side-nav too)
  const links = menu.querySelectorAll('.side-nav > a');
  const darkSections = document.querySelectorAll('[data-dark]');
  const navSections = document.querySelectorAll('[data-nav]');

  const footer = document.querySelector('.site-footer');
  // Case study pages: the menu stays hidden until it pins (the header nav is enough)
  const revealOnPin = menu.hasAttribute('data-reveal-on-pin');

  /* --- a. Pin, show and hide the menu ---
     Pin: the menu starts at its anchor (absolute): after the hero on the
     homepage, right after the header on a case study page. When the anchor
     reaches the top of the screen, the menu becomes fixed.
     Hide: the menu never sits on top of the footer. As soon as the footer's
     top edge reaches the menu's bottom edge, it fades out; scrolling back
     up fades it in again. Hiding only changes opacity/visibility, never
     the layout, so the two edges can't push each other back and forth
     (no flicker at the threshold).
     We use the scroll event rather than an IntersectionObserver because it
     runs before each frame is drawn, so pinning and hiding are never a
     frame late. Same code for both pages.
     data-pin-after=".hero-title" (homepage): pin earlier, as soon as that
     element has scrolled up to 16px above the menu's first item (the red
     dot), so the menu never sits on top of the hero heading. */
  const pinAfter = anchor.dataset.pinAfter ? document.querySelector(anchor.dataset.pinAfter) : null;
  const firstItem = menu.querySelector('.side-name');

  const hideAreas = [...document.querySelectorAll('[data-hide-menu]')];

  function updatePin() {
    const pinned = anchor.getBoundingClientRect().top <= 0 || (pinAfter !== null &&
      pinAfter.getBoundingClientRect().bottom <= firstItem.offsetTop - 16);
    menu.classList.toggle('is-pinned', pinned);
    document.body.classList.toggle('side-menu-pinned', pinned); // hides the header nav

    const box = menu.getBoundingClientRect();
    const footerReached = footer !== null && footer.getBoundingClientRect().top <= box.bottom;
    // A data-hide-menu area (an About photo tile) behind it: hidden too
    const overHideArea = hideAreas.some((area) => {
      const r = area.getBoundingClientRect();
      return r.top < box.bottom && r.bottom > box.top && r.left < box.right && r.right > box.left;
    });
    const hidden = (revealOnPin && !pinned) || footerReached || overHideArea;

    if (hidden !== menu.classList.contains('is-hidden')) {
      menu.classList.toggle('is-hidden', hidden); // CSS fades it out/in
      // inert: a hidden menu can't be focused or clicked, even mid-fade
      menu.inert = hidden;
    }
  }
  window.addEventListener('scroll', updatePin, { passive: true });
  window.addEventListener('resize', updatePin);
  updatePin();

  /* --- b. Colour: white over the blue My story box (homepage) ---
     Each menu item (the name and every link) checks its own background,
     because the box's edge can pass through the middle of the menu.
     For each item we watch a 1px line across the screen at the item's
     height. If a dark section crosses that line, the item turns white.
     (The footer doesn't need this: the menu hides before reaching it.) */
  // The name, the main links, the sub-items, and the sub-item groups
  // (a group draws the piece of the dot rail line that runs past it)
  const items = [menu.querySelector('.side-name'), ...links,
    ...menu.querySelectorAll('.side-subnav a, .side-subgroup')];
  let darkObservers = [];

  // An item's colour: white over a dark section, or (blue dot journey)
  // over the part of the blue panel that's showing
  function paint(item) {
    const dark = item.darkInView || new Set();
    const box = item.getBoundingClientRect();
    const onPanel = journeyOn() && journeyPanelHas(box.left + box.width / 2, box.top + box.height / 2);
    item.classList.toggle('is-on-dark', dark.size > 0 || onPanel);
    // data-dark="ink" (the black AI tools band): the current item turns blue there
    item.classList.toggle('is-on-ink', [...dark].some((s) => s.dataset.dark === 'ink'));
  }
  window.addEventListener('scroll', () => {
    if (journeyOn()) items.forEach(paint);
  }, { passive: true });

  function watchDarkSections() {
    darkObservers.forEach((observer) => observer.disconnect());
    // In the journey the film part is the blue panel, mostly clipped
    // away, so its box says nothing: paint() checks the panel instead.
    // The rest of About (Now I design, the rows) is light there.
    const watched = [...darkSections].filter((s) => !(journeyOn() && s.closest('#my-story')));
    const menuTop = menu.getBoundingClientRect().top;
    // Hidden items have no position: skip them (this runs again when they show)
    darkObservers = items.filter((item) => item.offsetParent).map((item) => {
      // Item's vertical centre when the menu is pinned (menu top = 0)
      const box = item.getBoundingClientRect();
      const line = Math.round(box.top - menuTop + box.height / 2);
      const bottom = Math.max(0, window.innerHeight - line - 1);
      const darkInView = new Set();
      item.darkInView = darkInView;

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) darkInView.add(entry.target);
          else darkInView.delete(entry.target);
        });
        paint(item);
      }, { rootMargin: `-${line}px 0px -${bottom}px 0px` });

      watched.forEach((section) => observer.observe(section));
      if (!watched.length) paint(item);
      return observer;
    });
  }
  watchDarkSections();
  // Web fonts change the item heights slightly, so measure again once they load
  if (document.fonts) document.fonts.ready.then(watchDarkSections);

  // The line is measured in pixels, so rebuild it when the window resizes
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(watchDarkSections, 150);
  });

  /* --- c. Active item: follows the section in the middle of the screen ---
     Sections say which item they belong to with data-nav="work|about";
     links say which item they are with data-nav-link="...".
     Homepage: the hero and Projects → Work; My story, What I bring,
     CV and AI → About. As soon as any part of the footer is on screen,
     Contact is current (only when the menu has a data-nav-link="contact"
     link: the homepage).
     Case study pages: page content → Work. */
  /* Opening and closing a sub-list (or a group of sub-headings):
     its height grows from 0 to full while it fades in, so the items
     below slide down instead of jumping; closing is the reverse.
     The -8px margin cancels the menu's 8px gap while it's closed.
     Reduced motion: instant. */
  function toggleList(list, hide) {
    if (list.slideAnimation) list.slideAnimation.cancel();
    list.hidden = false;
    const full = list.scrollHeight;
    const open = { height: `${full}px`, opacity: 1, marginTop: '0px' };
    const closed = { height: '0px', opacity: 0, marginTop: '-8px' };

    function done() {
      list.hidden = hide;
      list.style.overflow = '';
      list.slideAnimation = null;
      watchDarkSections(); // items have moved, appeared or gone
      updatePin();         // the menu's height changed: re-check the footer
    }

    if (reducedMotion.matches) {
      done();
      return;
    }
    list.style.overflow = 'hidden';
    list.slideAnimation = list.animate(hide ? [open, closed] : [closed, open],
      { duration: 250, easing: 'ease' });
    list.slideAnimation.onfinish = done;
  }

  const inView = new Set();
  let shown = null;   // the item that's current now
  let footerInView = false;

  function updateCurrent() {
    // If two sections touch the middle, use the lower one
    let current = null;
    navSections.forEach((section) => {
      if (inView.has(section)) current = section.dataset.nav;
    });
    if (footerInView) current = 'contact';
    if (!current) return;

    // Blue dot journey: Work stays current while My Background shows and
    // the blue panel grows; About only once the panel fills the screen (1350)
    if (journeyOn() && current === 'about' && journeyStageTime() < 1350) current = 'work';
    if (current === shown) return;
    shown = current;

    links.forEach((link) => {
      if (link.dataset.navLink === current) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    });
    updateCurrent();
  }, { rootMargin: '-49% 0px -50% 0px' });
  navSections.forEach((section) => sectionObserver.observe(section));

  // The footer: Contact, as soon as it comes into view
  if (footer && menu.querySelector('[data-nav-link="contact"]')) {
    new IntersectionObserver((entries) => {
      footerInView = entries[0].isIntersecting;
      updateCurrent();
    }).observe(footer);
  }
  // In the journey the switch to About depends on the scroll, not a section edge
  window.addEventListener('scroll', () => {
    if (journeyOn()) updateCurrent();
  }, { passive: true });

  /* --- d. Sub-list links follow the section in view ---
     Only when the sub-nav has data-spy ("On this page" on the case
     study pages). Each link points to a
     section (href="#id"); the section crossing the middle of the screen
     is current (CSS turns it blue). Between sections, e.g. the TL;DR
     after the hero, the previous link simply stays current.
     data-spy-line="5" (WaitWell) moves that line from the middle to 5%
     from the top. */
  const spyNav = menu.querySelector('.side-subnav[data-spy]');
  if (spyNav) {
    // Links inside a .side-subgroup are an item's sub-headings: see e. below
    const pairs = Array.from(spyNav.querySelectorAll('a[href^="#"]'))
      .filter((link) => !link.closest('.side-subgroup'))
      .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
      .filter((pair) => pair.section);
    const groups = [...spyNav.querySelectorAll('.side-subgroup')];
    const spyInView = new Set();
    const spyLine = Number(spyNav.dataset.spyLine) || 49;

    const spyObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) spyInView.add(entry.target);
        else spyInView.delete(entry.target);
      });

      // If two sections touch the middle, use the lower one
      let current = null;
      pairs.forEach((pair) => {
        if (spyInView.has(pair.section)) current = pair;
      });
      if (!current) return;

      // In a gap inside a section that holds other items' sections, the
      // last of those that has started above the line stays current
      // (no page uses this at the moment; it's kept for nested sections)
      const line = window.innerHeight * spyLine / 100;
      const holder = current.section;
      pairs.forEach((pair) => {
        if (pair.section !== holder && holder.contains(pair.section) &&
            pair.section.getBoundingClientRect().top <= line) current = pair;
      });

      pairs.forEach((pair) => {
        if (pair === current) pair.link.setAttribute('aria-current', 'location');
        else pair.link.removeAttribute('aria-current');
      });

      // A group of sub-headings shows only while the link just above it
      // is the current one
      groups.forEach((group) => {
        const hide = group.previousElementSibling !== current.link;
        if (group.hidden !== hide) {
          toggleList(group, hide);
          updateSubHeadings();
        }
      });
    }, { rootMargin: `-${spyLine}% 0px -${99 - spyLine}% 0px` });
    pairs.forEach((pair) => spyObserver.observe(pair.section));

    /* --- e. Sub-headings inside the current section ---
       A heading is only one line tall, so it can't be "the section
       crossing the line". Instead: the current sub-item is the last
       heading that has passed a line a quarter of the way down the
       screen. Before the first heading, none is current. */
    const subHeadings = groups.map((group) =>
      Array.from(group.querySelectorAll('a[href^="#"]'))
        .map((link) => ({ link, heading: document.getElementById(link.hash.slice(1)) }))
        .filter((item) => item.heading));

    /* data-spy-sub-line="130" sets that line in px from the top instead.
       WaitWell needs it while its sub-headings have no content under
       them: they sit so close together that the next one is already
       above the quarter line after jumping to one. */
    const subLine = Number(spyNav.dataset.spySubLine);

    function updateSubHeadings() {
      const line = subLine || window.innerHeight * 0.25;
      groups.forEach((group, i) => {
        if (group.hidden) return;
        let current = null;
        subHeadings[i].forEach((item) => {
          if (item.heading.getBoundingClientRect().top <= line) current = item;
        });
        subHeadings[i].forEach((item) => {
          if (item === current) item.link.setAttribute('aria-current', 'location');
          else item.link.removeAttribute('aria-current');
        });
      });
    }
    if (groups.length) {
      window.addEventListener('scroll', updateSubHeadings, { passive: true });
      window.addEventListener('resize', updateSubHeadings);
    }
  }
}


/* =========================================================
   3. Row peeks ("View my CV"): hide the peek if it doesn't fit
   The peek sits 20px after the row's arrow, so how far right it reaches
   depends on the title's width. If it would stick out past the right
   edge of the main column, that row gets .peek-off (CSS hides its peek).
   ========================================================= */
function initWorkPeeks() {
  const rows = document.querySelectorAll('.row');
  if (!rows.length) return;

  const GAP = 20;   // space between arrow and peek (same as in work.css)
  const RING = 8;   // the red frame (box-shadow) reaches 8px outside the image

  function checkPeeks() {
    rows.forEach((row) => {
      const wrap = row.querySelector('.row-arrow-wrap');
      const peek = row.querySelector('.row-peek');
      if (!wrap || !peek) return;
      // Below 1280px the peek is display:none and has no width; nothing to do
      const peekWidth = peek.offsetWidth;
      if (!peekWidth) {
        row.classList.remove('peek-off');
        return;
      }
      // The wrapper never moves on hover, so this is where the peek really goes
      const peekRight = wrap.getBoundingClientRect().right + GAP + peekWidth + RING;
      const columnRight = row.getBoundingClientRect().right;
      row.classList.toggle('peek-off', peekRight > columnRight);
    });
  }

  checkPeeks();
  // Titles get wider once the web font loads, so check again then
  if (document.fonts) document.fonts.ready.then(checkPeeks);
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(checkPeeks, 100);
  });
}


/* ---------- Start ---------- */
/* =========================================================
   4. Case study hero video: its distance from the top of the page
   [data-hero-video] is the box around the hero video. case.css
   keeps the video no taller than the screen below that point
   (100svh - --hero-top); the header's height changes with the width
   (it wraps on phones) and with the fonts, so it is measured here.
   ========================================================= */
function initHeroVideo() {
  const block = document.querySelector('[data-hero-video]');
  if (!block) return;

  function measure() {
    // The box itself is never animated, so its position is reliable
    const top = block.getBoundingClientRect().top + window.scrollY;
    block.style.setProperty('--hero-top', Math.round(top) + 'px');
  }

  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(measure);
}

/* Case pages, "What is …": the phones end at the title area's
   right edge (the Tools column / pills row). No CSS rule holds that
   edge, so it is measured here and saved as --title-right on the
   page (also used by The problem: paragraph and 5W's). It is the
   distance from the content column's left edge. When the title area
   is stacked (narrow desktop), it is removed and they fall back. */
function initTitleRight() {
  const section = document.querySelector('.case-what');
  const pills = document.querySelector('.hero-info--tight .case-pills');
  const grid = document.querySelector('.hero-info--tight .hero-info-grid');
  const page = section && section.closest('.case-page');
  if (!section || !pills || !grid || !page) return;

  function measure() {
    const sideBySide = getComputedStyle(grid).gridTemplateColumns.split(' ').length > 1;
    if (sideBySide) {
      const right = pills.getBoundingClientRect().right - section.getBoundingClientRect().left;
      page.style.setProperty('--title-right', Math.round(right) + 'px');
    } else {
      page.style.removeProperty('--title-right');
    }
  }

  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(measure);
}


/* =========================================================
   5. Screens strip arrow buttons
   [data-strip-controls="<strip id>"] holds a previous and a next
   button. Each click moves the strip by about its visible width,
   landing on the start of a screen: next goes to the first screen
   that isn't fully in view, previous goes back by the same amount.
   Smooth scrolling, instant with reduced motion. At either end that
   button gets the disabled attribute; this is updated on scroll,
   swipe and resize. If the focused button becomes disabled, focus
   moves to the other one so it isn't lost.
   ========================================================= */
function initStripControls() {
  document.querySelectorAll('[data-strip-controls]').forEach((controls) => {
    const strip = document.getElementById(controls.dataset.stripControls);
    const prev = controls.querySelector('[data-strip-prev]');
    const next = controls.querySelector('[data-strip-next]');
    if (!strip || !prev || !next) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Each screen's start, in the strip's own scroll coordinates
    const starts = () => {
      const left = strip.getBoundingClientRect().left - strip.scrollLeft;
      return [...strip.children].map((el) => Math.round(el.getBoundingClientRect().left - left));
    };
    const maxScroll = () => strip.scrollWidth - strip.clientWidth;

    function go(dir) {
      const list = starts();
      const x = strip.scrollLeft;
      const view = strip.clientWidth;
      let target;
      if (dir > 0) {
        // First screen whose right edge is past the visible area
        const i = [...strip.children].findIndex((el, n) => list[n] + el.offsetWidth > x + view + 1);
        target = i === -1 ? maxScroll() : list[i];
      } else {
        // Back one view; land on the first screen that starts there or later
        const want = x - view;
        target = want <= 0 ? 0 : list.find((start) => start >= want - 1);
      }
      strip.scrollTo({
        left: Math.max(0, Math.min(target, maxScroll())),
        behavior: reduce.matches ? 'auto' : 'smooth'
      });
    }

    function update() {
      const x = strip.scrollLeft;
      const atStart = x <= 1;
      const atEnd = x >= maxScroll() - 1;
      [[prev, atStart, next], [next, atEnd, prev]].forEach(([btn, off, other]) => {
        if (off && document.activeElement === btn && !other.disabled) other.focus();
        btn.disabled = off;
      });
    }

    let frame = 0;
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
    };

    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    strip.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', update);
    update();
  });
}


/* =========================================================
   6. CV: "View my CV" row + CV sheet (homepage)
   The pages come from CV_PAGES (one image per page); the peek on the
   row shows a small page 1 (CV_PEEK). Opening:
   page 1 grows out of the peek (or the arrow below 1280px, where
   there is no peek), then the sheet around it fades in. Closing is
   the reverse. index.html#cv (the footer CV links on other pages)
   opens it straight away, scrolled to the button.
   ========================================================= */

/* The CV: one tall image (1630 x 4466), and the peek: its top at
   312 x 441 (156 x 220 at 2x). ?v= stops browsers showing an old CV
   from cache. A new CV: see "CV" in the README. */
const CV_PAGES = [
  'assets/cv/cv.png?v=5'
];
const CV_PEEK = 'assets/cv/cv-peek.png?v=5';

// One CV page, alt "CV, page 1 of N". The full-size images get their
// src later (see initCvSheet), so they don't slow the homepage's load.
function cvPage(index, total) {
  const img = document.createElement('img');
  img.className = 'cv-page';
  img.alt = 'CV, page ' + (index + 1) + ' of ' + total;
  img.decoding = 'async';
  return img;
}

function initCvSheet() {
  const button = document.querySelector('.row--cv');
  const dialog = document.querySelector('.cv-view');
  if (!button || !dialog) return;

  const peek = button.querySelector('.cv-peek');
  const arrow = button.querySelector('.row-arrow');
  // Blue dot journey: page 1 of the CV shown beside the button
  const image = document.querySelector('.cv-row-image');
  const scroller = dialog.querySelector('.cv-scroll');
  const sheet = dialog.querySelector('.cv-sheet');
  const pagesBox = dialog.querySelector('.cv-pages');
  const closeButton = dialog.querySelector('.cv-close');

  // Build the pages, and the peek's small page 1 (decorative, alt "")
  const pages = CV_PAGES.map((src, i) => pagesBox.appendChild(cvPage(i, CV_PAGES.length)));
  const small = document.createElement('img');
  small.className = 'cv-page';
  small.src = CV_PEEK;
  small.alt = '';
  peek.appendChild(small);

  // The full-size pages load once the rest of the page has loaded, or
  // as soon as someone heads for the button, whichever comes first
  function loadPages() {
    pages.forEach((img, i) => { if (!img.src) img.src = CV_PAGES[i]; });
  }
  if (document.readyState === 'complete') loadPages();
  else window.addEventListener('load', loadPages, { once: true });
  button.addEventListener('pointerenter', loadPages, { once: true });
  button.addEventListener('focus', loadPages, { once: true });

  const first = pages[0];
  // Everything but page 1: fades in once page 1 has landed
  const rest = [
    dialog.querySelector('.cv-paper'),
    dialog.querySelector('.cv-bar'),
    ...Array.from(pagesBox.children).slice(1)
  ];

  const EASE = 'cubic-bezier(.2, .8, .2, 1)';
  const GROW = 550;      // page 1: peek -> sheet
  const SHRINK = 400;    // page 1: sheet -> peek
  const FADE_IN = 200;
  const FADE_OUT = 150;
  let state = 'closed';  // closed | opening | open | closing

  function lockPage(on) {
    const root = document.documentElement.style;
    root.overflow = on ? 'hidden' : '';
    root.scrollbarGutter = on ? 'stable' : '';
  }

  // Where page 1 grows from / shrinks back to: in the journey the CV
  // image beside the button; otherwise the peek where there is one
  // (1280px and up, and it fits), or else the arrow. The image and the
  // peek both show the top of page 1, so they're used the same way.
  function originBox() {
    const useImage = image !== null && image.offsetWidth > 0;
    const usePeek = !useImage && peek.offsetWidth > 0 && !button.classList.contains('peek-off');
    const box = (useImage ? image : usePeek ? peek : arrow).getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height, isPeek: useImage || usePeek };
  }

  // The transform that puts page 1 over `box`. The peek: same width,
  // tops lined up (the CV is one tall image; the peek shows its top).
  // The arrow: same height, centred on it.
  function over(box) {
    const page = first.getBoundingClientRect();
    const fromPeek = box.isPeek;
    const s = fromPeek ? box.width / page.width : box.height / page.height;
    const x = box.left + box.width / 2 - page.left - page.width * s / 2;
    const y = fromPeek
      ? box.top - page.top
      : box.top + box.height / 2 - page.top - page.height * s / 2;
    return 'translate(' + x + 'px, ' + y + 'px) scale(' + s + ')';
  }

  function stop(el) {
    el.getAnimations().forEach((a) => a.cancel());
  }

  // Fade everything but page 1 to `to` (0 or 1)
  function fade(to, duration) {
    return Promise.all(rest.map((el) => {
      const from = getComputedStyle(el).opacity;
      stop(el);
      el.style.opacity = to;
      return el.animate([{ opacity: from }, { opacity: to }], { duration, easing: 'ease' })
        .finished.catch(() => {});
    }));
  }

  // instant: no animation (index.html#cv, footer link, reduced motion)
  async function open(instant) {
    if (state !== 'closed') return;
    state = 'opening';
    loadPages();
    const from = originBox();   // measured before the page is locked

    lockPage(true);
    dialog.showModal();
    scroller.scrollTop = 0;
    closeButton.focus({ preventScroll: true });
    button.classList.add('is-lifted');

    if (instant || reducedMotion.matches) {
      state = 'open';
      return;
    }

    rest.forEach((el) => { el.style.opacity = 0; });
    const grow = first.animate(
      [{ transform: over(from) }, { transform: 'none' }],
      { duration: GROW, easing: EASE }
    );
    try {
      await grow.finished;
    } catch (e) {
      return; // closed while growing
    }
    if (state !== 'opening') return;
    state = 'open';
    await fade(1, FADE_IN);
  }

  async function close() {
    if (state !== 'opening' && state !== 'open') return;
    state = 'closing';

    if (reducedMotion.matches) {
      finish();
      return;
    }

    // Closed mid-opening: carry on from where page 1 is now
    const now = getComputedStyle(first).transform;
    stop(first);
    first.style.transform = now === 'none' ? '' : now;

    await fade(0, FADE_OUT);
    if (state !== 'closing') return;

    first.style.transform = '';
    const target = over(originBox());
    const shrink = first.animate([
      { transform: now, opacity: 1 },
      { opacity: 1, offset: .75 },
      { transform: target, opacity: 0 }
    ], { duration: SHRINK, easing: EASE, fill: 'forwards' });
    try {
      await shrink.finished;
    } catch (e) {
      return;
    }
    finish();
  }

  // Closed: back to the page, focus on the button
  function finish() {
    if (state === 'closed') return;
    state = 'closed';
    if (dialog.open) dialog.close();
    stop(first);
    first.style.transform = '';
    rest.forEach((el) => { stop(el); el.style.opacity = ''; });
    lockPage(false);
    button.classList.remove('is-lifted');
    button.focus({ preventScroll: true });
    // Drop #cv from the address, so a reload doesn't reopen the sheet
    if (location.hash === '#cv') history.replaceState(null, '', location.pathname + location.search);
  }

  // From a link (footer, index.html#cv): bring the button into view,
  // then open at once
  function openFromLink() {
    button.scrollIntoView({ block: 'center', behavior: 'instant' });
    open(true);
  }

  button.addEventListener('click', () => open(false));
  if (image) {
    image.addEventListener('pointerenter', loadPages, { once: true });
    image.addEventListener('click', () => open(false));
  }

  document.querySelectorAll('[data-cv-open]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      openFromLink();
    });
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  // Anywhere outside the sheet closes it
  dialog.addEventListener('click', (event) => {
    if (!sheet.contains(event.target)) close();
  });
  closeButton.addEventListener('click', close);

  dialog.addEventListener('close', finish);

  if (location.hash === '#cv') {
    openFromLink();
    // The browser jumps to #cv itself once the page has loaded, and
    // that takes focus off the ×: centre the button and focus × again
    window.addEventListener('load', () => {
      if (state !== 'open') return;
      button.scrollIntoView({ block: 'center', behavior: 'instant' });
      closeButton.focus({ preventScroll: true });
    }, { once: true });
  }
}


initHeroWords();
initSideMenu();
initWorkPeeks();
initHeroVideo();
initTitleRight();
initStripControls();
initCvSheet();
initProjectVideos();
initProjectScroll();
initSlideUps();
initImageViewer();
initAboutStrip();
initJourneyFocus();
initSmoothScroll();


/* =========================================================
   7. Project video (homepage, Dreamlab)
   Muted and looping. It plays only while it is on screen and
   motion is allowed; otherwise it pauses (reduced motion: back to
   the poster). There is no autoplay attribute, so without JS, or
   with reduced motion, the poster is what you see.
   ========================================================= */
function initProjectVideos() {
  const videos = document.querySelectorAll('.project-video');
  if (!videos.length) return;

  const onScreen = new Set();

  function update(video) {
    const shouldPlay = onScreen.has(video) && !document.hidden && !reducedMotion.matches;
    if (shouldPlay) {
      const promise = video.play();
      if (promise) promise.catch(() => {});   // autoplay blocked: poster stays
    } else if (!video.paused) {
      video.pause();
      if (reducedMotion.matches) video.load(); // show the poster again
    }
  }
  const updateAll = () => videos.forEach(update);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) onScreen.add(entry.target);
      else onScreen.delete(entry.target);
      update(entry.target);
    });
  });
  videos.forEach((video) => observer.observe(video));

  document.addEventListener('visibilitychange', updateAll);
  reducedMotion.addEventListener('change', updateAll);
}


/* =========================================================
   8. Projects scroll at their own pace (homepage, 900px and up)
   Both columns of each row move while you scroll, by different
   amounts. p goes from 0 (the row's top reaches the bottom of the
   screen) to 1 (the row's bottom leaves the top of the screen):
     text column:    translateY  +100px -> -100px
     mockup column:  translateY  +150px -> -150px
     mockup images:  scale        1.1   ->  1     (each image, from its centre)
   Smoothing: the values aren't applied straight away. Every frame
   each one moves 10% of the way to its target, so things glide
   into place and keep moving a moment after the scroll stops. The
   loop stops when everything is within 0.1px of its target. On load
   the values start at their targets (no glide, no jump).
   The row itself is measured (it never moves), so the movement
   can't feed back into the measurement.
   Off (no transforms at all) below 900px, with reduced motion, in
   the blue dot journey, and for a row whose mockups have wrapped
   under its text (about 900-1090px). With ?debug the console says whether it's on or off, and why.
   ========================================================= */
function initProjectScroll() {
  const rows = Array.from(document.querySelectorAll('.project')).map((row) => ({
    row,
    name: row.querySelector('.project-title')?.textContent || 'row',
    text: row.querySelector('.project-text'),
    media: row.querySelector('.project-media'),
    images: Array.from(row.querySelectorAll('.mockup, .project-video')),
    now: null      // current values { text, media, scale }, null = not started
  })).filter((r) => r.text && r.media);
  if (!rows.length) return;

  const desktop = window.matchMedia('(min-width: 900px)');
  const TEXT_MOVE = 100;    // px: +100 -> -100
  const MEDIA_MOVE = 150;   // px: +150 -> -150
  const ZOOM = 0.1;         // scale 1.1 -> 1
  const EASE = 0.1;         // share of the distance covered each frame
  let frame = 0;
  let lastReport = '';

  function report(text) {
    if (!DEBUG || text === lastReport) return;
    lastReport = text;
    console.info('[projects] ' + text);
  }

  function clear(r) {
    r.text.style.transform = '';
    r.media.style.transform = '';
    r.images.forEach((img) => { img.style.transform = ''; });
    r.now = null;
  }

  // Where each value should be at this scroll position
  function target(r, screenH) {
    const rect = r.row.getBoundingClientRect();
    const p = Math.min(Math.max((screenH - rect.top) / (screenH + rect.height), 0), 1);
    return {
      text: TEXT_MOVE * (1 - 2 * p),
      media: MEDIA_MOVE * (1 - 2 * p),
      scale: 1 + ZOOM * (1 - p)
    };
  }

  function apply(r) {
    r.text.style.transform = 'translateY(' + r.now.text.toFixed(2) + 'px)';
    r.media.style.transform = 'translateY(' + r.now.media.toFixed(2) + 'px)';
    const scale = 'scale(' + r.now.scale.toFixed(4) + ')';
    r.images.forEach((img) => { img.style.transform = scale; });
  }

  // One frame: move every value 10% closer to its target.
  // Returns true while something is still moving.
  function step(instant) {
    const screenH = window.innerHeight;
    let reason = '';
    if (reducedMotion.matches) reason = 'reduced motion is on (macOS: System Settings > Accessibility > Display > Reduce motion)';
    else if (!desktop.matches) reason = 'window narrower than 900px';
    else if (journeyOn()) reason = 'the blue dot journey opens the rows instead (journey.css)';

    let moving = false;
    const states = [];
    rows.forEach((r) => {
      const stacked = r.media.offsetTop >= r.text.offsetTop + r.text.offsetHeight;
      if (reason || stacked) {
        if (r.now) clear(r);
        if (!reason) states.push(r.name + ': off (mockups wrapped under the text)');
        return;
      }
      states.push(r.name + ': on');

      const goal = target(r, screenH);
      if (!r.now || instant) {
        r.now = goal;              // first paint: straight to the target
      } else {
        ['text', 'media', 'scale'].forEach((key) => {
          const gap = goal[key] - r.now[key];
          const done = key === 'scale' ? Math.abs(gap) < 0.0001 : Math.abs(gap) < 0.1;
          if (done) {
            r.now[key] = goal[key];
          } else {
            r.now[key] += gap * EASE;
            moving = true;
          }
        });
      }
      apply(r);
    });

    report(reason ? 'Scroll movement is OFF: ' + reason + '.'
                  : 'Scroll movement (text and mockups, smoothed): ' + states.join(', ') + '.');
    return moving;
  }

  function loop() {
    frame = step(false) ? requestAnimationFrame(loop) : 0;
  }

  // Scroll or resize: (re)start the loop if it has stopped
  const start = () => {
    if (!frame) frame = requestAnimationFrame(loop);
  };

  window.addEventListener('scroll', start, { passive: true });
  window.addEventListener('resize', start);
  desktop.addEventListener('change', start);
  journeyWide.addEventListener('change', start);
  reducedMotion.addEventListener('change', start);
  step(true);
}


/* =========================================================
   9. About: the two big headings slide up,
   line by line, every time they come into view. Without JS, or
   with reduced motion, they're simply shown.
   ========================================================= */
function initSlideUps() {
  const items = document.querySelectorAll('[data-slide]');
  if (!items.length || reducedMotion.matches) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      // 30% visible: play. Completely gone: reset, ready to play again
      if (entry.intersectionRatio >= 0.3) entry.target.classList.add('is-in');
      else if (!entry.isIntersecting) entry.target.classList.remove('is-in');
    });
  }, { threshold: [0, 0.3] });

  items.forEach((item) => {
    item.classList.add('slide');   // hides it until it's in view
    observer.observe(item);
  });
}


/* =========================================================
   10. Image viewer (case studies): a screen with data-viewer opens
   large over the page. data-large: a sharper file, loaded only
   when the screen is opened (the small one shows until it's in).
   Closes with ×, Esc or a click outside the image; focus goes
   back to the screen. Reduced motion: no fade.
   ========================================================= */
function initImageViewer() {
  const dialog = document.querySelector('.img-view');
  const openers = document.querySelectorAll('[data-viewer]');
  if (!dialog || !openers.length) return;

  const big = dialog.querySelector('.img-view-img');
  const closeButton = dialog.querySelector('.img-view-close');
  const FADE = 200;
  let opener = null;

  // The page behind doesn't scroll (same as the CV sheet)
  function lockPage(on) {
    const root = document.documentElement.style;
    root.overflow = on ? 'hidden' : '';
    root.scrollbarGutter = on ? 'stable' : '';
  }

  function fade(from, to) {
    if (reducedMotion.matches) return Promise.resolve();
    return dialog.animate([{ opacity: from }, { opacity: to }], { duration: FADE, easing: 'ease' })
      .finished.catch(() => {});
  }

  function open(button) {
    const small = button.querySelector('img');
    opener = button;
    big.src = small.currentSrc || small.src;   // already loaded: shows at once
    big.alt = small.alt;
    // The screen's shape, so the large file swaps in at the same size
    big.style.setProperty('--ratio', small.width / small.height);
    const large = button.dataset.large;
    if (large) {
      const sharp = new Image();
      sharp.onload = () => { if (opener === button) big.src = large; };
      sharp.src = large;
    }
    lockPage(true);
    dialog.showModal();
    closeButton.focus({ preventScroll: true });
    fade(0, 1);
  }

  async function close() {
    if (!dialog.open) return;
    await fade(1, 0);
    dialog.close();
  }

  // Closed: unlock the page, focus back on the screen
  dialog.addEventListener('close', () => {
    lockPage(false);
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
  });

  openers.forEach((button) => {
    button.addEventListener('click', () => open(button));
  });

  // Esc: fade out first
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  // Anywhere but the image closes it
  dialog.addEventListener('click', (event) => {
    if (event.target !== big) close();
  });
}


/* =========================================================
   11. About photo strip (homepage): the tiles' fades (layout.css)
   run only while a tile is on screen. Reduced motion: there is
   no animation, so nothing to do.
   ========================================================= */
function initAboutStrip() {
  const strip = document.querySelector('.about-strip');
  if (!strip || reducedMotion.matches) return;

  // The tiles on screen (on wide screens they're spread out)
  const seen = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) seen.add(entry.target); else seen.delete(entry.target);
    });
    strip.classList.toggle('is-playing', seen.size > 0);
  });
  strip.querySelectorAll('.about-tile').forEach((tile) => observer.observe(tile));
}


/* =========================================================
   12. Blue dot journey (homepage, journey.css)
   a. Keyboard: a project row opens out from the line as you scroll.
      Tabbing to one of its links before it has opened would focus
      something you can't see, so the page scrolls on to where the row
      is fully open: its top at 17.78% (WaitWell, View my CV) or 28.89%
      (Dreamlab) of the screen, the end of its animation-range in
      journey.css.
      The same for the About tiles: they show from 1600px into the
      stage until the panel slides away at 1850, so focusing one
      outside that scrolls to 1700.
   b. journeyPanelHas(x, y): is that point on the part of the blue
      panel that's showing? The side menu uses it for its colour. It
      follows the panel's keyframes in journey.css.
   ========================================================= */

// How far into the About stage, in px of a 900px-tall screen (the
// timings in journey.css are written for 900)
function journeyStageTime() {
  const stage = document.querySelector('.about-stage');
  if (!stage) return 0;
  return -stage.getBoundingClientRect().top * 900 / window.innerHeight;
}

function journeyPanelHas(x, y) {
  const panel = document.querySelector('.about-film');
  if (!panel) return false;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const line = W * 0.5326;
  const dot = H * 0.6;
  // The panel's edges at each keyframe: [left, right, top, bottom]
  const frames = [
    [0, [line, line, dot, dot]],
    [0.04, [line - 9, line + 9, dot - 9, dot + 9]],
    [0.45, [line - 70, line + 70, 0, H]],
    [1, [0, W, 0, H]]
  ];
  const t = journeyStageTime();
  const p = Math.min(Math.max((t - 390) / 960, 0), 1);
  let edges = frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [p0, a] = frames[i - 1];
    const [p1, b] = frames[i];
    if (p <= p1) {
      const k = (p - p0) / (p1 - p0);
      edges = a.map((v, j) => v + (b[j] - v) * k);
      break;
    }
  }
  // 1850 -> 2550: it slides down and away (its top edge moves down)
  const slide = Math.min(Math.max((t - 1850) / 700, 0), 1);
  edges[2] = Math.max(edges[2], H * slide);
  const top = panel.getBoundingClientRect().top;  // 0 while it's pinned
  return slide < 1 && x >= edges[0] && x <= edges[1] && y >= top + edges[2] && y <= top + edges[3];
}

function initJourneyFocus() {
  const OPEN_TOP = [0.1778, 0.2889, 0.1778];
  const stage = document.querySelector('.about-stage');
  if (stage) {
    stage.addEventListener('focusin', (event) => {
      // Only for the panel's content (the photos), shown at 1600 -> 1850
      if (!journeyOn() || !event.target.closest('.about-film')) return;
      const t = journeyStageTime();
      if (t >= 1600 && t <= 1850) return;
      const stageTop = stage.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: stageTop + 1700 * window.innerHeight / 900, behavior: 'instant' });
    });
  }
  // The project rows, then the View my CV row (open with its top at 17.78%)
  const rows = [...document.querySelectorAll('.project'), document.querySelector('.cv-inner')];
  rows.forEach((row, i) => {
    if (!row) return;
    row.addEventListener('focusin', (event) => {
      if (!journeyOn() || OPEN_TOP[i] === undefined) return;
      // CV: keyboard focus only. A mouse press focuses the button too
      // (Chrome, Firefox); a scroll then would move it from under the click.
      if (row.matches('.cv-inner') && !event.target.matches(':focus-visible')) return;
      const top = row.getBoundingClientRect().top;
      const openTop = window.innerHeight * OPEN_TOP[i];
      if (top > openTop) window.scrollTo({ top: window.scrollY + top - openTop, behavior: 'instant' });
    });
  });
}


/* =========================================================
   13. Smooth scrolling with Lenis (homepage, blue dot journey only)
   Lenis (assets/js/vendor, MIT) smooths the mouse wheel and trackpad
   so the journey glides. It only runs while the journey does (1200px
   and up, motion allowed), and stops or starts again if that changes
   (e.g. the window is resized across 1200px).
   - Links to a place on the page: Lenis scrolls there, and keeps each
     target's scroll-margin (the About link lands at 150). The
     browser's own jump is cancelled, or it would flash the target
     first. Links that already do something else (the footer's CV
     opens the sheet) are left alone. The target gets focus (no
     outline), so the next Tab goes on from there.
   - Keyboard scrolling stays the browser's own; Lenis follows it.
   - While a sheet (a dialog) is open Lenis is stopped, so the page
     behind stays still. data-lenis-prevent on each dialog lets the
     sheet scroll by itself.
   ========================================================= */
function initSmoothScroll() {
  if (typeof Lenis === 'undefined' || !document.querySelector('.journey-dot')) return;
  const dialogs = [...document.querySelectorAll('dialog')];

  // A dialog is open: stop. All closed: go again.
  function pauseForDialogs() {
    if (!journeyLenis) return;
    if (dialogs.some((dialog) => dialog.open)) journeyLenis.stop();
    else journeyLenis.start();
  }

  function update() {
    if (journeyOn() && !journeyLenis) {
      journeyLenis = new Lenis({ autoRaf: true });
      pauseForDialogs();
    } else if (!journeyOn() && journeyLenis) {
      journeyLenis.destroy();
      journeyLenis = null;
    }
  }

  document.addEventListener('click', (event) => {
    if (!journeyLenis || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href*="#"]');
    if (!link || link.origin !== location.origin || link.pathname !== location.pathname) return;
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) return;
    event.preventDefault();
    history.pushState(null, '', link.hash);
    journeyLenis.scrollTo(target === document.body ? 0 : target);
    // Like a normal jump: the next Tab goes on from the target
    if (target !== document.body) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });

  const watcher = new MutationObserver(pauseForDialogs);
  dialogs.forEach((dialog) => watcher.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
  journeyWide.addEventListener('change', update);
  reducedMotion.addEventListener('change', update);
  update();
}
