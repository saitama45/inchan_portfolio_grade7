import Icon from '../components/Icon';
import PageIntro from '../components/PageIntro';
import { profile } from '../data/profile';

export default function ProfilePage() {
  return (
    <>
      <PageIntro
        description="The interests, memories, goals, and values that help make me who I am."
        eyebrow="Meet the learner behind the work"
        title="This is my story."
      />

      <section className="section profile-overview">
        <div className="profile-note">
          <span className="tape tape-center" />
          <div className="mini-avatar">
            <span>AR</span>
          </div>
          <div>
            <p className="eyebrow">{profile.grade}</p>
            <h2>{profile.name}</h2>
            <p>{profile.introduction}</p>
          </div>
        </div>
        <dl className="quick-facts">
          {profile.quickFacts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section profile-sections">
        <div className="profile-card-grid">
          {profile.sections.map((section, index) => (
            <article className={`profile-card profile-${section.color}`} id={section.id} key={section.id}>
              <span className="profile-number">0{index + 1}</span>
              <span className="profile-icon">
                <Icon name={section.icon} size={25} />
              </span>
              <p className="eyebrow">{section.eyebrow}</p>
              <h2>{section.title}</h2>
              <p>{section.text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
