import { useEffect, useRef, useState } from "react";
import "./MiniGame.css";

const questions = [
  { en: ["Which part of a plant takes up water?", ["Leaves", "Roots", "Flowers", "Fruits"]], te: ["మొక్కలో ఏ భాగం నీటిని పీల్చుకుంటుంది?", ["ఆకులు", "వేర్లు", "పూలు", "పండ్లు"]], answer: 1 },
  { en: ["Which material can be used to make compost?", ["Plastic", "Glass", "Dry leaves", "Metal"]], te: ["కంపోస్టు చేయడానికి దేనిని వాడవచ్చు?", ["ప్లాస్టిక్", "గాజు", "ఎండిన ఆకులు", "ఇనుము"]], answer: 2 },
  { en: ["When is a good time to water plants?", ["Morning", "Midnight", "Hot afternoon", "Never"]], te: ["మొక్కలకు నీరు పోయడానికి ఏ సమయం మంచిది?", ["ఉదయం", "అర్ధరాత్రి", "మధ్యాహ్నం ఎండలో", "ఎప్పుడూ పోయకూడదు"]], answer: 0 },
  { en: ["Which plant is useful in a kitchen garden?", ["Curry leaves", "Pine tree", "Only cactus", "Bamboo"]], te: ["ఇంటి వంటకు ఏ మొక్క ఉపయోగపడుతుంది?", ["కరివేపాకు", "పైన్ చెట్టు", "ముళ్ల మొక్క మాత్రమే", "వెదురు"]], answer: 0 },
  { en: ["Which plant is used in some pest-control products?", ["Neem", "Plastic", "Paint", "Salt"]], te: ["కొన్ని పురుగు మందుల తయారీలో ఏ మొక్కను వాడతారు?", ["వేప", "ప్లాస్టిక్", "పెయింటు", "ఉప్పు"]], answer: 0 },
];
const plantOptions = { English: ["Rose", "Curry leaves", "Sunflower", "Lotus"], Telugu: ["గులాబీ", "కరివేపాకు", "పొద్దుతిరుగుడు", "తామర"] };

