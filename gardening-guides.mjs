// Original plain-language summaries, supported by university extension guidance.
// Keep these as first checks, not plant-specific diagnoses or treatment prescriptions.
export const gardeningGuideSources = Object.freeze([
  Object.freeze({
    guide: "yellow-leaves",
    title: "University of California IPM — Houseplant Problems",
    url: "https://ipm.ucanr.edu/home-and-landscape/houseplant-problems/",
  }),
  Object.freeze({
    guide: "watering",
    title: "Virginia Cooperative Extension — Properly Watering Container Houseplants",
    url: "https://ext.vt.edu/content/pubs_ext_vt_edu/en/SPES/spes-804.html",
  }),
  Object.freeze({
    guide: "sowing-seeds",
    title: "University of Minnesota Extension — Starting seeds indoors",
    url: "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/starting-seeds-indoors",
  }),
]);

const guides = Object.freeze({
  "yellow-leaves": Object.freeze({
    English: "Touch the soil to check its moisture and make sure water can drain out of the pot. Look under the leaves for pests and check whether the plant gets suitable light. The cause is not certain, so do not guess a fertilizer or pesticide treatment; if it continues, ask a local garden adviser with the plant details.",
    Telugu: "ముందుగా మట్టిని తాకి తడి ఎలా ఉందో చూడండి, కుండీలో నీరు బయటకు పోతుందో చూసుకోండి. ఆకుల కింద పురుగులు ఉన్నాయో, మొక్కకు సరిపడా వెలుతురు వస్తుందో చూడండి. కారణం తెలియకుండా ఎరువు లేదా పురుగు మందు వేయకండి; సమస్య కొనసాగితే మొక్క వివరాలతో స్థానిక తోటపని నిపుణుడిని అడగండి.",
  }),
  watering: Object.freeze({
    English: "Touch the soil to check its moisture before watering. If it is still wet, do not immediately water again, and check that the pot's drainage holes are open. Water needs change with the plant, pot and weather, so do not assume every plant needs the same amount every day.",
    Telugu: "నీరు పోయే ముందు మట్టిని తాకి తడి ఉందో చూడండి. మట్టి ఇంకా తడిగా ఉంటే వెంటనే మళ్లీ నీరు పోయకండి, కుండీ కింద నీరు బయటకు పోయే రంధ్రాలు మూసుకుపోలేదో చూడండి. మొక్క రకం, కుండీ, వాతావరణాన్ని బట్టి నీటి అవసరం మారుతుంది కాబట్టి అన్ని మొక్కలకు రోజూ ఒకే మోతాదు అని నిర్ణయించకండి.",
  }),
  "sowing-seeds": Object.freeze({
    English: "Fill a small container with drainage holes with a suitable seed-starting mix. Planting depth varies by seed, so follow the seed packet's instructions. Moisten gently after sowing and keep the mix from drying out or becoming waterlogged.",
    Telugu: "రంధ్రాలున్న చిన్న కుండీలో, విత్తనాలు నాటడానికి సరిపోయే మెత్తని మిశ్రమం నింపండి. నాటే లోతు విత్తనాన్ని బట్టి మారుతుంది కాబట్టి పొట్లంపై సూచనలు పాటించండి. నాటిన తర్వాత మెల్లగా తడపండి; మిశ్రమం ఎండిపోకుండా, నీరు నిలవకుండా చూసుకోండి.",
  }),
});

const unrelatedOrSpecialized = /\b(?:css|html|javascript|python|programming|code|icon|logo|video|game|medicine|medical|jaundice|patient|human|skin|eyes?|teeth|recipe|cook(?:ing)?|eat(?:ing)?|pesticides?|fungicides?|fertili[sz]ers?|dos(?:e|age)|spray|mix(?:ing)?|virus|disease)\b|కంప్యూటర్|ప్రోగ్రా|వీడియో|ఐకాన్|వైద్య|జ్వరం|రోగి|మనిషి|చర్మ|కళ్ళు|కళ్లు|తిన|వంట|మందు|ఎరువు|వ్యాధి|మోతాదు|కలప/u;
const otherColorSubject = /\b(?:fruit|fruits|flowers?|petals?|bananas?)\b|పండు|పండ్లు|పూలు|పువ్వు|రేకులు/u;
const leaf = /\b(?:leaf|leaves)\b|ఆకులు|ఆకుల|ఆకు/u;
const yellow = /\b(?:yellow|yellowing|yellowed)\b|పసుపు/u;
const seed = /\bseeds?\b|విత్తనా|విత్తనం|విత్తనము|గింజ/u;
const container = /\b(?:pots?|containers?)\b|కుండీ|కుండి|కుండీల|పాత్ర/u;
const sow = /\b(?:sow|sowing|plant|planting|start|starting)\b|నాట|నాటు|నాటా|వేయాల/u;
const failedGermination = /\b(?:not|never|failed|failure|rotting|rotten)\b|మొలక|కుళ్ళ|రావడం లేదు|రాలేదు/u;

function genericWatering(question) {
  return /^(?:when (?:should|do) i water (?:my |a |the )?plants?|how (?:can|do) i (?:tell|know) when (?:my |a |the )?plants? needs? water|how do i know when to water (?:my |a |the )?plants?|how often should i water (?:my |a |the )?plants?)$/u.test(question) ||
    /^(?:(?:నా|మా|ఈ) )?మొక్క(?:కు|లకు) నీరు (?:ఎప్పుడు పోయాలి|ఎప్పుడు పోయాలో ఎలా తెలుసుకోవాలి|కావాలో ఎలా తెలుసుకోవాలి|అవసరమో ఎలా తెలుసుకోవాలి)$/u.test(question);
}

export function lookupGardeningGuide(question) {
  if (typeof question !== "string") return null;
  const text = question.normalize("NFC").trim().toLowerCase().replace(/\s+/gu, " ");
  if (!text || text.length > 220 || (text.match(/[?？]/gu) || []).length > 1 || unrelatedOrSpecialized.test(text)) return null;
  const simple = text.replace(/[?.!।]+$/gu, "").trim();
  const candidates = [];
  if (leaf.test(simple) && yellow.test(simple) && !otherColorSubject.test(simple) && !seed.test(simple)) candidates.push("yellow-leaves");
  if (genericWatering(simple)) candidates.push("watering");
  if (seed.test(simple) && container.test(simple) && sow.test(simple) && !failedGermination.test(simple) && !leaf.test(simple)) candidates.push("sowing-seeds");
  if (candidates.length !== 1) return null;
  // Return a fresh object so one request cannot change later users' guidance.
  return { ...guides[candidates[0]] };
}
