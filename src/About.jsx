import "./Home.css";

const content = {
  Telugu: {
    title: "HomeGrowAI గురించి",
    intro: "ఇంట్లో మొక్కలు పెంచే వారికి సులభంగా సహాయం అందించడమే మా ఉద్దేశం.",
    imageAlt: "ఇంటి దగ్గర పెంచుతున్న కూరగాయల తోట",
    heading: "మీ ఇంటి తోటకు తోడు",
    story: "మొక్కలకు నీరు ఎప్పుడు పోయాలి, ఎంత ఎండ అవసరం, ఆకులు ఎందుకు మారుతున్నాయి వంటి సందేహాలు అందరికీ వస్తాయి. అలాంటి ప్రశ్నలను తెలుగులో అడిగి అర్థమయ్యే సలహా పొందడానికి HomeGrowAI రూపొందించాము.",
    features: [
      ["🎤", "తెలుగులో మాట్లాడండి", "టైప్ చేయాల్సిన అవసరం లేకుండా మీ ప్రశ్నను మాట్లాడి చెప్పవచ్చు."],
      ["🌱", "మొక్కల సంరక్షణ", "నీరు, ఎండ, మట్టి, ఎరువు, చీడపీడల గురించి ప్రశ్నలు అడగవచ్చు."],
      ["🌏", "రెండు భాషల్లో సమాధానం", "తెలుగు, English రెండింటిలో వివరణ చూసుకోవచ్చు."],
      ["🪴", "మీ తోట వివరాలు", "మీ మొక్కలను ‘నా తోట’లో చేర్చి వాటి పెరుగుదలను గమనించవచ్చు."],
    ],
    purposeTitle: "మా ఆశయం",
    purpose: "కుటుంబాలు ఇంటి దగ్గర కూరగాయలు, పండ్లు, ఉపయోగపడే మొక్కలు పెంచుకునేలా ప్రోత్సహించడం. ఒక్కో మొక్కతో మన చుట్టూ పచ్చదనం పెంచుకుందాం.",
    ask: "మాట్లాడి అడగండి",
  },
  English: {
    title: "About HomeGrowAI",
    intro: "We want to make help with home gardening easy to understand and use.",
    imageAlt: "A vegetable garden growing near a home",
    heading: "A helping hand for your home garden",
    story: "Gardeners often have questions about watering, sunlight and changes in their plants. We created HomeGrowAI so people can ask those questions in Telugu or English and get simple gardening guidance.",
    features: [
      ["🎤", "Ask by speaking", "Say your question without needing to type it."],
      ["🌱", "Help with plant care", "Ask about water, sunlight, soil, fertilizers, pests and plant problems."],
      ["🌏", "Two languages", "Read explanations in both Telugu and English."],
      ["🪴", "Keep your garden details", "Add plants to My Garden and track their growth."],
    ],
    purposeTitle: "Our purpose",
    purpose: "We encourage families to grow vegetables, fruits and useful plants in the space around their homes. Every plant can help create a greener neighbourhood.",
    ask: "Ask by voice",
  },
};

function About({ language = "Telugu", onAsk }) {
  const text = content[language] || content.Telugu;
  return (
    <main className="information-page about-page" lang={language === "English" ? "en" : "te"}>
      <div className="information-heading"><span className="information-symbol" aria-hidden="true">🌿</span><h1>{text.title}</h1><p>{text.intro}</p></div>
      <section className="information-story">
        <img src="/kitchen.jpg" alt={text.imageAlt} loading="lazy" decoding="async" width="720" height="480" />
        <div><h2>{text.heading}</h2><p>{text.story}</p></div>
      </section>
      <div className="information-card-grid">
        {text.features.map(([icon, title, detail]) => <section className="information-section" key={title}><span className="information-card-icon" aria-hidden="true">{icon}</span><h2>{title}</h2><p>{detail}</p></section>)}
      </div>
      <section className="information-section information-purpose"><h2>{text.purposeTitle}</h2><p>{text.purpose}</p>
        {onAsk && <button type="button" className="information-ask" onClick={onAsk}><span aria-hidden="true">🎤 </span>{text.ask}</button>}
      </section>
    </main>
  );
}

export default About;