function MiniGame({ language = "Telugu" }) {
  const telugu = language === "Telugu";
  const [game, setGame] = useState("menu");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);
  const [plantGuess, setPlantGuess] = useState(null);
  const headingRef = useRef(null);
  const current = questions[questionIndex];
  const [question, options] = telugu ? current.te : current.en;
  const guesses = telugu ? plantOptions.Telugu : plantOptions.English;
  const showResult = selected !== null;
  useEffect(() => { headingRef.current?.focus(); }, [game, questionIndex]);

  const chooseAnswer = (index) => {
    if (showResult) return;
    setSelected(index);
    if (index === current.answer) setScore((previous) => previous + 1);
  };
  const nextQuestion = () => {
    if (!showResult) return;
    if (questionIndex === questions.length - 1) setGame("result");
    else { setQuestionIndex((previous) => previous + 1); setSelected(null); }
  };
  const restart = () => {
    setGame("menu"); setQuestionIndex(0); setScore(0); setSelected(null); setPlantGuess(null);
  };

  return <main className="mini-game-page" id="games-section" lang={telugu ? "te" : "en"}>
    <header className="game-heading"><h1>🌱 {telugu ? "ఆడుతూ నేర్చుకుందాం" : "Learn by playing"}</h1><p>{telugu ? "మొక్కల గురించి చిన్న ఆటలు. జవాబు తెలియకపోయినా ప్రయత్నించండి!" : "Try a few simple plant questions. You can learn as you play!"}</p></header>
    {game === "menu" && <div className="game-menu">
      <section className="game-option"><span aria-hidden="true">🧠</span><h2>{telugu ? "ఐదు ప్రశ్నల ఆట" : "Five-question quiz"}</h2><p>{telugu ? "ప్రతి ప్రశ్నకు ఒక జవాబును నొక్కండి." : "Choose one answer for each question."}</p><button onClick={() => setGame("quiz")}>{telugu ? "ప్రశ్నల ఆట మొదలుపెట్టండి" : "Start the quiz"}</button></section>
      <section className="game-option"><span aria-hidden="true">🌿</span><h2>{telugu ? "మొక్కను గుర్తించండి" : "Guess the plant"}</h2><p>{telugu ? "చెప్పిన గుర్తులు చూసి మొక్క పేరు ఎంచుకోండి." : "Read the clue and choose the plant."}</p><button onClick={() => setGame("plant")}>{telugu ? "మొక్క ఆట మొదలుపెట్టండి" : "Start plant game"}</button></section>
    </div>}
    {game === "quiz" && <section className="game-card" aria-labelledby="quiz-question">
      <p className="game-count">{telugu ? `ప్రశ్న ${questionIndex + 1} / ${questions.length}` : `Question ${questionIndex + 1} of ${questions.length}`}</p>
      <progress className="game-progress" value={questionIndex + 1} max={questions.length} aria-label={telugu ? "పూర్తి చేసిన ప్రశ్నలు" : "Quiz progress"} />
      <h2 id="quiz-question" ref={headingRef} tabIndex={-1}>{question}</h2>
      <div className="quiz-options">{options.map((option, index) => <button key={index} className={showResult && index === current.answer ? "correct" : showResult && index === selected ? "incorrect" : ""} onClick={() => chooseAnswer(index)} disabled={showResult}>{showResult && index === current.answer ? "✓ " : showResult && index === selected ? "✕ " : ""}{option}</button>)}</div>
      {showResult && <><p className="game-feedback" role="status">{selected === current.answer ? (telugu ? "✓ సరైన జవాబు!" : "✓ Correct answer!") : (telugu ? `సరైన జవాబు: ${options[current.answer]}.` : `The correct answer is ${options[current.answer]}.`)}</p><button className="game-main-button" onClick={nextQuestion}>{questionIndex === questions.length - 1 ? (telugu ? "నా మార్కులు చూడండి" : "See my score") : (telugu ? "తర్వాతి ప్రశ్న" : "Next question")}</button></>}
      <button className="game-back-button" onClick={restart}>{telugu ? "← ఆటల పేజీకి" : "← Back to games"}</button>
    </section>}
    {game === "result" && <section className="game-card game-result"><span aria-hidden="true">🏆</span><h2 ref={headingRef} tabIndex={-1}>{telugu ? "ఆట పూర్తయింది!" : "Quiz complete!"}</h2><p className="game-score">{score} / {questions.length}</p><p>{score === questions.length ? (telugu ? "అన్ని జవాబులు సరైనవే. బాగా చేశారు!" : "All your answers were right. Well done!") : (telugu ? "మంచి ప్రయత్నం! మళ్లీ ఆడి మరింత నేర్చుకోండి." : "Good effort! Play again and keep learning.")}</p><button className="game-main-button" onClick={restart}>{telugu ? "మళ్లీ ఆడండి" : "Play again"}</button></section>}
    {game === "plant" && <section className="game-card plant-game"><span aria-hidden="true">🌿</span><h2 ref={headingRef} tabIndex={-1}>{telugu ? "నేను ఏ మొక్కను?" : "Which plant am I?"}</h2><p>{telugu ? "నాకు పచ్చని ఆకులు ఉంటాయి. వంటలో సువాసన కోసం నా ఆకులను వాడతారు. నేను ఏ మొక్కను?" : "I have green leaves. People add my leaves to food for their familiar aroma. Which plant am I?"}</p><div className="quiz-options">{guesses.map((plant, index) => <button key={index} className={plantGuess !== null && index === 1 ? "correct" : plantGuess === index ? "incorrect" : ""} onClick={() => setPlantGuess(index)} disabled={plantGuess !== null}>{plantGuess !== null && index === 1 ? "✓ " : plantGuess === index ? "✕ " : ""}{plant}</button>)}</div>{plantGuess !== null && <p className="game-feedback" role="status">{plantGuess === 1 ? (telugu ? "✓ సరైన జవాబు! కరివేపాకు వంటకు సువాసన ఇస్తుంది." : "✓ Correct! Curry leaves add their aroma to cooking.") : (telugu ? "సరైన జవాబు: కరివేపాకు. మళ్లీ ప్రయత్నిద్దాం!" : "The correct answer is curry leaves. Try again!")}</p>}<button className="game-main-button" onClick={restart}>{telugu ? "← ఆటల పేజీకి" : "← Back to games"}</button></section>}
  </main>;
}
export default MiniGame;
