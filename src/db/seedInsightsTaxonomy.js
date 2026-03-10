export const INSIGHTS_CATEGORY = {
  name: 'Insights',
  slug: 'insights',
  description: 'Publications and updates'
};

export const INSIGHTS_TAGS = [
  { name: 'Field Report', slug: 'field-report' },
  { name: 'Concept Note', slug: 'concept-note' },
  { name: 'Program Update', slug: 'program-update' },
  { name: 'Research Insight', slug: 'research-insight' }
];

export function seedInsightsTaxonomy(db) {
  const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO categories (name, slug, description)
    VALUES (@name, @slug, @description)
  `);

  const insertTag = db.prepare(`
    INSERT OR IGNORE INTO tags (name, slug)
    VALUES (@name, @slug)
  `);

  const tx = db.transaction(() => {
    insertCategory.run(INSIGHTS_CATEGORY);
    for (const tag of INSIGHTS_TAGS) {
      insertTag.run(tag);
    }
  });

  tx();
}
