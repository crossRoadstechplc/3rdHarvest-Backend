import { describe, expect, it } from 'vitest';
import { createTestDb } from '../../tests/helpers/testDb.js';
import {
  seedInsightsTaxonomy,
  INSIGHTS_CATEGORY,
  INSIGHTS_TAGS
} from './seedInsightsTaxonomy.js';

describe('insights taxonomy seed', () => {
  it('seeded taxonomy can be inserted without duplication', () => {
    const db = createTestDb();

    seedInsightsTaxonomy(db);
    seedInsightsTaxonomy(db);

    const categoryCount = db
      .prepare('SELECT COUNT(*) AS total FROM categories WHERE slug = ?')
      .get(INSIGHTS_CATEGORY.slug).total;

    const tagCount = db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM tags
        WHERE slug IN (${INSIGHTS_TAGS.map(() => '?').join(', ')})
      `)
      .get(...INSIGHTS_TAGS.map((t) => t.slug)).total;

    expect(categoryCount).toBe(1);
    expect(tagCount).toBe(INSIGHTS_TAGS.length);

    db.close();
  });
});
