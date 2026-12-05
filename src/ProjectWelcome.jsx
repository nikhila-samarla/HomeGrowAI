import "./ProjectWelcome.css";

export default function ProjectWelcome({ onEnter }) {
  return (
    <div className="project-welcome" lang="en">
      <header className="welcome-header">
        <div className="welcome-brand"><span aria-hidden="true">🌱</span>HomeGrowAI</div>
        <p>Grow Green, Live Green</p>
      </header>
      <main className="welcome-hero">
        <div className="welcome-leaf" aria-hidden="true">🌿</div>
        <p className="welcome-eyebrow">Welcome to our project</p>
        <h1>Grow Your Own<span>Green Paradise</span></h1>
        <p className="welcome-description">Discover the joy of home gardening with HomeGrowAI. Get helpful plant care guidance, explore gardening, and take your first step towards a greener home.</p>
        <button type="button" className="welcome-enter" onClick={onEnter}>Enter Project<span aria-hidden="true">→</span></button>
      </main>
      <footer className="welcome-footer">Smart Gardening <span aria-hidden="true">•</span> Healthy Living <span aria-hidden="true">•</span> Greener Future</footer>
    </div>
  );
}
