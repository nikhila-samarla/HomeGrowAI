import "./MicroGardening.css";
const topics = [
  { icon: "🪴", en: ["Pots and containers", "Use pots or clean buckets with drainage holes. Choose a size suitable for the plant.", "Tomato, chilli, mint"], te: ["కుండీలు, బకెట్లు", "కింద నీరు పోయే రంధ్రాలు ఉన్న కుండీలు లేదా శుభ్రమైన బకెట్లు వాడండి. మొక్కకు సరిపడా పెద్ద కుండీ తీసుకోండి.", "టమాటా, మిరప, పుదీనా"] },
  { icon: "🏡", en: ["Balcony garden", "Place pots where they get suitable sunlight. Keep the walking space clear.", "Tulsi, rose, coriander"], te: ["బాల్కనీలో తోట", "తగినంత ఎండ వచ్చే చోట కుండీలు పెట్టండి. నడిచే దారికి అడ్డం లేకుండా చూడండి.", "తులసి, గులాబీ, కొత్తిమీర"] },
  { icon: "🌿", en: ["Wall stands", "Use a strong stand or hanging pot. Secure it well so it cannot fall.", "Money plant, suitable herbs"], te: ["గోడ దగ్గర స్టాండ్లు", "గట్టి స్టాండు లేదా వేలాడే కుండీ వాడండి. కింద పడకుండా బలంగా అమర్చండి.", "మనీ ప్లాంట్, చిన్న ఆకుకూరలు"] },
  { icon: "🥬", en: ["Kitchen garden", "Grow a few vegetables and herbs your family uses often.", "Curry leaves, tomato"], te: ["వంటింటికి ఉపయోగపడే తోట", "మీ ఇంట్లో తరచూ వాడే కూరగాయలు, ఆకుకూరలు పెంచండి.", "కరివేపాకు, టమాటా"] },
  { icon: "🌱", en: ["Terrace garden", "Check that the terrace can safely carry the pots. Protect drainage and waterproofing.", "Brinjal, chilli, okra"], te: ["మేడ మీద తోట", "కుండీల బరువును మేడ మోయగలదో చూసుకోండి. నీరు బయటకు వెళ్లే దారి, వాటర్‌ప్రూఫింగ్ దెబ్బతినకుండా చూడండి.", "వంకాయ, మిరప, బెండకాయ"] },
  { icon: "♻️", en: ["Reuse clean containers", "Reuse food-safe containers. Never use containers that held pesticides or other chemicals.", "Mint, coriander, spinach"], te: ["పాత డబ్బాలను ఉపయోగించండి", "ఆహారానికి వాడిన శుభ్రమైన డబ్బాలు తీసుకోండి. పురుగు మందులు లేదా రసాయనాలు ఉన్న డబ్బాలు వాడకండి.", "పుదీనా, కొత్తిమీర, పాలకూర"] },
];
function MicroGardening({ language = "Telugu" }) {
  const telugu = language === "Telugu";
  const tips = telugu ? ["కుండీ కింద నీరు పోయే రంధ్రాలు ఉండాలి.", "మంచి మట్టిలో బాగా మగ్గిన కంపోస్టు కలపండి.", "ఎండ వచ్చే సమయాన్ని బట్టి మొక్కను ఎంచుకోండి.", "మట్టిలో తేమ చూసి అవసరమైనప్పుడే నీరు పోయండి."] : ["Choose a pot with drainage holes.", "Mix well-rotted compost into suitable soil.", "Choose plants for the sunlight you have.", "Check soil moisture and water only when needed."];
  return <main className="micro-page" id="micro-section" lang={telugu ? "te" : "en"}>
    <header className="micro-hero"><h1>🪴 {telugu ? "చిన్న స్థలంలో తోట" : "Gardening in a small space"}</h1><p>{telugu ? "పెద్ద స్థలం అవసరం లేదు. ఇంటి దగ్గర ఖాళీ చోటు, కుండీలు ఉంటే మొదలుపెట్టవచ్చు." : "You can start with a few pots in the space you have at home."}</p></header>
    <div className="micro-grid">{topics.map((topic) => { const [title, description, plants] = telugu ? topic.te : topic.en; return <article className="micro-card" key={topic.icon}><div className="micro-icon" aria-hidden="true">{topic.icon}</div><h2>{title}</h2><p>{description}</p><div className="micro-plants"><strong>{telugu ? "పెంచగల మొక్కలు" : "Plants to try"}</strong><span>{plants}</span></div></article>; })}</div>
    <aside className="micro-tips"><h2>✓ {telugu ? "మొదలుపెట్టే ముందు" : "Before you start"}</h2><ul>{tips.map((tip) => <li key={tip}>{tip}</li>)}</ul></aside>
  </main>;
}
export default MicroGardening;
