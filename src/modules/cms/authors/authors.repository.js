export function createAuthorsRepository(db) {
  const selectAllStmt = db.prepare(`
    SELECT id, name, slug, bio, title, avatar_url, email, linkedin_url, is_active, created_at, updated_at
    FROM authors
    ORDER BY name ASC, created_at ASC
  `);

  const selectActiveStmt = db.prepare(`
    SELECT id, name, slug, bio, title, avatar_url, email, linkedin_url, is_active, created_at, updated_at
    FROM authors
    WHERE is_active = 1
    ORDER BY name ASC, created_at ASC
  `);

  const selectByIdStmt = db.prepare(`
    SELECT id, name, slug, bio, title, avatar_url, email, linkedin_url, is_active, created_at, updated_at
    FROM authors
    WHERE id = ?
  `);

  const insertStmt = db.prepare(`
    INSERT INTO authors (name, slug, bio, title, avatar_url, email, linkedin_url, is_active)
    VALUES (@name, @slug, @bio, @title, @avatar_url, @email, @linkedin_url, @is_active)
  `);

  const updateStmt = db.prepare(`
    UPDATE authors
    SET name = @name,
        slug = @slug,
        bio = @bio,
        title = @title,
        avatar_url = @avatar_url,
        email = @email,
        linkedin_url = @linkedin_url,
        is_active = @is_active,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `);

  const deleteStmt = db.prepare('DELETE FROM authors WHERE id = ?');

  return {
    listAuthors() {
      return selectAllStmt.all();
    },
    listActiveAuthors() {
      return selectActiveStmt.all();
    },
    createAuthor(input) {
      const result = insertStmt.run({
        ...input,
        is_active: input.is_active ? 1 : 0
      });

      return selectByIdStmt.get(result.lastInsertRowid);
    },
    updateAuthor(id, input) {
      const result = updateStmt.run({
        id,
        ...input,
        is_active: input.is_active ? 1 : 0
      });

      if (result.changes === 0) {
        return null;
      }

      return selectByIdStmt.get(id);
    },
    deleteAuthor(id) {
      deleteStmt.run(id);
    }
  };
}
