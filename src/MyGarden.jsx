import { useRef, useState } from "react";
import { GROWTH_STAGES, PLANT_TYPES, isValidPlantDate, loadGarden, saveGarden } from "./garden-storage";
import "./MyGarden.css";

const typeNames = { Vegetable: "కూరగాయ", Fruit: "పండ్ల మొక్క", Flower: "పూల మొక్క", Herb: "ఆకుకూర / సుగంధ మొక్క", Other: "ఇతర మొక్క" };
const stageNames = { Seedling: "చిన్న మొక్క", Growing: "పెరుగుతోంది", Flowering: "పూలు వచ్చాయి", Fruiting: "కాయలు వచ్చాయి", Harvested: "పంట కోశాము" };
const storageNotices = {
  "Some saved garden entries could not be read. Any valid plants are shown.": "కొన్ని పాత వివరాలు తెరవలేకపోయాము. అందుబాటులో ఉన్న మొక్కల వివరాలు చూపిస్తున్నాము.",
  "Your saved garden could not be loaded on this device. The saved data has not been changed.": "ఈ ఫోన్‌లో మీ తోట వివరాలు తెరవలేకపోయాము. పాత వివరాలను మార్చలేదు.",
  "Your latest garden changes could not be saved on this device. They may be lost when you leave this page or reload.": "కొత్త వివరాలు ఈ ఫోన్‌లో సేవ్ కాలేదు. పేజీ మూసినా, మళ్లీ తెరిచినా ఈ మార్పులు పోవచ్చు.",
};

function GardenSummary({ plants, telugu }) {
  const summary = [
    [plants.length, telugu ? "మొత్తం మొక్కలు" : "Total plants"],
    [plants.filter((plant) => plant.stage !== "Harvested").length, telugu ? "పెరుగుతున్న మొక్కలు" : "Growing plants"],
    [plants.reduce((sum, plant) => sum + plant.activities, 0), telugu ? "చేసిన పనులు" : "Care activities"],
    [plants.filter((plant) => plant.stage === "Harvested").length, telugu ? "పంట కోసిన మొక్కలు" : "Harvested plants"],
  ];
  return (
    <section className="garden-progress-section" id="progress-section" aria-labelledby="garden-summary-title">
      <header className="garden-header">
        <h2 id="garden-summary-title">📊 {telugu ? "నా తోట ఎలా ఉంది?" : "My garden progress"}</h2>
        <p>{telugu ? "మీ మొక్కలు, చేసిన పనుల వివరాలు ఇక్కడ చూడండి." : "See your plants and the care you have recorded."}</p>
      </header>
      <div className="garden-summary">
        {summary.map(([total, label]) => <div className="summary-card" key={label}><strong>{total}</strong><p>{label}</p></div>)}
      </div>
    </section>
  );
}

