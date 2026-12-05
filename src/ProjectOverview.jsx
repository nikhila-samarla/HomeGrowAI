import "./ProjectOverview.css";

const features = [
  {
    icon: "voice",
    title: "Ask in your own words",
    description: "Speak or type questions about watering, sunlight, soil, fertilizers, pests and common plant problems.",
  },
  {
    icon: "languages",
    title: "English & Telugu",
    description: "Choose your language, read explanations in both English and Telugu, and listen to the answers.",
  },
  {
    icon: "garden",
    title: "Keep track of your garden",
    description: "Add your plants, update their growth stages and record care activities. Your records stay in this browser on this device.",
  },
  {
    icon: "learn",
    title: "Learn a little every day",
    description: "Explore traditional and small-space gardening guides, then try simple games to build your plant knowledge.",
  },
];

const steps = [
  ["Choose a language", "Select English or Telugu when you enter the application."],
  ["Ask about your plant", "Speak or type a question. For voice questions, check and correct the recognized words before sending."],
  ["Learn and care", "Read or listen to the answer, explore gardening tips and keep your plant details in My Garden."],
];

function FeatureIcon({ type }) {
  const paths = {
    voice: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8" /></>,
    languages: <><path d="M3 4h12M9 2v2M5 4c0 6 5 10 9 11M13 4c0 6-5 10-10 12M14 22l4-11 4 11M15.5 18h5" /></>,
    garden: <><path d="M12 14V7M12 10C5 10 4 7 4 3c5 0 8 2 8 7ZM12 12c0-5 3-7 8-7 0 4-2 7-8 7ZM5 15h14l-2 7H7Z" /></>,
    learn: <><path d="M12 5v16M12 5C8 2 4 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-2-1-6-2-10 1Z" /><path d="M5 8c1.5-.3 3 0 4 1M15 9c1-.7 2.5-1.3 4-1M5 12c1.5-.3 3 0 4 1M15 13c1-.7 2.5-1.3 4-1" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

function ProjectOverview({ onStart, onBack }) {
  return (
    <main className="project-overview" lang="en" aria-labelledby="project-overview-title">
      <header className="project-overview-topbar">
        <div className="project-overview-brand"><span aria-hidden="true">🌱</span><strong>HomeGrowAI</strong><span className="project-overview-divider" aria-hidden="true" /><span className="project-overview-page-label">Project description</span></div>
        <button className="project-overview-back" type="button" onClick={onBack}><span aria-hidden="true">← </span>Back to welcome</button>
      </header>

      <div className="project-overview-content">
        <section className="project-overview-hero" aria-labelledby="project-overview-title">
          <div>
            <p className="project-overview-eyebrow">ABOUT THE PROJECT</p>
            <h1 id="project-overview-title">HomeGrowAI<br /><span>Project Description</span></h1>
            <p className="project-overview-introduction">HomeGrowAI is an AI-assisted home gardening project that helps people ask plant-care questions, learn practical gardening methods and keep a simple record of their plants.</p>
            <p className="project-overview-language-note"><span aria-hidden="true">🌿</span> Gardening help in English and Telugu.</p>
          </div>
          <figure className="project-overview-photo">
            <img src="/project-garden.jpg" width="1284" height="1016" alt="Tomatoes, chillies, leafy vegetables and flowers growing in green containers on a rooftop garden." decoding="async" />
            <figcaption>Growing a greener home, one plant at a time.</figcaption>
          </figure>
        </section>

        <aside className="project-overview-purpose" aria-labelledby="project-purpose-title">
            <span className="project-overview-purpose-symbol" aria-hidden="true">↗</span>
            <p className="project-overview-eyebrow">OUR PURPOSE</p>
            <h2 id="project-purpose-title">Make the next step easier.</h2>
            <p>When should I water? Does this plant need more sunlight? What should I check when leaves turn yellow?</p>
            <p>We bring simple guidance and gardening knowledge together to help families care for plants in the space they have.</p>
        </aside>

        <section className="project-overview-features" aria-labelledby="project-features-title">
          <div className="project-overview-section-heading"><p className="project-overview-eyebrow">WHAT YOU CAN DO</p><h2 id="project-features-title">A helping hand, from question to garden.</h2></div>
          <div className="project-overview-feature-grid">
            {features.map(({ icon, title, description }) => <article className="project-overview-feature" key={title}><div className="project-overview-feature-icon"><FeatureIcon type={icon} /></div><h3>{title}</h3><p>{description}</p></article>)}
          </div>
        </section>

        <section className="project-overview-how" aria-labelledby="project-how-title">
          <div className="project-overview-section-heading"><p className="project-overview-eyebrow">HOW IT WORKS</p><h2 id="project-how-title">Start with one question.</h2></div>
          <ol className="project-overview-steps">
            {steps.map(([title, description], index) => <li key={title}><span className="project-overview-step-number" aria-hidden="true">0{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}
          </ol>
        </section>

        <section className="project-overview-start" aria-labelledby="project-start-title">
          <div><h2 id="project-start-title">Ready to grow something?</h2><p>Enter the application and ask your first gardening question.</p></div>
          <button type="button" onClick={onStart}>Start Using HomeGrowAI <span aria-hidden="true">→</span></button>
        </section>
      </div>
      <footer className="project-overview-footer">HomeGrowAI <span aria-hidden="true">·</span> Grow Green, Live Green</footer>
    </main>
  );
}

export default ProjectOverview;
