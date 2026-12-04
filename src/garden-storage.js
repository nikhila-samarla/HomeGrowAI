export const GARDEN_STORAGE_KEY = "homegrowai-plants";
export const PLANT_TYPES = ["Vegetable", "Fruit", "Flower", "Herb", "Other"];
export const GROWTH_STAGES = ["Seedling", "Growing", "Flowering", "Fruiting", "Harvested"];

export function isValidPlantDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function normalizePlants(value) {
  if (!Array.isArray(value)) return { plants: [], invalidCount: 1 };
  const plants = [];
  const ids = new Set();
  let invalidCount = 0;

  value.forEach((entry, index) => {
    if (!entry || typeof entry !== "object" || typeof entry.name !== "string" ||
        !entry.name.trim() || !isValidPlantDate(entry.date)) {
      invalidCount += 1;
      return;
    }

    const usableId = (typeof entry.id === "string" && entry.id.trim()) ||
      (typeof entry.id === "number" && Number.isSafeInteger(entry.id));
    const baseId = usableId ? String(entry.id).trim() : `recovered-${index}`;
    let id = baseId;
    let suffix = 1;
    while (ids.has(id)) id = `${baseId}-${suffix++}`;
    ids.add(id);

    const activities = typeof entry.activities === "string" && /^\d+$/.test(entry.activities)
      ? Number(entry.activities)
      : entry.activities;
    plants.push({
      id,
      name: entry.name.trim(),
      type: PLANT_TYPES.includes(entry.type) ? entry.type : "Other",
      date: entry.date,
      stage: GROWTH_STAGES.includes(entry.stage) ? entry.stage : "Seedling",
      activities: Number.isSafeInteger(activities) && activities >= 0 ? activities : 0,
    });
  });
  return { plants, invalidCount };
}

export function loadGarden(storage) {
  try {
    const saved = (storage ?? globalThis.localStorage).getItem(GARDEN_STORAGE_KEY);
    if (saved === null) return { plants: [], message: "" };
    const { plants, invalidCount } = normalizePlants(JSON.parse(saved));
    return {
      plants,
      message: invalidCount
        ? "Some saved garden entries could not be read. Any valid plants are shown."
        : "",
    };
  } catch {
    return {
      plants: [],
      message: "Your saved garden could not be loaded on this device. The saved data has not been changed.",
    };
  }
}

export function saveGarden(plants, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(GARDEN_STORAGE_KEY, JSON.stringify(plants));
    return { saved: true, message: "" };
  } catch {
    return {
      saved: false,
      message: "Your latest garden changes could not be saved on this device. They may be lost when you leave this page or reload.",
    };
  }
}
