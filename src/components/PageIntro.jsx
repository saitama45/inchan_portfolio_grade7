export default function PageIntro({ eyebrow, title, description, children }) {
  return (
    <section className="page-intro paper-grid">
      <div className="decorative-star star-one">✦</div>
      <div className="decorative-star star-two">✧</div>
      <div className="page-intro-inner">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-lead">{description}</p>
        {children}
      </div>
    </section>
  );
}
