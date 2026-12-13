import { RESOURCE_DIRECTORY, type ResourceEntry } from '../data/resources.js';
import type { IncidentCategory, ResourceType } from '../schemas/analysisResult.js';

/** Maps every incident category to curated resource types. */
export const CATEGORY_TO_RESOURCE_TYPES: Record<IncidentCategory, readonly ResourceType[]> = {
  flood: ['emergency_112', 'disaster_management', 'ambulance'],
  accident: ['emergency_112', 'ambulance', 'police'],
  medical: ['emergency_112', 'ambulance'],
  missing_person: ['emergency_112', 'police', 'child_helpline'],
  fire: ['emergency_112', 'fire_service', 'ambulance'],
  food_shortage: ['disaster_management', 'emergency_112'],
  public_safety: ['emergency_112', 'police', 'women_helpline'],
  other: ['emergency_112', 'disaster_management'],
  non_emergency: ['disaster_management'],
};

/**
 * Maps every AI `ResourceType` enum to curated directory entry IDs.
 * Resource types without a seeded national number map safely to 112/local actions.
 */
const RESOURCE_TYPE_TO_IDS: Record<ResourceType, readonly string[]> = {
  emergency_112: ['erss-112'],
  police: ['police-100', 'map-nearest-police'],
  fire_service: ['fire-101'],
  ambulance: ['ambulance-108', 'ambulance-102', 'map-nearest-hospital'],
  child_helpline: ['child-1098'],
  women_helpline: ['women-1091'],
  disaster_management: ['state-sdma-action', 'map-nearest-shelter'],
  mental_health: ['erss-112', 'map-nearest-hospital'],
  cyber_crime: ['police-100', 'erss-112'],
  road_accident: ['erss-112', 'ambulance-108', 'police-100', 'map-nearest-hospital'],
};

/** Builds a safe map search URL for nearby hospitals, police stations, or shelters. */
export function buildMapSearchUrl(baseQuery: string, placeName?: string): string {
  const fullQuery = placeName?.trim() ? `${baseQuery} near ${placeName.trim()}` : baseQuery;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullQuery)}`;
}

/**
 * Resolves a deduplicated list of directory entries from a category and
 * optional AI-recommended resource types. Never accepts raw phone strings.
 */
export function resolveResources(
  category: IncidentCategory,
  recommendedTypes: readonly ResourceType[] = [],
  directory: readonly ResourceEntry[] = RESOURCE_DIRECTORY,
): ResourceEntry[] {
  const byId = new Map(directory.map((entry) => [entry.id, entry]));
  const combinedTypes = new Set<ResourceType>([
    ...CATEGORY_TO_RESOURCE_TYPES[category],
    ...recommendedTypes,
  ]);

  const seenIds = new Set<string>();
  const resolved: ResourceEntry[] = [];

  for (const type of combinedTypes) {
    const ids = RESOURCE_TYPE_TO_IDS[type] ?? [];
    for (const id of ids) {
      if (seenIds.has(id)) continue;
      const entry = byId.get(id);
      if (entry) {
        seenIds.add(id);
        resolved.push(entry);
      }
    }
  }

  return resolved.sort((a, b) => {
    if (a.id === 'erss-112') return -1;
    if (b.id === 'erss-112') return 1;
    return 0;
  });
}
