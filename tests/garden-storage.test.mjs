import test from "node:test";
import assert from "node:assert/strict";
import { GARDEN_STORAGE_KEY, isValidPlantDate, loadGarden, normalizePlants, saveGarden } from "../src/garden-storage.js";

const plant = { id: 10, name: " Tomato ", type: "Vegetable", date: "2024-02-29", stage: "Growing", activities: 3 };

function memoryStorage(initialValue = null) {
  let value = initialValue;
  let writes = 0;
  return {
    getItem(key) { assert.equal(key, GARDEN_STORAGE_KEY); return value; },
    setItem(key, nextValue) { assert.equal(key, GARDEN_STORAGE_KEY); value = nextValue; writes += 1; },
    get writes() { return writes; },
  };
}

test("missing garden starts empty without writing to storage", () => {
  const storage = memoryStorage();
  assert.deepEqual(loadGarden(storage), { plants: [], message: "" });
  assert.equal(storage.writes, 0);
});

test("corrupt JSON and non-array JSON recover without overwriting existing data", () => {
  for (const raw of ["not json", "{}", "null", "123", '"garden"']) {
    const storage = memoryStorage(raw);
    const result = loadGarden(storage);
    assert.deepEqual(result.plants, []);
    assert.ok(result.message);
    assert.equal(storage.writes, 0);
  }
});

test("valid legacy plants are preserved and unsafe records are excluded", () => {
  const result = normalizePlants([
    plant,
    { name: "Mint", date: "2026-12-04", activities: "4" },
    { ...plant, id: "10", name: "Rose", activities: -1, stage: "invalid" },
    { ...plant, id: "10-1", name: "Tulsi", activities: Number.MAX_SAFE_INTEGER + 1 },
    null,
    { ...plant, name: "   " },
    { ...plant, date: "2026-02-30" },
  ]);
  assert.equal(result.invalidCount, 3);
  assert.equal(result.plants.length, 4);
  assert.deepEqual(result.plants[0], { ...plant, id: "10", name: "Tomato" });
  assert.equal(result.plants[1].activities, 4);
  assert.equal(result.plants[1].type, "Other");
  assert.equal(result.plants[1].stage, "Seedling");
  assert.equal(result.plants[2].activities, 0);
  assert.equal(result.plants[3].activities, 0);
  assert.equal(new Set(result.plants.map((entry) => entry.id)).size, 4);
});

test("partially recoverable gardens display a notice and preserve readable plants", () => {
  const storage = memoryStorage(JSON.stringify([plant, null]));
  const result = loadGarden(storage);
  assert.equal(result.plants.length, 1);
  assert.ok(result.message);
  assert.equal(storage.writes, 0);
});

test("blocked storage reads return a visible failure instead of throwing", () => {
  const result = loadGarden({ getItem() { throw new Error("access denied"); } });
  assert.deepEqual(result.plants, []);
  assert.match(result.message, /could not be loaded/);
});

test("quota failures are reported and do not mutate in-memory plants", () => {
  const plants = normalizePlants([plant]).plants;
  const before = structuredClone(plants);
  const result = saveGarden(plants, { setItem() { throw new Error("quota exceeded"); } });
  assert.equal(result.saved, false);
  assert.match(result.message, /could not be saved/);
  assert.deepEqual(plants, before);
});

test("saved garden changes round-trip with their stages and activity totals", () => {
  const storage = memoryStorage();
  const plants = normalizePlants([{ ...plant, stage: "Harvested", activities: 8 }]).plants;
  assert.deepEqual(saveGarden(plants, storage), { saved: true, message: "" });
  assert.deepEqual(loadGarden(storage), { plants, message: "" });
  assert.equal(storage.writes, 1);
});

test("planting dates reject impossible dates while accepting leap days", () => {
  assert.equal(isValidPlantDate("2024-02-29"), true);
  for (const value of ["2026-02-29", "2026-04-31", "2026-13-01", "2026-1-01", "", null]) {
    assert.equal(isValidPlantDate(value), false);
  }
});
