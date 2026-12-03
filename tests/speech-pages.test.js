// Speech is paged by the character (src/ui/handheld.js, splitSpeech): 250 to a page on a wide
// screen, 145 on a narrow one. Found in play: every long line turned its page in the middle of
// a sentence ("…Return the parcel to Professor Dope in" / "Mullet Town for your Sloppydex and
// Sloppy Balls."). A page now ends with a sentence wherever one ends in its second half.
import { expect, test } from 'bun:test';
import { splitSpeech } from '../src/ui/handheld.js';
import { WARDENS } from '../src/story/early.js';
import { createGame, objective, BADGES } from '../src/core/game.js';
import * as N from '../src/locales/names/index.js';

const flat = (text) => text.trim().replace(/\s+/g, ' ');
const ends = (page) => /[.!?…]["”’)]?$/.test(page);

/** Every warden's line at every stage of a journey: the longest speech of the open world. */
function lines() {
  const out = [];
  for (let badges = 0; badges <= 8; badges++)
    for (const dex of [false, true]) {
      const g = createGame();
      g.flags.dex = dex;
      g.badges = BADGES.slice(0, badges);
      for (const w of WARDENS) out.push(w.line(objective(g)));
    }
  return [...new Set(out)];
}

test('pages keep every word, in order, and none is longer than its limit', () => {
  const all = lines();
  expect(all.length).toBeGreaterThan(100);
  for (const limit of [145, 250])
    for (const text of all) {
      const pages = splitSpeech(text, limit);
      expect(pages.join(' ')).toBe(flat(text));
      for (const page of pages) expect(page.length, page).toBeLessThanOrEqual(limit);
    }
});
test('a page that is turned ends with a sentence wherever one ends in its second half', () => {
  let turned = 0,
    whole = 0;
  for (const limit of [145, 250])
    for (const text of lines()) {
      const pages = splitSpeech(text, limit);
      for (const page of pages.slice(0, -1)) {
        turned++;
        if (ends(page)) whole++;
        else {
          // Cut at a word: then no sentence ended between the middle of the page and its end.
          const tail = page.slice(Math.ceil(limit * 0.5));
          expect(/[.!?…]["”’)]? [A-Z“"]/.test(tail) && !/\b[A-Z][A-Za-z]{0,2}\. [A-Z]/.test(tail), `${limit}: ${page}`).toBe(false);
        }
      }
    }
  expect(turned).toBeGreaterThan(200);
  // In practice nearly every page of these lines ends with its sentence.
  expect(whole / turned).toBeGreaterThan(0.95);
});
test('a title or a measure with a period is not the end of a sentence', () => {
  const fuji = N.personName('Mr. Fuji'),
    moon = N.placeName('Mt. Moon');
  for (const name of [fuji, moon].filter((n) => /\. /.test(n))) {
    const [short, rest] = name.split('. ');
    const text = `${'A long walk it was, all the way up and all the way down again, said '.repeat(2)}${name} at the door. ${'And then the rest of it was told as well. '.repeat(3)}`;
    for (let limit = 100; limit <= 200; limit += 7)
      for (const page of splitSpeech(text, limit).slice(0, -1)) expect(page.endsWith(short + '.') && !rest.startsWith(' '), `${limit}: ${page}`).toBe(false);
  }
  expect(splitSpeech('It reached Lv. 6. You defeated them and earned a little money for it, which is more than most days.', 30)[0]).toBe('It reached Lv. 6.');
});
test('short speech is one page, and an empty line is one empty page', () => {
  expect(splitSpeech('Short one.', 145)).toEqual(['Short one.']);
  expect(splitSpeech('', 145)).toEqual(['']);
  expect(splitSpeech('  two\n  lines ', 145)).toEqual(['two lines']);
  // A word longer than a page is not cut: it has a page to itself.
  const long = 'x'.repeat(40);
  expect(splitSpeech(`ab ${long} cd`, 10)).toEqual(['ab', long, 'cd']);
});
