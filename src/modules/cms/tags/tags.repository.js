export function createTagsRepository(db) {
  const selectAllStmt = db.prepare(`
    SELECT id, name, slug, created_at
    FROM tags
    ORDER BY name ASC, created_at ASC
  `);

  const selectByIdStmt = db.prepare(`
    SELECT id, name, slug, created_at
    FROM tags
    WHERE id = ?
  `);

  const insertStmt = db.prepare(`
    INSERT INTO tags (name, slug)
    VALUES (@name, @slug)
  `);

  const updateStmt = db.prepare(`
    UPDATE tags
    SET name = @name,
        slug = @slug
    WHERE id = @id
  `);

  const deleteStmt = db.prepare(`
    DELETE FROM tags
    WHERE id = ?
  `);

  return {
    listTags() {
      return selectAllStmt.all();
    },
    createTag(input) {
      const result = insertStmt.run(input);
      return selectByIdStmt.get(result.lastInsertRowid);
    },
    updateTag(id, input) {
      const result = updateStmt.run({ id, ...input });
      if (result.changes === 0) {
        return null;
      }

      return selectByIdStmt.get(id);
    },
    deleteTag(id) {
      deleteStmt.run(id);
    }
  };
}
