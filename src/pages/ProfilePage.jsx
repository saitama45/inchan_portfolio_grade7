import { useState } from 'react';
import Icon from '../components/Icon';
import PageIntro from '../components/PageIntro';
import { useProfile } from '../hooks/useProfile';
import { getInitials, getProfilePhotoUrl } from '../lib/profileData';

export default function ProfilePage() {
  const { profile, ready } = useProfile();
  const [photoFailed, setPhotoFailed] = useState(false);
  const photoUrl = photoFailed ? '' : getProfilePhotoUrl(profile.photoFileId, 400);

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
          <div className={photoUrl ? 'mini-avatar has-photo' : 'mini-avatar'}>
            {photoUrl ? (
              <img
                alt={profile.name}
                onError={() => setPhotoFailed(true)}
                referrerPolicy="no-referrer"
                src={photoUrl}
              />
            ) : (
              <span>{getInitials(profile.name)}</span>
            )}
          </div>
          <div>
            {ready ? (
              <>
                <p className="eyebrow">{profile.grade}</p>
                <h2>{profile.name}</h2>
                <p>{profile.introduction}</p>
              </>
            ) : (
              <div aria-hidden="true">
                <span className="skeleton-text skeleton-name" />
                <span className="skeleton-text skeleton-line" />
                <span className="skeleton-text skeleton-line short" />
              </div>
            )}
          </div>
        </div>
        {profile.quickFacts.length > 0 && (
          <dl className="quick-facts">
            {profile.quickFacts.map((fact, index) => (
              <div key={`${fact.label}-${index}`}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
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
