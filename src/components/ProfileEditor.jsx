import { useEffect, useState } from 'react';
import Icon from './Icon';
import { defaultProfile } from '../data/profile';
import {
  createPublicPermission,
  readProfile,
  removePublicPermission,
  saveProfile,
  trashDriveFile,
  uploadFileToDrive,
} from '../lib/googleApi';
import {
  MAX_QUICK_FACTS,
  MAX_SECTIONS,
  PHOTO_ACCEPT,
  PROFILE_LIMITS,
  SECTION_COLORS,
  SECTION_ICONS,
  createEmptyFact,
  createEmptySection,
  describePhotoProblem,
  getProfilePhotoUrl,
  normalizeProfile,
} from '../lib/profileData';

export default function ProfileEditor({ token, onMessage }) {
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [dropPhoto, setDropPhoto] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    readProfile(token)
      .then((profile) => {
        if (!active) return;
        setDraft(profile);
        setSaved(profile);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        const fallback = normalizeProfile(defaultProfile);
        setDraft(fallback);
        setSaved(fallback);
        setLoading(false);
        onMessage('error', `Profile details could not be read: ${error.message}`);
      });

    return () => {
      active = false;
    };
    // onMessage is recreated on every parent render; the token identifies the session.
  }, [token]);

  const photoDirty = Boolean(photoFile) || dropPhoto;
  const dirty =
    photoDirty ||
    (Boolean(draft && saved) && JSON.stringify(draft) !== JSON.stringify(saved));

  const currentPhotoUrl =
    photoPreview ||
    (dropPhoto ? '' : getProfilePhotoUrl(draft?.photoFileId, 400));

  const choosePhoto = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = '';
    if (!file) return;

    const problem = describePhotoProblem(file);
    if (problem) {
      onMessage('error', problem);
      return;
    }

    setPhotoFile(file);
    setDropPhoto(false);
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setDropPhoto(Boolean(saved?.photoFileId));
  };

  const setField = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  const updateList = (key, index, patch) =>
    setDraft((current) => ({
      ...current,
      [key]: current[key].map((entry, position) =>
        position === index ? { ...entry, ...patch } : entry,
      ),
    }));

  const addToList = (key, entry, max) =>
    setDraft((current) =>
      current[key].length >= max ? current : { ...current, [key]: [...current[key], entry] },
    );

  const removeFromList = (key, index) =>
    setDraft((current) => ({
      ...current,
      [key]: current[key].filter((_, position) => position !== index),
    }));

  const moveSection = (index, delta) =>
    setDraft((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.sections.length) return current;
      const sections = [...current.sections];
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    });

  const restore = () => {
    setDraft(saved);
    setPhotoFile(null);
    setDropPhoto(false);
    onMessage('success', 'Unsaved profile changes were discarded.');
  };

  const submit = async (event) => {
    event.preventDefault();

    const cleaned = normalizeProfile(draft);
    if (!cleaned.name || !cleaned.shortName) {
      onMessage('error', 'Full name and short name are both required.');
      return;
    }

    setSaving(true);
    let uploaded = null;
    try {
      let { photoFileId, photoPermissionId } = cleaned;

      if (dropPhoto) {
        photoFileId = '';
        photoPermissionId = '';
      }

      if (photoFile) {
        uploaded = await uploadFileToDrive(token, photoFile, setProgress);
        const permission = await createPublicPermission(token, uploaded.id);
        photoFileId = uploaded.id;
        photoPermissionId = permission.id;
      }

      const record = {
        ...cleaned,
        photoFileId,
        photoPermissionId,
        updatedAt: new Date().toISOString(),
      };
      await saveProfile(token, record);

      // Only discard the old photo once the new row is safely written.
      const previousId = saved?.photoFileId;
      if (previousId && previousId !== photoFileId) {
        if (saved.photoPermissionId) {
          await removePublicPermission(token, previousId, saved.photoPermissionId).catch(() => {});
        }
        await trashDriveFile(token, previousId).catch(() => {});
      }

      setDraft(record);
      setSaved(record);
      setPhotoFile(null);
      setDropPhoto(false);
      onMessage('success', 'Profile details saved. Reload the public site to see them.');
    } catch (error) {
      if (uploaded?.id) {
        await trashDriveFile(token, uploaded.id).catch(() => {});
      }
      onMessage('error', error.message);
    } finally {
      setSaving(false);
      setProgress(0);
    }
  };

  if (loading || !draft) {
    return (
      <section className="draft-form-card">
        <div className="loading-state" role="status">
          <span className="loader" />
          Loading profile details…
        </div>
      </section>
    );
  }

  return (
    <form className="draft-form-card" onSubmit={submit}>
      <div className="manager-section-heading">
        <span>
          <Icon name="profile" size={22} />
        </span>
        <div>
          <p className="eyebrow">Shown on the public site</p>
          <h1>Profile details</h1>
        </div>
      </div>

      <p className="editor-hint">
        These details fill the site header, the home page introduction, and every card on the
        Profile page. Changes go live as soon as you save.
      </p>

      <fieldset className="editor-block">
        <legend>Who you are</legend>
        <div className="form-grid">
          <label>
            Full name
            <input
              maxLength={PROFILE_LIMITS.name}
              onChange={(event) => setField('name', event.target.value)}
              placeholder="e.g. Shaun Kester Magbanua"
              required
              value={draft.name}
            />
          </label>
          <label>
            Short name
            <input
              maxLength={PROFILE_LIMITS.shortName}
              onChange={(event) => setField('shortName', event.target.value)}
              placeholder="e.g. Shaun"
              required
              value={draft.shortName}
            />
          </label>
          <label>
            Grade level
            <input
              maxLength={PROFILE_LIMITS.grade}
              onChange={(event) => setField('grade', event.target.value)}
              placeholder="e.g. Grade 7"
              value={draft.grade}
            />
          </label>
          <label className="full-field">
            Tagline
            <input
              maxLength={PROFILE_LIMITS.tagline}
              onChange={(event) => setField('tagline', event.target.value)}
              placeholder="A short phrase shown on the home page journal cover"
              value={draft.tagline}
            />
          </label>
          <label className="full-field">
            Introduction
            <textarea
              maxLength={PROFILE_LIMITS.introduction}
              onChange={(event) => setField('introduction', event.target.value)}
              placeholder="Hi! I am … a Grade 7 learner who …"
              rows="4"
              value={draft.introduction}
            />
            <span className="field-counter">
              {draft.introduction.length}/{PROFILE_LIMITS.introduction}
            </span>
          </label>
          <label className="full-field">
            Life mantra
            <input
              maxLength={PROFILE_LIMITS.mantra}
              onChange={(event) => setField('mantra', event.target.value)}
              placeholder="The quote shown in the home page banner"
              value={draft.mantra}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="editor-block">
        <legend>Portrait photo</legend>
        <p className="editor-hint">
          Shown in the home page journal cover and beside your name on the Profile page. Leave it
          empty to keep the drawn illustration. JPG, PNG, or WebP up to 5 MB.
        </p>

        <div className="photo-field">
          <div className={currentPhotoUrl ? 'photo-preview' : 'photo-preview empty'}>
            {currentPhotoUrl ? (
              <img alt="Current portrait" referrerPolicy="no-referrer" src={currentPhotoUrl} />
            ) : (
              <Icon name="image" size={28} />
            )}
          </div>

          <div className="photo-actions">
            <label className="button button-paper">
              <input accept={PHOTO_ACCEPT} hidden onChange={choosePhoto} type="file" />
              {currentPhotoUrl ? 'Choose a different photo' : 'Choose a photo'}
            </label>
            {currentPhotoUrl && (
              <button className="quiet-action" onClick={clearPhoto} type="button">
                Remove photo
              </button>
            )}
            {photoFile && <small>{photoFile.name} — saves when you save the profile.</small>}
            {dropPhoto && <small>The photo will be removed when you save.</small>}
          </div>
        </div>

        {progress > 0 && (
          <div className="progress-wrap">
            <div className="progress-track">
              <span style={{ width: `${progress}%` }} />
            </div>
            <span>{progress}% uploaded</span>
          </div>
        )}
      </fieldset>

      <fieldset className="editor-block">
        <legend>Quick facts</legend>
        <p className="editor-hint">The small fact list beside your photo on the Profile page.</p>

        {draft.quickFacts.length === 0 && (
          <p className="editor-empty">No quick facts yet.</p>
        )}

        {draft.quickFacts.map((fact, index) => (
          <div className="editor-row" key={`fact-${index}`}>
            <label>
              Label
              <input
                maxLength={PROFILE_LIMITS.factLabel}
                onChange={(event) => updateList('quickFacts', index, { label: event.target.value })}
                placeholder="e.g. Favorite subject"
                value={fact.label}
              />
            </label>
            <label>
              Value
              <input
                maxLength={PROFILE_LIMITS.factValue}
                onChange={(event) => updateList('quickFacts', index, { value: event.target.value })}
                placeholder="e.g. Science"
                value={fact.value}
              />
            </label>
            <button
              aria-label={`Remove quick fact ${index + 1}`}
              className="quiet-action"
              onClick={() => removeFromList('quickFacts', index)}
              type="button"
            >
              Remove
            </button>
          </div>
        ))}

        <button
          className="button button-paper"
          disabled={draft.quickFacts.length >= MAX_QUICK_FACTS}
          onClick={() => addToList('quickFacts', createEmptyFact(), MAX_QUICK_FACTS)}
          type="button"
        >
          Add quick fact
        </button>
      </fieldset>

      <fieldset className="editor-block">
        <legend>Profile cards</legend>
        <p className="editor-hint">
          Each card becomes one numbered block on the Profile page, in this order.
        </p>

        {draft.sections.length === 0 && <p className="editor-empty">No profile cards yet.</p>}

        {draft.sections.map((section, index) => (
          <article className="editor-card" key={`section-${index}`}>
            <header>
              <span className={`editor-swatch swatch-${section.color}`}>
                <Icon name={section.icon} size={18} />
              </span>
              <strong>{section.title || `Card ${index + 1}`}</strong>
              <div className="editor-card-actions">
                <button
                  aria-label={`Move ${section.title || `card ${index + 1}`} up`}
                  className="quiet-action"
                  disabled={index === 0}
                  onClick={() => moveSection(index, -1)}
                  type="button"
                >
                  ↑
                </button>
                <button
                  aria-label={`Move ${section.title || `card ${index + 1}`} down`}
                  className="quiet-action"
                  disabled={index === draft.sections.length - 1}
                  onClick={() => moveSection(index, 1)}
                  type="button"
                >
                  ↓
                </button>
                <button
                  className="quiet-action"
                  onClick={() => removeFromList('sections', index)}
                  type="button"
                >
                  Remove
                </button>
              </div>
            </header>

            <div className="form-grid">
              <label>
                Card title
                <input
                  maxLength={PROFILE_LIMITS.sectionTitle}
                  onChange={(event) => updateList('sections', index, { title: event.target.value })}
                  placeholder="e.g. Hobbies"
                  value={section.title}
                />
              </label>
              <label>
                Icon
                <select
                  onChange={(event) => updateList('sections', index, { icon: event.target.value })}
                  value={section.icon}
                >
                  {SECTION_ICONS.map((icon) => (
                    <option key={icon.value} value={icon.value}>
                      {icon.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Color
                <select
                  onChange={(event) => updateList('sections', index, { color: event.target.value })}
                  value={section.color}
                >
                  {SECTION_COLORS.map((color) => (
                    <option key={color.value} value={color.value}>
                      {color.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full-field">
                Small heading above the title
                <input
                  maxLength={PROFILE_LIMITS.sectionEyebrow}
                  onChange={(event) =>
                    updateList('sections', index, { eyebrow: event.target.value })
                  }
                  placeholder="e.g. Things that bring me joy"
                  value={section.eyebrow}
                />
              </label>
              <label className="full-field">
                Card text
                <textarea
                  maxLength={PROFILE_LIMITS.sectionText}
                  onChange={(event) => updateList('sections', index, { text: event.target.value })}
                  rows="3"
                  value={section.text}
                />
                <span className="field-counter">
                  {section.text.length}/{PROFILE_LIMITS.sectionText}
                </span>
              </label>
            </div>
          </article>
        ))}

        <button
          className="button button-paper"
          disabled={draft.sections.length >= MAX_SECTIONS}
          onClick={() => addToList('sections', createEmptySection(), MAX_SECTIONS)}
          type="button"
        >
          Add profile card
        </button>
      </fieldset>

      <div className="form-actions">
        {dirty && (
          <button className="button button-paper" onClick={restore} type="button">
            Discard changes
          </button>
        )}
        <button
          className={`button button-primary${!saving && !dirty ? ' button-idle' : ''}`}
          disabled={saving || !dirty}
          type="submit"
        >
          {saving ? 'Saving…' : dirty ? 'Save profile details' : 'Saved'}
        </button>
      </div>
    </form>
  );
}
