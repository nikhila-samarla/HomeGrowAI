import test from "node:test";
import assert from "node:assert/strict";
import { lookupGardeningGuide, gardeningGuideSources } from "../gardening-guides.mjs";

test("clear leaf-yellowing questions in either language receive the same first-check guidance", () => {
  const english = lookupGardeningGuide("What should I check if my tomato leaves turn yellow?");
  const telugu = lookupGardeningGuide("టమాటా మొక్క ఆకులు పసుపుగా మారితే ఏం తనిఖీ చేయాలి?");
  assert.deepEqual(telugu, english);
  assert.match(telugu.Telugu, /మట్టిని తాకి/);
  assert.match(english.English, /cause is not certain/);
  assert.doesNotMatch(english.English, /nitrogen deficiency|root rot|\d+\s*(?:ml|grams?)/i);
});

test("generic watering routes preserve plant-specific questions for the AI", () => {
  assert.ok(lookupGardeningGuide("How can I tell when my plant needs water?"));
  assert.ok(lookupGardeningGuide("మొక్కకు నీరు ఎప్పుడు పోయాలో ఎలా తెలుసుకోవాలి?"));
  for (const question of ["Water basil?", "How do I water basil?", "తులసికి నీరు ఎప్పుడు పోయాలి?", "When should I water my basil plant?", "How much water does an orchid need?"]) {
    assert.equal(lookupGardeningGuide(question), null, question);
  }
});

test("container seed-sowing guidance follows the packet rather than inventing a depth", () => {
  const english = lookupGardeningGuide("How do I sow tomato seeds in a pot?");
  const telugu = lookupGardeningGuide("టమాటా విత్తనాలను కుండీలో ఎలా నాటాలి?");
  assert.deepEqual(telugu, english);
  assert.match(english.English, /seed packet/);
  assert.match(telugu.Telugu, /పొట్లంపై సూచనలు/);
  assert.doesNotMatch(english.English, /\d/);
  assert.equal(lookupGardeningGuide("Why are my seeds in a pot not germinating?"), null);
});

test("repotting aftercare keeps immediate watering and later wet-soil conditions equivalent", () => {
  const english = lookupGardeningGuide("How should I care for my chilli plant after repotting?");
  const telugu = lookupGardeningGuide("మిరప మొక్కను కొత్త కుండీలోకి మార్చిన తర్వాత ఎలా చూసుకోవాలి?");
  const moved = lookupGardeningGuide("How should I care for my chilli plant after moving it into a larger pot?");
  assert.ok(english);
  assert.deepEqual(telugu, english);
  assert.deepEqual(moved, english);
  assert.match(english.English, /Immediately after repotting, water slowly/);
  assert.match(telugu.Telugu, /మార్చిన వెంటనే.*నీరు బయటకు వచ్చే వరకు/u);
  assert.match(english.English, /Before watering again.*if it is still wet, wait/u);
  assert.match(telugu.Telugu, /మళ్లీ నీరు పోసే ముందు.*ఇంకా తడిగా ఉంటే నీరు పోయకుండా ఆగండి/u);
  assert.doesNotMatch(telugu.Telugu, /తడిగా ఉంటే బాగా నీరు పోయండి/u);
  for (const question of [
    "How do I repot my chilli plant?",
    "How should I care for my chilli plant before repotting?",
    "Why is my chilli plant wilting after repotting?",
    "How should I care for my cactus plant after repotting?",
    "The soil is still wet; how should I care for my plant after repotting?",
    "How should I care for my plant after repotting if the soil is wet?",
    "కొత్త కుండీలోకి మార్చిన తర్వాత మొక్క మట్టి తడిగా ఉంది. నీరు పోయాలా?",
    "మొక్కను కొత్త కుండీలోకి మార్చిన తర్వాత మట్టి తడి ఉంది, ఎలా చూసుకోవాలి?",
    "మిరప మొక్కను కొత్త కుండీలోకి మార్చిన తర్వాత ఏ మందు ఎంత వేయాలి?",
    "మిరప మొక్కను కొత్త కుండీలోకి మార్చిన తర్వాత ఆకులు వాడిపోతున్నాయి, ఎలా చూసుకోవాలి?",
    "How should I care for a plant after repotting in a video game?",
  ]) assert.equal(lookupGardeningGuide(question), null, question);
});

test("unrelated topics, treatment requests and other yellow plant parts are not swallowed", () => {
  for (const question of [
    "How do I code a yellow leaf icon in CSS?", "My eyes and skin are yellow; is it jaundice?",
    "Which medicine treats yellow leaves?", "నా మొక్క ఆకులు పసుపుగా ఉన్నాయి, ఏ మందు ఎంత వేయాలి?",
    "My tomato fruit is yellow", "నా మొక్క పూలు పసుపుగా ఉన్నాయి", "Yellow flowers grow next to green leaves",
    "My leaves are green but the fruit is yellow", "How do I plant random seeds in a Python video game?",
    "ఆకులు పసుపుగా ఉన్నాయి, విత్తనాలను కుండీలో ఎలా నాటాలి?", "Leaves yellow? How much fertilizer?",
  ]) assert.equal(lookupGardeningGuide(question), null, question);
});

test("ambiguous inputs stay with the AI and guidance objects cannot contaminate later requests", () => {
  for (const question of [null, {}, "", "మొక్కకు సమస్య ఉంది", "Why does this happen?", `My leaves are yellow ${"x".repeat(230)}`]) {
    assert.equal(lookupGardeningGuide(question), null);
  }
  const first = lookupGardeningGuide("When should I water my plants?");
  first.Telugu = "changed";
  assert.notEqual(lookupGardeningGuide("When should I water my plants?").Telugu, "changed");
  assert.equal(new Set(gardeningGuideSources.map(source => source.guide)).size, 4);
  assert.ok(gardeningGuideSources.every(source => /^https:\/\//.test(source.url)));
});
