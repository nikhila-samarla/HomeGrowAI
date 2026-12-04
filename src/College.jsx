import "./College.css";

const content = {
  Telugu: {
    title: "మా కళాశాల",
    name: "రామచంద్ర కాలేజ్ ఆఫ్ ఇంజినీరింగ్",
    location: "ఏలూరు, ఆంధ్రప్రదేశ్",
    intro: "విద్య, ప్రాయోగిక అనుభవం, కొత్త ఆలోచనలతో విద్యార్థులు ఎదిగేందుకు కళాశాల తోడ్పడుతుంది.",
    imageAlt: "ఏలూరులోని రామచంద్ర కాలేజ్ ఆఫ్ ఇంజినీరింగ్ ప్రాంగణం",
    projectTitle: "గ్రామానికి ఉపయోగపడే మా ప్రాజెక్ట్",
    project: "మా సామాజిక సేవా ప్రాజెక్ట్‌లో భాగంగా HomeGrowAI రూపొందించాము. సూర్యారావుపేట గ్రామంలో ఇంటి తోటలు, పర్యావరణం పట్ల అవగాహన పెంచడం మా ఉద్దేశం.",
    purpose: "ఇంటి దగ్గర ఉన్న స్థలంలో కూరగాయలు, పండ్లు, ఉపయోగపడే మొక్కలు పెంచుకునేలా కుటుంబాలను ప్రోత్సహిస్తున్నాము.",
    ask: "మొక్కల గురించి అడగండి",
    learningTitle: "చదువు, నైపుణ్యాలు",
    learning: "కళాశాలలో ఇంజినీరింగ్ యూజీ, పీజీ కోర్సులు ఉన్నాయి. తరగతులు, ప్రాయోగిక పనులు, ప్రాజెక్టులు, అధ్యాపకుల మార్గదర్శకత్వం ద్వారా విద్యార్థులు నేర్చుకుంటారు.",
    activitiesTitle: "విద్యార్థుల కార్యక్రమాలు",
    activities: ["సాంకేతిక కార్యక్రమాలు", "విద్యార్థుల ప్రాజెక్టులు", "సదస్సులు, శిక్షణ కార్యక్రమాలు", "కలిసి పనిచేయడం, పోటీలు"],
    facilitiesTitle: "సదుపాయాలు",
    facilities: ["సదస్సులు, సమావేశాలు, శిక్షణ కార్యక్రమాలకు వసతులు", "తరగతి సదస్సులు, చర్చలు, క్విజ్‌లు", "విభాగ సంఘాల కార్యక్రమాలు", "పరిశ్రమ అవసరాలకు అనుగుణంగా బోధన", "చదువుతో పాటు ఇతర కార్యక్రమాలు", "సాంకేతిక వేదికలు, అభిరుచి సంఘాలు", "వ్యక్తిగత, వృత్తిపరమైన ఎదుగుదలకు సలహాలు", "విద్యా పర్యటనలు, తరగతి కార్యక్రమాలు"],
    detailsTitle: "కళాశాల వివరాలు చూడండి",
    details: [
      ["కళాశాల పేరు", "Ramachandra College of Engineering (RCE)"],
      ["ప్రాంతం", "ఏలూరు, ఆంధ్రప్రదేశ్"],
      ["స్థాపకులు", "Narayana Educational Institutions"],
      ["నిర్వహణ", "Genie Driven Educational Society"],
      ["అనుబంధం", "JNTU Kakinada"],
      ["రకం", "ప్రైవేట్ ఇంజినీరింగ్ కళాశాల, స్వయంప్రతిపత్తి సంస్థ"],
      ["కోర్సులు", "యూజీ, పీజీ ఇంజినీరింగ్ కోర్సులు"],
      ["ప్రాంగణం", "పచ్చదనంతో కూడిన ప్రాంగణం"],
      ["సహకారాలు", "పరిశ్రమలతో అవగాహన ఒప్పందాలు"],
      ["వై-ఫై", "100 Mbps"],
    ],
  },
  English: {
    title: "Our college",
    name: "Ramachandra College of Engineering",
    location: "Eluru, Andhra Pradesh",
    intro: "The college supports students through education, practical experience and opportunities to develop new ideas.",
    imageAlt: "Ramachandra College of Engineering campus in Eluru",
    projectTitle: "Our community service project",
    project: "We developed HomeGrowAI as part of our Community Service Project. Our project promotes home gardening and environmental awareness in Suryaraopeta village.",
    purpose: "We encourage families to grow vegetables, fruits and useful plants in the space around their homes.",
    ask: "Ask about your plants",
    learningTitle: "Learning and skills",
    learning: "The college offers undergraduate and postgraduate engineering programs. Students learn through classes, practical activities, projects and faculty guidance.",
    activitiesTitle: "Student activities",
    activities: ["Technical activities", "Student projects", "Seminars and workshops", "Teamwork and competitions"],
    facilitiesTitle: "Facilities",
    facilities: ["Spaces for seminars, conferences and workshops", "Classroom seminars, group discussions and quizzes", "Department association activities", "Industry-oriented teaching and learning", "Learning and extracurricular activities", "Technology forums and hobby clubs", "Counselling for personal and professional development", "Educational tours and classroom activities"],
    detailsTitle: "View college details",
    details: [
      ["Institution", "Ramachandra College of Engineering (RCE)"],
      ["Location", "Eluru, Andhra Pradesh"],
      ["Founded by", "Narayana Educational Institutions"],
      ["Managed by", "Genie Driven Educational Society"],
      ["Affiliation", "JNTU Kakinada"],
      ["Type", "Private engineering college, autonomous institution"],
      ["Programs", "UG and PG engineering programs"],
      ["Campus", "Green campus"],
      ["Collaborations", "Industry memoranda of understanding"],
      ["Wi-Fi", "100 Mbps"],
    ],
  },
};

