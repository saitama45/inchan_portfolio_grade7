import { useMemo, useState } from 'react';
import ArtifactCard from '../components/ArtifactCard';
import Icon from '../components/Icon';
import PageIntro from '../components/PageIntro';
import PreviewModal from '../components/PreviewModal';
import { useArtifacts } from '../hooks/useArtifacts';
import { NavLink, usePathname } from '../router';

function categoryFromPath(pathname) {
  if (pathname.endsWith('/written-work')) return 'written-work';
  if (pathname.endsWith('/performance-tasks')) return 'performance-task';
  return 'all';
}

export default function OutputsPage() {
  const pathname = usePathname();
  const selectedCategory = categoryFromPath(pathname);
  const { items, loading, error, demo } = useArtifacts();
  const [preview, setPreview] = useState(null);

  const filteredItems = useMemo(
    () =>
      selectedCategory === 'all'
        ? items
        : items.filter((item) => item.category === selectedCategory),
    [items, selectedCategory],
  );

  return (
    <>
      <PageIntro
        description="A collection of written work and performance tasks that shows what I can do and how I continue to grow."
        eyebrow="Ideas turned into action"
        title="My learning outputs."
      >
        <div className="output-summary">
          <span>{items.length} portfolio entries</span>
          <span>Updated as learning happens</span>
        </div>
      </PageIntro>

      <section className="section outputs-section">
        <nav aria-label="Filter portfolio work" className="filter-tabs">
          <NavLink end to="/outputs">
            All work
          </NavLink>
          <NavLink to="/outputs/written-work">Written Work</NavLink>
          <NavLink to="/outputs/performance-tasks">Performance Tasks</NavLink>
        </nav>

        {demo && (
          <div className="notice notice-demo">
            <Icon name="spark" size={18} />
            <p>
              You are viewing fictional sample entries. Connect Google Drive and Sheets to show
              published student work.
            </p>
          </div>
        )}

        {loading && (
          <div className="loading-state" role="status">
            <span className="loader" />
            Loading published work…
          </div>
        )}

        {error && (
          <div className="notice notice-error" role="alert">
            <strong>We couldn&apos;t open the portfolio shelf.</strong>
            <span>{error} Please try again in a moment.</span>
          </div>
        )}

        {!loading && !error && filteredItems.length === 0 && (
          <div className="empty-card">
            <Icon name="folder" size={34} />
            <h2>No published work here yet.</h2>
            <p>Drafts will appear after the student reviews and publishes them.</p>
          </div>
        )}

        <div className="artifact-grid">
          {filteredItems.map((artifact) => (
            <ArtifactCard artifact={artifact} key={artifact.id} onPreview={setPreview} />
          ))}
        </div>
      </section>

      {preview && <PreviewModal artifact={preview} onClose={() => setPreview(null)} />}
    </>
  );
}
