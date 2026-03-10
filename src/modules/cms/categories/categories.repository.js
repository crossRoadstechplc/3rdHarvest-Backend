export function createCategoriesRepository(db) {
  const selectAllStmt = db.prepare(`
    SELECT id, name, slug, description, created_at
    FROM categories
    ORDER BY name ASC, created_at ASC
  `);

  const selectByIdStmt = db.prepare(`
    SELECT id, name, slug, description, created_at
    FROM categories
    WHERE id = ?
  `);

  const insertStmt = db.prepare(`
    INSERT INTO categories (name, slug, description)
    VALUES (@name, @slug, @description)
  `);

  const updateStmt = db.prepare(`
    UPDATE categories
    SET name = @name,
        slug = @slug,
        description = @description
    WHERE id = @id
  `);

  const deleteStmt = db.prepare(`
    DELETE FROM categories
    WHERE id = ?
  `);

  return {
    listCategories() {
      return selectAllStmt.all();
    },
    createCategory(input) {
      const result = insertStmt.run(input);
      return selectByIdStmt.get(result.lastInsertRowid);
    },
    updateCategory(id, input) {
      const result = updateStmt.run({ id, ...input });
      if (result.changes === 0) {
        return null;
      }

      return selectByIdStmt.get(id);
    },
    deleteCategory(id) {
      deleteStmt.run(id);
    }
  };
}
