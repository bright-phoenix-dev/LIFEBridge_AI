import { describe, expect, it } from 'vitest';
import { RESOURCE_DIRECTORY } from '../../src/data/resources.js';
import { IncidentCategorySchema, ResourceTypeSchema } from '../../src/schemas/analysisResult.js';
import { buildMapSearchUrl, resolveResources } from '../../src/services/resourceMapper.js';

const ALLOWED_SEED_NUMBERS = new Set(['112', '100', '101', '102', '108', '1098', '1091']);

describe('RESOURCE_DIRECTORY integrity', () => {
  it('ensures every directory entry has a valid https sourceUrl and YYYY-MM-DD lastVerified date', () => {
    expect(RESOURCE_DIRECTORY.length).toBeGreaterThan(0);

    for (const entry of RESOURCE_DIRECTORY) {
      expect(entry.sourceUrl).toMatch(/^https:\/\/.+/);
      expect(entry.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.verified).toBe(false);
    }
  });

  it('contains ONLY the 7 permitted national numbers', () => {
    const phones = RESOURCE_DIRECTORY.flatMap((e) => (e.phone ? [e.phone] : []));
    expect(new Set(phones)).toEqual(ALLOWED_SEED_NUMBERS);
  });
});

describe('resourceMapper', () => {
  it('maps every IncidentCategory to at least one curated directory entry', () => {
    for (const category of IncidentCategorySchema.options) {
      const results = resolveResources(category, []);
      expect(results.length).toBeGreaterThan(0);
    }
  });

  it('maps every ResourceType to at least one curated directory entry', () => {
    for (const type of ResourceTypeSchema.options) {
      const results = resolveResources('other', [type]);
      expect(results.length).toBeGreaterThan(0);
    }
  });

  it('builds encoded map search URLs with optional place name', () => {
    const url = buildMapSearchUrl('nearest hospital', 'Vadodara, Gujarat');
    expect(url).toBe(
      'https://www.google.com/maps/search/?api=1&query=nearest%20hospital%20near%20Vadodara%2C%20Gujarat',
    );
  });
});
