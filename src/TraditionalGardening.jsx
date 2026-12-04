import "./TraditionalGardening.css";

const practices = [
  { image: "traditional.jpg", en: ["Start near your home", "Choose a place with suitable sunlight. Start with familiar plants such as tomato, brinjal, chilli or curry leaves."], te: ["ఇంటి దగ్గర తోట మొదలుపెట్టండి", "మొక్కకు సరిపడా ఎండ వచ్చే చోటును ఎంచుకోండి. టమాటా, వంకాయ, మిరప లేదా కరివేపాకుతో మొదలుపెట్టవచ్చు."] },
  { image: "compost.jpg", en: ["Use well-rotted compost", "Mix fully decomposed compost into the soil. Compost can be made from dry leaves and suitable vegetable scraps. Do not put fresh manure directly on edible leaves."], te: ["బాగా మగ్గిన కంపోస్టు వాడండి", "మట్టిలో బాగా మగ్గిన కంపోస్టు కలపండి. ఎండిన ఆకులు, కూరగాయ తొక్కలతో కంపోస్టు తయారు చేయవచ్చు. పచ్చి పేడను తినే ఆకులపై నేరుగా వేయకండి."] },
  { image: "save.jpg", en: ["Save healthy seeds", "Collect mature seeds from healthy plants. Dry them well and keep them in a labelled, dry container for the next season."], te: ["మంచి విత్తనాలు దాచుకోండి", "ఆరోగ్యంగా ఉన్న మొక్కల నుంచి బాగా ముదిరిన విత్తనాలు తీసుకోండి. బాగా ఆరబెట్టి, పేరు రాసిన పొడి డబ్బాలో దాచండి."] },
  { image: "pest-control.jpg", en: ["Check leaves for pests", "Look under the leaves regularly. Remove badly damaged leaves. If using a neem product, follow its label and test it on a small area first."], te: ["ఆకుల కింద పురుగులు చూడండి", "ఆకుల కింద తరచూ చూడండి. బాగా దెబ్బతిన్న ఆకులను తీసేయండి. వేప మందు వాడితే ప్యాకెట్ సూచనలు పాటించి, ముందుగా కొద్దిపాటి ఆకులపై పరీక్షించండి."] },
  { image: "water.jpg", en: ["Check the soil before watering", "Touch the soil to check its moisture. Water near the roots when needed, preferably in the morning. Let extra water drain away."], te: ["మట్టి చూసి నీరు పోయండి", "మట్టిని తాకి తేమ ఉందో చూడండి. అవసరమైనప్పుడే వేర్ల దగ్గర నీరు పోయండి. ఉదయం పోస్తే మంచిది. ఎక్కువ నీరు బయటకు పోయేలా చూడండి."] },
  { image: "kitchen.jpg", en: ["Grow useful kitchen plants", "Use a small patch or pots for vegetables and herbs your family uses. Start with a few plants and add more as you learn."], te: ["ఇంట్లో వాడే మొక్కలు పెంచండి", "ఇంటి వంటకు ఉపయోగపడే కూరగాయలు, ఆకుకూరలను చిన్న స్థలంలో లేదా కుండీల్లో పెంచండి. మొదట కొన్ని మొక్కలతో మొదలుపెట్టండి."] },
];

function TraditionalGardening({ language = "Telugu" }) {
  const telugu = language === "Telugu";
  return <main className="traditional-page" id="traditional-section" lang={telugu ? "te" : "en"}>
    <header className="traditional-hero"><h1>🌿 {telugu ? "మన ఇంటి తోట పద్ధతులు" : "Traditional home gardening"}</h1><p>{telugu ? "మనకు తెలిసిన సులభమైన పద్ధతులతో మొక్కలను బాగా పెంచుకుందాం." : "Simple, familiar ways to care for a healthy home garden."}</p></header>
    <div className="traditional-grid">{practices.map((practice, index) => {
      const [title, description] = telugu ? practice.te : practice.en;
      return <article className="traditional-content" key={practice.image}><img src={`/${practice.image}`} alt={title} loading="lazy" width="600" height="360" /><div><p className="practice-number">{telugu ? `పద్ధతి ${index + 1}` : `Step ${index + 1}`}</p><h2>{title}</h2><p>{description}</p></div></article>;
    })}</div>
    <aside className="traditional-conclusion"><h2>🌱 {telugu ? "రోజూ కొద్దిసేపు మొక్కలను చూడండి" : "Check your plants every day"}</h2><p>{telugu ? "ఆకులు, మట్టి, పురుగులను గమనించండి. సమస్య కనిపిస్తే ‘అడగండి’ పేజీలో మీ ప్రశ్నను మాట్లాడి అడగవచ్చు." : "Look at the leaves, soil and pests. If you notice a problem, open Ask and speak your question."}</p></aside>
  </main>;
}
export default TraditionalGardening;
