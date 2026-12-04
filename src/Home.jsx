import "./Home.css";

const content = {
  Telugu: {
    title: "ఎలా ఉపయోగించాలి?",
    intro: "మొక్కల గురించి మీ సందేహాన్ని తెలుగులో మాట్లాడి అడగండి. టైప్ చేసి కూడా అడగవచ్చు.",
    stepsTitle: "ఈ నాలుగు పనులు చేయండి",
    steps: [
      ["🎤", "ముందుగా భాష ఎంచుకోండి", "పేజీ పైభాగంలో తెలుగు లేదా English ఎంచుకోండి. పెద్ద ‘మాట్లాడి అడగండి’ బటన్ నొక్కండి. అనుమతి అడిగితే Allow / అనుమతించు నొక్కండి."],
      ["🗣️", "మీ ప్రశ్న చెప్పి ఆపండి", "‘ఇప్పుడు మాట్లాడండి’ అని కనిపించాక ఫోనుకు దగ్గరగా స్పష్టంగా మాట్లాడండి. పూర్తయ్యాక ‘చెప్పడం అయింది · ఆపండి’ నొక్కండి."],
      ["✅", "ప్రశ్న సరిగా ఉందో చూడండి", "ప్రశ్న సరిగా ఉంటే ‘అవును · సమాధానం చెప్పండి’ నొక్కండి. తప్పుంటే మార్చండి లేదా ‘మళ్లీ చెప్పాలి’ నొక్కండి."],
      ["🔊", "సమాధానం వినండి", "మళ్లీ వినడానికి ‘సమాధానం వినండి’ నొక్కండి. మరో భాషలో వివరణ కావాలంటే దాని పేరును నొక్కండి."],
    ],
    tipsTitle: "మాటలు సరిగా వినిపించాలంటే",
    tips: ["టీవీ లేదా వాహనాల శబ్దం తక్కువగా ఉన్న చోట మాట్లాడండి.", "ఒక్కసారి ఒక చిన్న ప్రశ్న అడగండి. మొక్క పేరు కూడా చెప్పండి.", "ఉదాహరణ: ‘నా టమాటా ఆకులు పసుపుగా ఉన్నాయి. ఏం చేయాలి?’"],
    ask: "ప్రశ్న అడిగే పేజీకి వెళ్లండి",
    note: "మాట్లాడలేకపోతే ప్రశ్నను టైప్ చేయండి. మీ తోటలోని మొక్కల వివరాలను ‘నా తోట’లో ఉంచుకోవచ్చు.",
  },
  English: {
    title: "How to use HomeGrowAI",
    intro: "Speak your gardening question in Telugu or English. You can also type it.",
    stepsTitle: "Follow these four steps",
    steps: [
      ["🎤", "Choose your language first", "Select Telugu or English at the top of the page. Tap the large Ask by voice button. Choose Allow if your phone asks for microphone access."],
      ["🗣️", "Speak, then stop", "When Speak now appears, say your question clearly near the phone. Tap Finished speaking · Stop when you finish."],
      ["✅", "Check your question", "If the question is right, tap Yes · get my answer. Correct a mistake or choose Record again if needed."],
      ["🔊", "Listen to your answer", "Tap Listen to the answer to hear it again. Open the other language's explanation if you want it."],
    ],
    tipsTitle: "Help the app hear you clearly",
    tips: ["Move away from loud televisions or traffic.", "Ask one short question at a time and include the plant's name.", "For example: ‘My tomato leaves are turning yellow. What should I do?’"],
    ask: "Go to Ask",
    note: "If you cannot speak, type your question. Use My Garden to keep details about your plants.",
  },
};

function Home({ language = "Telugu", onAsk }) {
  const text = content[language] || content.Telugu;
  return (
    <main className="information-page howto-page" lang={language === "English" ? "en" : "te"}>
      <div className="information-heading">
        <span className="information-symbol" aria-hidden="true">🌱</span>
        <h1>{text.title}</h1>
        <p>{text.intro}</p>
        {onAsk && <button type="button" className="information-ask" onClick={onAsk}><span aria-hidden="true">🎤 </span>{text.ask}</button>}
      </div>
      <section className="information-section" aria-labelledby="howto-steps">
        <h2 id="howto-steps">{text.stepsTitle}</h2>
        <ol className="howto-steps">
          {text.steps.map(([icon, title, detail], index) => (
            <li key={title}>
              <span className="howto-step-number" aria-hidden="true">{index + 1}</span>
              <div><h3><span aria-hidden="true">{icon} </span>{title}</h3><p>{detail}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <section className="information-section information-tips" aria-labelledby="voice-tips">
        <h2 id="voice-tips">{text.tipsTitle}</h2>
        <ul>{text.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      </section>
      <p className="information-note">{text.note}</p>
    </main>
  );
}

export default Home;
