import assert from 'node:assert/strict';
import test from 'node:test';
import {
  areAllHomeSectionsExpanded,
  DEFAULT_HOME_ORGANIZER_STATE,
  isHomeSectionExpanded,
  isHomeSectionVisibleForTab,
  normalizeHomeOrganizerState,
  setAllHomeSections,
  toggleHomeSection,
} from './homeSectionOrganizer';

test('normalizeHomeOrganizerState falls back safely on invalid input', () => {
  const empty = normalizeHomeOrganizerState(null);
  assert.deepEqual(empty, DEFAULT_HOME_ORGANIZER_STATE);

  const partial = normalizeHomeOrganizerState({
    activeTab: 'invalid-tab',
    openSections: {
      materials: true,
      guide: 'yes',
    },
  });
  assert.equal(partial.activeTab, 'all');
  assert.equal(partial.openSections.materials, true);
  assert.equal(partial.openSections.projects, true);
  assert.equal(partial.openSections.guide, false);
});

test('toggleHomeSection and setAllHomeSections update section expansion cleanly', () => {
  const base = normalizeHomeOrganizerState(null);
  assert.equal(base.openSections.remote, false);

  const toggled = toggleHomeSection(base, 'remote');
  assert.equal(toggled.openSections.remote, true);
  assert.equal(toggled.openSections.projects, true);

  const allOpen = setAllHomeSections(base, true);
  assert.equal(areAllHomeSectionsExpanded(allOpen.openSections), true);

  const allClosed = setAllHomeSections(allOpen, false);
  assert.equal(areAllHomeSectionsExpanded(allClosed.openSections), false);
  assert.equal(allClosed.openSections.projects, false);
});

test('tab visibility and expansion keep focused tabs open without extra scrolling', () => {
  const base = normalizeHomeOrganizerState({ activeTab: 'materials', openSections: { materials: false } });
  assert.equal(isHomeSectionVisibleForTab('materials', 'materials'), true);
  assert.equal(isHomeSectionVisibleForTab('materials', 'guide'), false);
  assert.equal(isHomeSectionExpanded(base, 'materials'), true);
  assert.equal(isHomeSectionExpanded(base, 'guide'), false);

  assert.equal(isHomeSectionVisibleForTab('projects', 'presets'), true);
  assert.equal(isHomeSectionVisibleForTab('projects', 'projects'), true);
  assert.equal(isHomeSectionVisibleForTab('projects', 'remote'), false);
});
