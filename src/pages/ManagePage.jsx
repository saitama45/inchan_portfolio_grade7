import { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon';
import ProfileEditor from '../components/ProfileEditor';
import { isGoogleConfigured } from '../config';
import {
  ACCEPT_ATTRIBUTE,
  categoryLabel,
  formatArtifactDate,
  isAcceptedFile,
} from '../lib/artifacts';
import {
  appendArtifact,
  copyDriveFile,
  createPublicPermission,
  ensureWorkbook,
  getGoogleUser,
  listManagedArtifacts,
  removePublicPermission,
  requestGoogleAccess,
  revokeGoogleAccess,
  trashDriveFile,
  updateArtifact,
  uploadFileToDrive,
} from '../lib/googleApi';
import { Link } from '../router';

const emptyForm = {
  title: '',
  category: 'written-work',
  date: new Date().toISOString().slice(0, 10),
  description: '',
  driveLink: '',
  file: null,
};

function isInIframe() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function statusLabel(status) {
  if (status === 'published') return 'Published';
  if (status === 'archived') return 'Archived';
  return 'Draft';
}

export default function ManagePage() {
  const [framed] = useState(isInIframe);
  const [token, setToken] = useState('');
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [statusFilter, setStatusFilter] = useState('active');
  const [tab, setTab] = useState('portfolio');
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState(null);

  const visibleItems = useMemo(
    () =>
      items
        .filter((item) =>
          statusFilter === 'active' ? item.status !== 'archived' : item.status === statusFilter,
        )
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')),
    [items, statusFilter],
  );

  const showMessage = (type, text) => setMessage({ type, text });

  const refreshItems = async (accessToken = token) => {
    const nextItems = await listManagedArtifacts(accessToken);
    setItems(nextItems);
  };

  const signIn = async () => {
    setBusy('signin');
    setMessage(null);
    try {
      const accessToken = await requestGoogleAccess();
      await ensureWorkbook(accessToken);
      const [profile, artifacts] = await Promise.all([
        getGoogleUser(accessToken),
        listManagedArtifacts(accessToken),
      ]);
      setToken(accessToken);
      setUser(profile);
      setItems(artifacts);
    } catch (error) {
      showMessage('error', error.message);
    } finally {
      setBusy('');
    }
  };

  const signOut = () => {
    revokeGoogleAccess(token);
    setToken('');
    setUser(null);
    setItems([]);
    setMessage(null);
    setTab('portfolio');
  };

  const openTab = (next) => {
    setTab(next);
    setMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setForm({ ...emptyForm, date: new Date().toISOString().slice(0, 10) });
    setEditing(null);
    setProgress(0);
  };

  const onFormChange = (event) => {
    const { name, value, files } = event.target;
    setForm((current) => ({
      ...current,
      [name]: files ? files[0] || null : value,
      ...(name === 'file' && files?.[0] ? { driveLink: '' } : {}),
      ...(name === 'driveLink' && value ? { file: null } : {}),
    }));
  };

  const saveDraft = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (!form.title.trim() || !form.description.trim() || !form.date) {
      showMessage('error', 'Complete the title, date, and description.');
      return;
    }

    if (!editing && !form.file && !form.driveLink.trim()) {
      showMessage('error', 'Choose a file or attach a Google Drive link.');
      return;
    }
    if (form.file && !isAcceptedFile(form.file)) {
      showMessage('error', 'That file type is not supported.');
      return;
    }

    setBusy('save');
    let createdFile = null;
    try {
      if (editing) {
        const updated = {
          ...editing,
          title: form.title.trim(),
          category: form.category,
          date: form.date,
          description: form.description.trim(),
          updatedAt: new Date().toISOString(),
        };
        await updateArtifact(token, updated);
        showMessage('success', 'Draft details updated.');
      } else {
        createdFile = form.file
          ? await uploadFileToDrive(token, form.file, setProgress)
          : await copyDriveFile(token, form.driveLink);

        const now = new Date().toISOString();
        const artifact = {
          id: crypto.randomUUID(),
          category: form.category,
          title: form.title.trim(),
          date: form.date,
          description: form.description.trim(),
          driveFileId: createdFile.id,
          fileName: createdFile.name,
          mimeType: createdFile.mimeType,
          status: 'draft',
          publicPermissionId: '',
          createdAt: now,
          updatedAt: now,
          publishedAt: '',
        };
        await appendArtifact(token, artifact);
        showMessage('success', 'Saved as a private draft.');
      }
      resetForm();
      await refreshItems();
    } catch (error) {
      if (createdFile?.id) {
        await trashDriveFile(token, createdFile.id).catch(() => {});
      }
      showMessage('error', error.message);
    } finally {
      setBusy('');
      setProgress(0);
    }
  };

  const beginEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title,
      category: item.category,
      date: item.date,
      description: item.description,
      driveLink: '',
      file: null,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const publishItem = async (item) => {
    setBusy(item.id);
    setMessage(null);
    let permission;
    try {
      permission = await createPublicPermission(token, item.driveFileId);
      const now = new Date().toISOString();
      await updateArtifact(token, {
        ...item,
        status: 'published',
        publicPermissionId: permission.id,
        publishedAt: now,
        updatedAt: now,
      });
      await refreshItems();
      showMessage('success', `“${item.title}” is now public.`);
    } catch (error) {
      if (permission?.id) {
        await removePublicPermission(token, item.driveFileId, permission.id).catch(() => {});
      }
      showMessage('error', error.message);
    } finally {
      setBusy('');
    }
  };

  const unpublishItem = async (item) => {
    setBusy(item.id);
    setMessage(null);
    try {
      await removePublicPermission(token, item.driveFileId, item.publicPermissionId);
      const now = new Date().toISOString();
      try {
        await updateArtifact(token, {
          ...item,
          status: 'draft',
          publicPermissionId: '',
          publishedAt: '',
          updatedAt: now,
        });
      } catch (sheetError) {
        const replacement = await createPublicPermission(token, item.driveFileId).catch(() => null);
        if (replacement?.id) {
          await updateArtifact(token, {
            ...item,
            publicPermissionId: replacement.id,
            updatedAt: now,
          }).catch(() => {});
        }
        throw sheetError;
      }
      await refreshItems();
      showMessage('success', `“${item.title}” is private again.`);
    } catch (error) {
      showMessage('error', error.message);
    } finally {
      setBusy('');
    }
  };

  const archiveItem = async (item) => {
    setBusy(item.id);
    setMessage(null);
    let permissionRemoved = false;
    try {
      if (item.status === 'published' && item.publicPermissionId) {
        await removePublicPermission(token, item.driveFileId, item.publicPermissionId);
        permissionRemoved = true;
      }
      await updateArtifact(token, {
        ...item,
        status: 'archived',
        publicPermissionId: '',
        publishedAt: '',
        updatedAt: new Date().toISOString(),
      });
      await refreshItems();
      showMessage('success', `“${item.title}” was archived. Its Drive file was kept.`);
    } catch (error) {
      if (permissionRemoved) {
        const replacement = await createPublicPermission(token, item.driveFileId).catch(() => null);
        if (replacement?.id) {
          await updateArtifact(token, {
            ...item,
            publicPermissionId: replacement.id,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
        }
      }
      showMessage('error', error.message);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (message) {
      const timer = window.setTimeout(() => setMessage(null), 7000);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [message]);

  if (framed) {
    return (
      <main className="manager-gate paper-grid">
        <div className="manager-gate-card">
          <Icon name="external" size={32} />
          <h1>Open the manager in a new tab</h1>
          <p>Google sign-in and uploads work best outside the Google Sites preview frame.</p>
          <a className="button button-primary" href={window.location.href} rel="noreferrer" target="_blank">
            Open portfolio manager
          </a>
        </div>
      </main>
    );
  }

  if (!isGoogleConfigured) {
    return (
      <main className="manager-gate paper-grid">
        <div className="manager-gate-card">
          <Icon name="lock" size={32} />
          <p className="eyebrow">Setup needed</p>
          <h1>Connect your Google workspace</h1>
          <p>
            Add the four values from <code>.env.example</code> to your local environment or Render
            dashboard. The exact setup steps are in <code>SETUP.md</code>.
          </p>
          <Link className="button button-paper" to="/">
            Back to portfolio
          </Link>
        </div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="manager-gate paper-grid">
        <div className="manager-gate-card">
          <span className="manager-logo">
            <Icon name="book" size={28} />
          </span>
          <p className="eyebrow">Private student area</p>
          <h1>Manage the learning journal</h1>
          <p>
            Sign in with the Google account that owns the configured Drive folder and metadata
            Sheet. Visitors cannot publish work.
          </p>
          {message && <div className={`manager-message ${message.type}`}>{message.text}</div>}
          <button
            className="button button-primary"
            disabled={busy === 'signin'}
            onClick={signIn}
            type="button"
          >
            {busy === 'signin' ? 'Connecting…' : 'Continue with Google'}
          </button>
          <Link className="quiet-link" to="/">
            Return to public portfolio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="manager-page">
      <header className="manager-header">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <Icon name="book" size={22} />
          </span>
          <span>
            <strong>Portfolio manager</strong>
            <small>private workspace</small>
          </span>
        </Link>
        <div className="manager-user">
          {user?.picture && <img alt="" referrerPolicy="no-referrer" src={user.picture} />}
          <span>
            <strong>{user?.name}</strong>
            <small>{user?.email}</small>
          </span>
          <button className="text-button" onClick={signOut} type="button">
            Sign out
          </button>
        </div>
      </header>

      <div className="manager-content">
        {message && (
          <div className={`manager-message ${message.type}`} role="status">
            <Icon name={message.type === 'success' ? 'check' : 'close'} size={18} />
            {message.text}
          </div>
        )}

        <nav aria-label="Manager sections" className="manager-tabs">
          <button
            aria-current={tab === 'portfolio'}
            className={tab === 'portfolio' ? 'active' : ''}
            onClick={() => openTab('portfolio')}
            type="button"
          >
            <Icon name="folder" size={17} />
            Portfolio work
          </button>
          <button
            aria-current={tab === 'profile'}
            className={tab === 'profile' ? 'active' : ''}
            onClick={() => openTab('profile')}
            type="button"
          >
            <Icon name="profile" size={17} />
            Profile details
          </button>
        </nav>

        {tab === 'profile' && <ProfileEditor onMessage={showMessage} token={token} />}

        {tab === 'portfolio' && (
          <>
            <section className="draft-form-card">
              <div className="manager-section-heading">
                <span>
                  <Icon name={editing ? 'file' : 'upload'} size={22} />
                </span>
                <div>
                  <p className="eyebrow">{editing ? 'Update your reflection' : 'Add to your collection'}</p>
                  <h1>{editing ? 'Edit draft details' : 'Create a private draft'}</h1>
                </div>
              </div>

              <form onSubmit={saveDraft}>
                <div className="form-grid">
                  <label>
                    Title
                    <input
                      maxLength="100"
                      name="title"
                      onChange={onFormChange}
                      placeholder="e.g. My Ecosystem Report"
                      required
                      value={form.title}
                    />
                  </label>
                  <label>
                    Type of work
                    <select name="category" onChange={onFormChange} value={form.category}>
                      <option value="written-work">Written Work</option>
                      <option value="performance-task">Performance Task</option>
                    </select>
                  </label>
                  <label>
                    Date completed
                    <input name="date" onChange={onFormChange} required type="date" value={form.date} />
                  </label>
                  <label className="full-field">
                    Short description
                    <textarea
                      maxLength="350"
                      name="description"
                      onChange={onFormChange}
                      placeholder="What did you make or learn?"
                      required
                      rows="4"
                      value={form.description}
                    />
                    <span className="field-counter">{form.description.length}/350</span>
                  </label>
                </div>

                {!editing && (
                  <div className="file-choice">
                    <label className={form.file ? 'upload-box selected' : 'upload-box'}>
                      <input accept={ACCEPT_ATTRIBUTE} name="file" onChange={onFormChange} type="file" />
                      <Icon name="upload" size={24} />
                      <span>
                        <strong>{form.file ? form.file.name : 'Choose a file'}</strong>
                        <small>JPG, PNG, PDF, Word, PowerPoint, or video</small>
                      </span>
                    </label>
                    <span className="choice-or">or</span>
                    <label className="drive-link-field">
                      Attach an existing Drive file
                      <input
                        name="driveLink"
                        onChange={onFormChange}
                        placeholder="Paste a Google Drive link"
                        value={form.driveLink}
                      />
                      <small>A private copy will be added to the portfolio folder.</small>
                    </label>
                  </div>
                )}

                {progress > 0 && (
                  <div className="progress-wrap">
                    <div className="progress-track">
                      <span style={{ width: `${progress}%` }} />
                    </div>
                    <span>{progress}% uploaded</span>
                  </div>
                )}

                <div className="form-actions">
                  {editing && (
                    <button className="button button-paper" onClick={resetForm} type="button">
                      Cancel
                    </button>
                  )}
                  <button className="button button-primary" disabled={busy === 'save'} type="submit">
                    {busy === 'save' ? 'Saving…' : editing ? 'Save changes' : 'Save private draft'}
                  </button>
                </div>
              </form>
            </section>

            <section className="manager-library">
              <div className="library-heading">
                <div>
                  <p className="eyebrow">Your collection</p>
                  <h2>Drafts and published work</h2>
                </div>
                <select
                  aria-label="Filter manager entries"
                  onChange={(event) => setStatusFilter(event.target.value)}
                  value={statusFilter}
                >
                  <option value="active">Active work</option>
                  <option value="draft">Drafts only</option>
                  <option value="published">Published only</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              {visibleItems.length === 0 ? (
                <div className="empty-card compact">
                  <Icon name="folder" size={30} />
                  <h3>No entries in this view.</h3>
                </div>
              ) : (
                <div className="manager-list">
                  {visibleItems.map((item) => (
                    <article className="manager-item" key={item.id}>
                      <span className={`status-pill status-${item.status}`}>{statusLabel(item.status)}</span>
                      <div className="manager-item-main">
                        <span className="manager-file-icon">
                          <Icon name="file" size={22} />
                        </span>
                        <div>
                          <span>
                            {categoryLabel(item.category)} · {formatArtifactDate(item.date)}
                          </span>
                          <h3>{item.title}</h3>
                          <p>{item.description}</p>
                          <small>{item.fileName}</small>
                        </div>
                      </div>
                      <div className="manager-item-actions">
                        {item.status === 'draft' && (
                          <>
                            <button className="button button-paper" onClick={() => beginEdit(item)} type="button">
                              Edit
                            </button>
                            <button
                              className="button button-primary"
                              disabled={busy === item.id}
                              onClick={() => publishItem(item)}
                              type="button"
                            >
                              {busy === item.id ? 'Working…' : 'Publish'}
                            </button>
                          </>
                        )}
                        {item.status === 'published' && (
                          <button
                            className="button button-paper"
                            disabled={busy === item.id}
                            onClick={() => unpublishItem(item)}
                            type="button"
                          >
                            {busy === item.id ? 'Working…' : 'Unpublish'}
                          </button>
                        )}
                        {item.status !== 'archived' && (
                          <button
                            className="quiet-action"
                            disabled={busy === item.id}
                            onClick={() => archiveItem(item)}
                            type="button"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
