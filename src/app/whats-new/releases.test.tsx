import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon } from '../../shared/components/Icon';
import {
  compareVersions,
  RELEASE_ID_PATTERN,
  releases,
  SEMVER_PATTERN,
} from './releases';

const items = releases.flatMap((release) =>
  release.groups.flatMap((group) => group.items),
);

describe('catálogo de Novidades da versão', () => {
  it('tem identificadores únicos, no formato AAAA-MM-DD e em ordem crescente', () => {
    const ids = releases.map((release) => release.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(RELEASE_ID_PATTERN);
      expect(Number.isNaN(Date.parse(`${id}T00:00:00Z`))).toBe(false);
    }
    expect([...ids].sort()).toEqual(ids);
  });

  it('numera as publicações em SemVer, em ordem estritamente crescente', () => {
    const versions = releases.map((release) => release.version);
    for (const version of versions) expect(version).toMatch(SEMVER_PATTERN);
    for (let index = 1; index < versions.length; index++)
      expect(
        compareVersions(versions[index]!, versions[index - 1]!),
      ).toBeGreaterThan(0);
  });

  it('mantém a versão do package.json em SemVer, nunca atrás da última entrada', () => {
    // Publicações só técnicas (PATCH sem novidades) sobem a versão sem entrada.
    expect(__APP_VERSION__).toMatch(SEMVER_PATTERN);
    const latest = releases.at(-1);
    if (latest)
      expect(
        compareVersions(__APP_VERSION__, latest.version),
      ).toBeGreaterThanOrEqual(0);
  });

  it('compara versões numericamente, não como texto', () => {
    expect(compareVersions('1.10.0', '1.9.3')).toBeGreaterThan(0);
    expect(compareVersions('2.0.0', '10.0.0')).toBeLessThan(0);
    expect(compareVersions('1.2.1', '1.2.1')).toBe(0);
  });

  it('não repete novidades: ids e títulos únicos em todo o catálogo', () => {
    const ids = items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const titles = items.map((item) => item.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('tem grupos preenchidos e textos curtos, sem detalhes técnicos', () => {
    for (const release of releases) {
      expect(release.groups.length).toBeGreaterThan(0);
      for (const group of release.groups) {
        expect(group.title.trim()).not.toBe('');
        expect(group.items.length).toBeGreaterThan(0);
      }
    }
    for (const item of items) {
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(item.title.length).toBeLessThanOrEqual(32);
      expect(item.description.trim().length).toBeGreaterThan(20);
      expect(item.description.length).toBeLessThanOrEqual(140);
      // Texto para a professora: sem hashes, branches ou termos internos.
      expect(`${item.title} ${item.description}`).not.toMatch(
        /\b[0-9a-f]{7,40}\b|feat\/|fix\/|IndexedDB|commit|refactor|localStorage/i,
      );
      // Redação do projeto: sem travessão nem meia-risca.
      expect(`${item.title} ${item.description}`).not.toMatch(/[–—]/);
    }
  });

  it('usa somente ícones existentes', () => {
    for (const item of items) {
      const { container, unmount } = render(<Icon name={item.icon} />);
      expect(container.querySelector('path')?.getAttribute('d')).toBeTruthy();
      unmount();
    }
  });
});