function College({ language = "Telugu", onAsk }) {
  const text = content[language] || content.Telugu;
  return (
    <main className="college-page" lang={language === "English" ? "en" : "te"}>
      <div className="college-heading">
        <span aria-hidden="true">🏫</span>
        <p className="college-eyebrow">{text.title}</p>
        <h1>{text.name}</h1>
        <p className="college-location"><span aria-hidden="true">📍 </span>{text.location}</p>
        <p>{text.intro}</p>
      </div>
      <section className="college-project" aria-labelledby="college-project-title">
        <h2 id="college-project-title"><span aria-hidden="true">🌱 </span>{text.projectTitle}</h2>
        <p>{text.project}</p><p>{text.purpose}</p>
        {onAsk && <button type="button" onClick={onAsk}><span aria-hidden="true">🎤 </span>{text.ask}</button>}
      </section>
      <img className="college-campus-photo" src="/college-campus.jpg" alt={text.imageAlt} loading="lazy" decoding="async" width="1080" height="540" />
      <div className="college-card-grid">
        <section className="college-card" aria-labelledby="college-learning-title"><h2 id="college-learning-title"><span aria-hidden="true">📚 </span>{text.learningTitle}</h2><p>{text.learning}</p></section>
        <section className="college-card" aria-labelledby="college-activities-title"><h2 id="college-activities-title"><span aria-hidden="true">🤝 </span>{text.activitiesTitle}</h2><ul>{text.activities.map((activity) => <li key={activity}>{activity}</li>)}</ul></section>
      </div>
      <section className="college-card" aria-labelledby="college-facilities-title"><h2 id="college-facilities-title">{text.facilitiesTitle}</h2><ul className="college-facilities">{text.facilities.map((facility) => <li key={facility}>{facility}</li>)}</ul></section>
      <details className="college-details"><summary>{text.detailsTitle}</summary><dl>{text.details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>
    </main>
  );
}

export default College;
