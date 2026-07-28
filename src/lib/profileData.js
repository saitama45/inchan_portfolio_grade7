import { defaultProfile } from '../data/profile';

export const PROFILE_SHEET_NAME = 'Profile';
export const PROFILE_COLUMNS = ['key', 'value'];

export const PROFILE_TEXT_KEYS = [
  'name',
  'shortName',
  'grade',
  'tagline',
  'introduction',
  'mantra',
  // Drive id of the portrait photo, plus the id of the public permission granted to it.
  // Only photoFileId is exposed by the public feed.
  'photoFileId',
  'photoPermissionId',
];

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_ACCEPT = '.jpg,.jpeg,.png,.webp';
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PROFILE_LIST_KEYS = ['quickFacts', 'sections'];
export const PROFILE_KEYS = [...PROFILE_TEXT_KEYS, ...PROFILE_LIST_KEYS, 'updatedAt'];

/** Only icons that exist in components/Icon.jsx may be offered. */
export const SECTION_ICONS = [
  { value: 'spark', label: 'Sparkle' },
  { value: 'palette', label: 'Palette' },
  { value: 'rocket', label: 'Rocket' },
  { value: 'sun', label: 'Sun' },
  { value: 'mountain', label: 'Mountain' },
  { value: 'quote', label: 'Quote' },
  { value: 'book', label: 'Book' },
  { value: 'profile', label: 'Person' },
  { value: 'image', label: 'Picture' },
  { value: 'video', label: 'Video' },
  { value: 'check', label: 'Check' },
  { value: 'folder', label: 'Folder' },
];

/** Only colors that have a matching .profile-* rule in styles.css. */
export const SECTION_COLORS = [
  { value: 'yellow', label: 'Yellow' },
  { value: 'coral', label: 'Coral' },
  { value: 'blue', label: 'Blue' },
  { value: 'green', label: 'Green' },
  { value: 'purple', label: 'Purple' },
];

export const PROFILE_LIMITS = {
  name: 60,
  shortName: 24,
  grade: 40,
  tagline: 140,
  introduction: 420,
  mantra: 180,
  factLabel: 40,
  factValue: 70,
  sectionEyebrow: 60,
  sectionTitle: 40,
  sectionText: 650,
  photoFileId: 120,
  photoPermissionId: 120,
};

export const MAX_QUICK_FACTS = 6;
export const MAX_SECTIONS = 8;

const ICON_VALUES = SECTION_ICONS.map((icon) => icon.value);
const COLOR_VALUES = SECTION_COLORS.map((color) => color.value);

function clean(value, limit) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, limit);
}

function hasText(source, key) {
  return Object.prototype.hasOwnProperty.call(source, key) && typeof source[key] === 'string';
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '★';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Drive's thumbnail host serves hotlinkable images for files that carry an
 * "anyone with the link" permission, which is what the manager grants on upload.
 */
export function getProfilePhotoUrl(fileId, width = 1000) {
  return fileId
    ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`
    : '';
}

export function describePhotoProblem(file) {
  if (!file) return '';
  if (!PHOTO_TYPES.includes(file.type)) return 'Choose a JPG, PNG, or WebP image.';
  if (file.size > MAX_PHOTO_BYTES) return 'Choose a photo smaller than 5 MB.';
  return '';
}

export function createEmptyFact() {
  return { label: '', value: '' };
}

export function createEmptySection() {
  return { id: '', eyebrow: '', title: '', icon: 'spark', color: 'yellow', text: '' };
}

function normalizeFacts(list) {
  return (Array.isArray(list) ? list : [])
    .slice(0, MAX_QUICK_FACTS)
    .map((fact) => ({
      label: clean(fact?.label, PROFILE_LIMITS.factLabel),
      value: clean(fact?.value, PROFILE_LIMITS.factValue),
    }))
    .filter((fact) => fact.label || fact.value);
}

function normalizeSections(list) {
  const used = new Set();

  return (Array.isArray(list) ? list : [])
    .slice(0, MAX_SECTIONS)
    .map((section, index) => {
      const title = clean(section?.title, PROFILE_LIMITS.sectionTitle);
      const text = clean(section?.text, PROFILE_LIMITS.sectionText);
      const base = slugify(section?.id) || slugify(title) || `section-${index + 1}`;

      let id = base;
      let suffix = 2;
      while (used.has(id)) {
        id = `${base}-${suffix}`;
        suffix += 1;
      }
      used.add(id);

      return {
        id,
        eyebrow: clean(section?.eyebrow, PROFILE_LIMITS.sectionEyebrow),
        title,
        icon: ICON_VALUES.includes(section?.icon) ? section.icon : 'spark',
        color: COLOR_VALUES.includes(section?.color) ? section.color : 'yellow',
        text,
      };
    })
    .filter((section) => section.title || section.text);
}

/**
 * Turns anything the Sheet or public feed hands back into a renderable profile.
 * Missing keys fall back to the bundled defaults so the site never renders blank.
 */
export function normalizeProfile(input, fallback = defaultProfile) {
  const source = input && typeof input === 'object' ? input : {};
  const base = fallback && typeof fallback === 'object' ? fallback : defaultProfile;

  const pickText = (key) =>
    hasText(source, key)
      ? clean(source[key], PROFILE_LIMITS[key])
      : clean(base[key], PROFILE_LIMITS[key]);

  const name = pickText('name') || clean(defaultProfile.name, PROFILE_LIMITS.name);
  const shortName =
    pickText('shortName') || clean(name.split(' ')[0], PROFILE_LIMITS.shortName);

  return {
    name,
    shortName,
    grade: pickText('grade'),
    tagline: pickText('tagline'),
    introduction: pickText('introduction'),
    mantra: pickText('mantra'),
    photoFileId: pickText('photoFileId'),
    photoPermissionId: pickText('photoPermissionId'),
    quickFacts: normalizeFacts(
      Array.isArray(source.quickFacts) ? source.quickFacts : base.quickFacts,
    ),
    sections: normalizeSections(
      Array.isArray(source.sections) ? source.sections : base.sections,
    ),
    updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : '',
  };
}

export function profileToRows(profile) {
  return PROFILE_KEYS.map((key) => [
    key,
    PROFILE_LIST_KEYS.includes(key)
      ? JSON.stringify(profile[key] || [])
      : String(profile[key] ?? ''),
  ]);
}

export function rowsToProfile(rows = []) {
  const raw = {};

  rows.forEach((row) => {
    const key = String(row?.[0] || '').trim();
    if (!key || !PROFILE_KEYS.includes(key)) return;
    const value = row[1] == null ? '' : String(row[1]);

    if (PROFILE_LIST_KEYS.includes(key)) {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) raw[key] = parsed;
      } catch {
        // A hand-edited cell can be malformed. Leave the key unset so defaults apply.
      }
      return;
    }

    raw[key] = value;
  });

  return raw;
}
