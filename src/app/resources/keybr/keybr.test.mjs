import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  COMMON_WORDS,
  DEFAULT_INITIAL_TEXT,
  generateAdaptiveLesson,
} from "./keybr-utils.ts";

const PAGE_SOURCE = fs.readFileSync(
  path.join(import.meta.dirname, "page.tsx"),
  "utf8"
);

describe("KeybrPage hydration & initial state safety", () => {
  it("DEFAULT_INITIAL_TEXT is deterministic and has 15 words", () => {
    const words = DEFAULT_INITIAL_TEXT.split(" ");
    assert.equal(words.length, 15);
    for (const word of words) {
      assert.ok(COMMON_WORDS.includes(word), `Expected "${word}" to be in COMMON_WORDS`);
    }
  });

  it("initializes targetText with deterministic DEFAULT_INITIAL_TEXT instead of Math.random()", () => {
    assert.match(
      PAGE_SOURCE,
      /useState\(DEFAULT_INITIAL_TEXT\)/,
      "targetText must initialize with deterministic DEFAULT_INITIAL_TEXT to prevent SSR hydration mismatch"
    );
    assert.doesNotMatch(
      PAGE_SOURCE,
      /useState\(\(\)\s*=>\s*generateAdaptiveLesson/,
      "targetText must not call generateAdaptiveLesson() in useState initializer"
    );
  });
});

describe("KeybrPage keystroke reset regression guard", () => {
  it("does not depend on charMatrix inside generateLessonForMode", () => {
    assert.match(
      PAGE_SOURCE,
      /generateAdaptiveLesson\(charMatrixRef\.current,\s*wordCountOption\)/,
      "generateLessonForMode should read charMatrixRef.current instead of charMatrix state"
    );
    assert.doesNotMatch(
      PAGE_SOURCE,
      /\},\s*\[practiceMode,\s*charMatrix,\s*wordCountOption,\s*customTextInput\]\);/,
      "charMatrix must not be in generateLessonForMode dependency array"
    );
  });

  it("only reloads lesson when practiceMode or wordCountOption actually changes", () => {
    assert.match(
      PAGE_SOURCE,
      /if\s*\(prevModeRef\.current !== practiceMode \|\| prevCountRef\.current !== wordCountOption\)/,
      "Reload effect must guard loadNewLesson() behind prevModeRef/prevCountRef comparison"
    );
  });

  it("prevents default browser actions on typed printable keys and ignores form inputs", () => {
    assert.match(
      PAGE_SOURCE,
      /target\.tagName === "INPUT" \|\| target\.tagName === "TEXTAREA" \|\| target\.isContentEditable/,
      "onKeyDown should ignore events from input/textarea/contentEditable elements"
    );
    assert.match(
      PAGE_SOURCE,
      /else if \(e\.key\.length === 1 && !e\.ctrlKey && !e\.metaKey && !e\.altKey\)\s*\{\s*e\.preventDefault\(\);\s*handleTypingKey\(e\.key\);/,
      "onKeyDown should call e.preventDefault() on printable character keys"
    );
  });
});

describe("generateAdaptiveLesson", () => {
  it("generates the exact requested number of words from COMMON_WORDS", () => {
    for (const count of [10, 15, 25, 40]) {
      const lesson = generateAdaptiveLesson({}, count);
      const words = lesson.split(" ");
      assert.equal(words.length, count);
      for (const w of words) {
        assert.ok(COMMON_WORDS.includes(w), `Word "${w}" should come from COMMON_WORDS`);
      }
    }
  });

  it("prioritizes characters with high error rates in charMatrix", () => {
    const matrix = {};
    for (const ch of "abcdefghijklmnopqrstuvwxyz") {
      matrix[ch] = { hits: 100, misses: 0, totalTime: 10000 };
    }
    matrix["w"] = { hits: 1, misses: 99, totalTime: 2000 };

    const sample = generateAdaptiveLesson(matrix, 400).split(" ");
    const wordsWithW = sample.filter((w) => w.includes("w")).length;

    const uniformSample = generateAdaptiveLesson({}, 400).split(" ");
    const uniformWordsWithW = uniformSample.filter((w) => w.includes("w")).length;

    assert.ok(
      wordsWithW > uniformWordsWithW,
      `Expected error-prone 'w' words (${wordsWithW}) to appear more often than uniform (${uniformWordsWithW})`
    );
  });
});
