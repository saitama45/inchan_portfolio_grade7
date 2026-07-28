import { useState } from 'react';
import Icon from '../components/Icon';
import ArtifactCard from '../components/ArtifactCard';
import PreviewModal from '../components/PreviewModal';
import { useProfile } from '../hooks/useProfile';
import { useArtifacts } from '../hooks/useArtifacts';
import { getProfilePhotoUrl } from '../lib/profileData';
import { Link } from '../router';

const values = [
  {
    icon: 'spark',
    title: 'Showcase',
    text: 'The work I am most proud to share right now.',
    color: 'yellow',
  },
  {
    icon: 'check',
    title: 'Assessment',
    text: 'Evidence of the skills and ideas I have learned.',
    color: 'blue',
  },
  {
    icon: 'rocket',
    title: 'Development',
    text: 'A record of how my confidence and abilities grow.',
    color: 'coral',
  },
];

export default function HomePage() {
  const { profile, ready } = useProfile();
  const { items } = useArtifacts();
  const featured = items.slice(0, 2);
  const [preview, setPreview] = useState(null);
  // Drive can take a while to generate a thumbnail for a freshly uploaded image.
  // Fall back to the drawn portrait rather than showing a broken image.
  const [photoFailed, setPhotoFailed] = useState(false);
  const photoUrl = photoFailed ? '' : getProfilePhotoUrl(profile.photoFileId);

  return (
    <>
      <section className="hero paper-grid">
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">
              {ready ? (
                `Hello, I'm ${profile.shortName} 👋`
              ) : (
                <span className="skeleton-text skeleton-name" />
              )}
            </p>
            <h1>
              Learning out loud,
              <span>one bright idea at a time.</span>
            </h1>
            {ready ? (
              <p>{profile.introduction}</p>
            ) : (
              <p aria-hidden="true">
                <span className="skeleton-text skeleton-line" />
                <span className="skeleton-text skeleton-line short" />
              </p>
            )}
            <div className="hero-actions">
              <Link className="button button-primary" to="/outputs">
                Explore my work
                <Icon name="arrow" size={18} />
              </Link>
              <Link className="button button-paper" to="/profile">
                Get to know me
              </Link>
            </div>
          </div>

          <div className="hero-portrait" aria-label="Illustrated student journal cover">
            <div className="portrait-card">
              <span className="portrait-tape" />
              <div className={photoUrl ? 'portrait-scene has-photo' : 'portrait-scene'}>
                {photoUrl ? (
                  <img
                    alt={profile.name}
                    className="portrait-photo"
                    onError={() => setPhotoFailed(true)}
                    referrerPolicy="no-referrer"
                    src={photoUrl}
                  />
                ) : (
                  <>
                    <span className="portrait-sun">✦</span>
                    <div className="portrait-avatar" aria-hidden="true">
                      <span className="avatar-hair" />
                      <span className="avatar-face">
                        <i />
                        <i />
                        <b />
                      </span>
                      <span className="avatar-body" />
                    </div>
                    <span className="portrait-doodle">idea!</span>
                  </>
                )}
              </div>
              {ready ? (
                <p>{profile.tagline}</p>
              ) : (
                <p aria-hidden="true">
                  <span className="skeleton-text skeleton-line" />
                </p>
              )}
            </div>
            <span className="scribble scribble-one">〰</span>
            <span className="scribble scribble-two">✧</span>
          </div>
        </div>
        <div className="hero-wave" />
      </section>

      <section className="section purpose-section">
        <div className="section-heading centered">
          <p className="eyebrow">What this portfolio means</p>
          <h2>A journal that grows with me</h2>
          <p>
            This is more than a folder of finished assignments. It is a living record of effort,
            reflection, discovery, and progress.
          </p>
        </div>
        <div className="value-grid">
          {values.map((value) => (
            <article className={`value-card value-${value.color}`} key={value.title}>
              <span>
                <Icon name={value.icon} size={25} />
              </span>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section featured-section">
        <div className="section-heading heading-row">
          <div>
            <p className="eyebrow">Fresh from my journal</p>
            <h2>Featured work</h2>
          </div>
          <Link className="arrow-link" to="/outputs">
            View all work <Icon name="arrow" size={17} />
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="artifact-grid two-column">
            {featured.map((artifact) => (
              <ArtifactCard artifact={artifact} key={artifact.id} onPreview={setPreview} />
            ))}
          </div>
        ) : (
          <div className="empty-card">
            <Icon name="folder" size={32} />
            <h3>The next great project is on its way.</h3>
            <p>Published work will appear here.</p>
          </div>
        )}
      </section>

      {profile.mantra && (
        <section className="quote-banner">
          <Icon name="quote" size={36} />
          <blockquote>{profile.mantra}</blockquote>
          <span>— My life mantra</span>
        </section>
      )}
      {preview && <PreviewModal artifact={preview} onClose={() => setPreview(null)} />}
    </>
  );
}
