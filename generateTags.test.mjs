import assert from "node:assert/strict";
import test from "node:test";
import { generateTags } from "./generateTags.js";

const dog = {
  predictions: [
    { label: "Samoyed", score: 0.91 },
    { label: "keeshond", score: 0.04 },
    { label: "Pomeranian", score: 0.02 },
  ],
  colors: ["white"],
};

test("writes English tags from the strongest predictions", () => {
  assert.deepEqual(generateTags(dog, "en"), ["samoyed", "white"]);
});

test("writes French tags, including the dominant color", () => {
  assert.deepEqual(generateTags(dog, "fr"), ["samoyède", "blanc"]);
});

test("writes Spanish tags and accepts the language name", () => {
  assert.deepEqual(generateTags(dog, "Español"), ["samoyedo", "blanco"]);
});

test("keeps breed names that are already the local word", () => {
  const analysis = {
    predictions: [{ className: "golden retriever", probability: 0.8 }],
    colors: ["green"],
  };
  assert.deepEqual(generateTags(analysis, "french"), ["golden retriever", "vert"]);
  assert.deepEqual(generateTags(analysis, "es"), ["golden retriever", "verde"]);
});

test("translates everyday objects", () => {
  const analysis = {
    predictions: [{ label: "coffee mug", score: 0.66 }],
    colors: [],
  };
  assert.equal(generateTags(analysis, "fr")[0], "tasse à café");
  assert.equal(generateTags(analysis, "es")[0], "taza de café");
});

test("drops weak predictions when a confident tag exists", () => {
  assert.equal(generateTags(dog, "en").includes("pomeranian"), false);
});

test("rejects languages outside English, French, and Spanish", () => {
  assert.throws(() => generateTags(dog, "de"), /Unsupported language/);
});

test("returns no tags for an empty analysis", () => {
  assert.deepEqual(generateTags({ predictions: [], colors: [] }, "en"), []);
});