function MyGarden({ page = "mygarden", language = "Telugu" }) {
  const telugu = language === "Telugu";
  const [initialGarden] = useState(() => loadGarden());
  const [plants, setPlants] = useState(initialGarden.plants);
  const [storageMessage, setStorageMessage] = useState(initialGarden.message);
  const [validationMessage, setValidationMessage] = useState(false);
  const [plantName, setPlantName] = useState("");
  const [plantType, setPlantType] = useState("Vegetable");
  const [plantDate, setPlantDate] = useState("");
  const [saved, setSaved] = useState(false);
  const nameRef = useRef(null);
  const typeRef = useRef(null);
  const dateRef = useRef(null);
  const nameValid = Boolean(plantName.trim()) && plantName.trim().length <= 120;
  const typeValid = PLANT_TYPES.includes(plantType);
  const dateValid = isValidPlantDate(plantDate);

  const commitPlants = (nextPlants) => {
    setPlants(nextPlants);
    const result = saveGarden(nextPlants);
    setStorageMessage(result.message);
    setSaved(result.saved);
  };
  const addPlant = (event) => {
    event.preventDefault();
    const name = plantName.trim();
    if (!nameValid || !typeValid || !dateValid) {
      setValidationMessage(true);
      (!nameValid ? nameRef : !typeValid ? typeRef : dateRef).current?.focus();
      return;
    }
    let id;
    do { id = `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
    while (plants.some((plant) => plant.id === id));
    commitPlants([...plants, { id, name, type: plantType, date: plantDate, stage: "Seedling", activities: 0 }]);
    setValidationMessage(false);
    setPlantName("");
    setPlantDate("");
  };
  const updateStage = (id, stage) => {
    if (GROWTH_STAGES.includes(stage)) commitPlants(plants.map((plant) => plant.id === id ? { ...plant, stage } : plant));
  };
  const recordActivity = (id) => {
    commitPlants(plants.map((plant) => plant.id === id ? { ...plant, activities: Math.min(plant.activities + 1, Number.MAX_SAFE_INTEGER) } : plant));
  };

  return (
    <main className="my-garden" lang={telugu ? "te" : "en"}>
      {storageMessage && <p className="garden-notice" role="alert">{telugu ? storageNotices[storageMessage] || "మీ తోట వివరాలు సేవ్ కాలేదు. పేజీని మూసే ముందు మళ్లీ ప్రయత్నించండి." : storageMessage}</p>}
      {page === "progress" ? <><h1 className="garden-page-title">{telugu ? "నా తోట వివరాలు" : "My garden progress"}</h1><GardenSummary plants={plants} telugu={telugu} /></> : <>
        <header className="garden-header" id="mygarden-section">
          <h1>🌱 {telugu ? "నా తోట" : "My garden"}</h1>
          <p>{telugu ? "మీ మొక్క పేరు చేర్చండి. దాని పెరుగుదలను గుర్తుంచుకోండి." : "Add a plant and keep track of its growth."}</p>
          <p className="garden-storage-note">{telugu ? "ఈ వివరాలు ఈ ఫోన్‌లో, ఈ బ్రౌజర్‌లో మాత్రమే ఉంటాయి." : "These details are saved only in this browser on this device."}</p>
        </header>
        <section className="add-plant-section" aria-labelledby="add-plant-title">
          <h2 id="add-plant-title">➕ {telugu ? "మొక్కను చేర్చండి" : "Add a plant"}</h2>
          {validationMessage && <p id="garden-form-error" className="garden-notice" role="alert">{telugu ? "మొక్క పేరు, రకం, నాటిన తేదీని సరిగా ఇవ్వండి. పేరు 120 అక్షరాలలోపు ఉండాలి." : "Enter a plant name of 1–120 characters, a category and a valid planting date."}</p>}
          <form onSubmit={addPlant} noValidate>
            <div className="garden-field"><label htmlFor="plant-name">{telugu ? "మొక్క పేరు" : "Plant name"}</label><input ref={nameRef} id="plant-name" type="text" placeholder={telugu ? "ఉదా: టమాటా, తులసి" : "For example: tomato, tulsi"} value={plantName} onChange={(event) => { setPlantName(event.target.value); setSaved(false); }} maxLength={120} required aria-invalid={validationMessage && !nameValid} aria-describedby={validationMessage && !nameValid ? "garden-form-error" : undefined} /></div>
            <div className="garden-field"><label htmlFor="plant-type">{telugu ? "మొక్క రకం" : "Plant category"}</label><select ref={typeRef} id="plant-type" value={plantType} onChange={(event) => setPlantType(event.target.value)} aria-invalid={validationMessage && !typeValid} aria-describedby={validationMessage && !typeValid ? "garden-form-error" : undefined}>{PLANT_TYPES.map((type) => <option key={type} value={type}>{telugu ? typeNames[type] : type}</option>)}</select></div>
            <div className="garden-field"><label htmlFor="plant-date">{telugu ? "నాటిన తేదీ" : "Planting date"}</label><input ref={dateRef} id="plant-date" type="date" value={plantDate} onChange={(event) => setPlantDate(event.target.value)} required aria-invalid={validationMessage && !dateValid} aria-describedby={validationMessage && !dateValid ? "garden-form-error" : undefined} /></div>
            <button type="submit">➕ {telugu ? "చేర్చండి" : "Add plant"}</button>
          </form>
          {saved && <p className="garden-saved" role="status">✓ {telugu ? "మీ తోట వివరాలు సేవ్ అయ్యాయి." : "Your garden details have been saved."}</p>}
        </section>
        <section className="plant-list-section" aria-labelledby="plant-list-title">
          <h2 id="plant-list-title">🌿 {telugu ? "నా మొక్కలు" : "My plants"}</h2>
          {plants.length === 0 ? <p className="empty-message">{telugu ? "ఇంకా మొక్కలు చేర్చలేదు. పైన మీ మొదటి మొక్క పేరు ఇవ్వండి." : "No plants yet. Add your first plant using the form above."}</p> : <div className="plant-grid">{plants.map((plant, index) => <article className="plant-card" key={plant.id}>
            <h3>🌱 {plant.name}</h3>
            <p>{telugu ? "రకం" : "Category"}: {telugu ? typeNames[plant.type] || typeNames.Other : plant.type}</p>
            <p>{telugu ? "నాటిన తేదీ" : "Planted on"}: <time dateTime={plant.date}>{plant.date.split("-").reverse().join("-")}</time></p>
            <p>{telugu ? "చేసిన పనులు" : "Care activities"}: {plant.activities}</p>
            <label htmlFor={`plant-stage-${index}`}>{telugu ? `${plant.name} ఇప్పుడు ఎలా ఉంది?` : `Growth stage for ${plant.name}`}</label>
            <select id={`plant-stage-${index}`} value={plant.stage} onChange={(event) => updateStage(plant.id, event.target.value)}>{GROWTH_STAGES.map((stage) => <option key={stage} value={stage}>{telugu ? stageNames[stage] : stage}</option>)}</select>
            <button onClick={() => recordActivity(plant.id)} aria-label={telugu ? `${plant.name}కు చేసిన పనిని చేర్చండి` : `Record activity for ${plant.name}`}>✓ {telugu ? "ఈ మొక్కకు పని చేశాను" : "Record a care activity"}</button>
            <p className="garden-card-help">{telugu ? "నీరు పోయినా, ఎరువు వేసినా ఈ బటన్ నొక్కండి." : "Use this after watering, feeding or another care task."}</p>
          </article>)}</div>}
        </section>
        <GardenSummary plants={plants} telugu={telugu} />
      </>}
    </main>
  );
}
export default MyGarden;
