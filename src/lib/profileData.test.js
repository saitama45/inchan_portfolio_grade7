import { describe, expect, it } from 'vitest';
import { defaultProfile } from '../data/profile';
import {
  getInitials,
  normalizeProfile,
  profileToRows,
  rowsToProfile,
} from './profileData';

describe('normalizeProfile', () => {
  it('falls back to the bundled defaults when given nothing', () => {
    const profile = normalizeProfile(null);
    expect(profile.name).toBe(defaultProfile.name);
    expect(profile.sections).toHaveLength(defaultProfile.sections.length);
  });

  it('keeps a supplied name and derives a missing short name from it', () => {
    const profile = normalizeProfile({ name: 'Shaun Kester Magbanua', shortName: '' });
    expect(profile.name).toBe('Shaun Kester Magbanua');
    expect(profile.shortName).toBe('Shaun');
  });

  it('replaces unknown icons and colors with safe values', () => {
    const profile = normalizeProfile({
      sections: [{ title: 'Hobbies', text: 'Drawing', icon: 'skull', color: 'neon' }],
    });
    expect(profile.sections[0].icon).toBe('spark');
    expect(profile.sections[0].color).toBe('yellow');
  });

  it('gives every section a unique id even when titles repeat', () => {
    const profile = normalizeProfile({
      sections: [
        { title: 'My Best Day', text: 'One' },
        { title: 'My Best Day', text: 'Two' },
      ],
    });
    expect(profile.sections.map((section) => section.id)).toEqual([
      'my-best-day',
      'my-best-day-2',
    ]);
  });

  it('honours an explicitly emptied list instead of restoring defaults', () => {
    const profile = normalizeProfile({ quickFacts: [] });
    expect(profile.quickFacts).toEqual([]);
  });

  it('drops blank entries', () => {
    const profile = normalizeProfile({
      quickFacts: [{ label: '', value: '' }, { label: 'Sport', value: 'Badminton' }],
    });
    expect(profile.quickFacts).toEqual([{ label: 'Sport', value: 'Badminton' }]);
  });
});

describe('sheet round trip', () => {
  it('restores a profile from the rows it wrote', () => {
    const original = normalizeProfile({
      name: 'Shaun Kester Magbanua',
      shortName: 'Shaun',
      grade: 'Grade 7',
      quickFacts: [{ label: 'Favorite subject', value: 'Science' }],
      sections: [{ title: 'Hobbies', text: 'Sketching', icon: 'palette', color: 'coral' }],
    });

    expect(normalizeProfile(rowsToProfile(profileToRows(original)))).toEqual(original);
  });

  it('ignores a malformed JSON cell rather than throwing', () => {
    const raw = rowsToProfile([
      ['name', 'Shaun'],
      ['sections', '{not json'],
    ]);
    expect(raw.name).toBe('Shaun');
    expect(raw.sections).toBeUndefined();
    expect(normalizeProfile(raw).sections).toHaveLength(defaultProfile.sections.length);
  });
});

describe('getInitials', () => {
  it('uses the first and last name', () => {
    expect(getInitials('Shaun Kester Magbanua')).toBe('SM');
  });

  it('handles a single name', () => {
    expect(getInitials('Shaun')).toBe('SH');
  });

  it('never renders empty', () => {
    expect(getInitials('')).toBe('★');
  });
});
