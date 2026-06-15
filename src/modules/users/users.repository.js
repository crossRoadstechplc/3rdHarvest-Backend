export function createUsersRepository(db) {
  const selectByEmailStmt = db.prepare(`
    SELECT id, name, email, password_hash, role, is_active, created_at, updated_at, last_logged_in_at
    FROM users
    WHERE email = ?
  `);

  const selectPublicByIdStmt = db.prepare(`
    SELECT id, name, email, role, is_active, created_at, last_logged_in_at
    FROM users
    WHERE id = ?
  `);

  const listUsersStmt = db.prepare(`
    SELECT id, name, email, role, is_active, created_at, last_logged_in_at
    FROM users
    ORDER BY created_at DESC, id DESC
  `);

  const emailExistsStmt = db.prepare(`
    SELECT 1 AS found
    FROM users
    WHERE email = ?
    LIMIT 1
  `);

  const insertStmt = db.prepare(`
    INSERT INTO users (name, email, password_hash, role)
    VALUES (@name, @email, @passwordHash, @role)
  `);

  const updateLastLoggedInAtStmt = db.prepare(`
    UPDATE users
    SET last_logged_in_at = @lastLoggedInAt,
        updated_at = @lastLoggedInAt
    WHERE id = @id
  `);

  const deleteUserStmt = db.prepare(`
    DELETE FROM users
    WHERE id = ?
  `);

  return {
    emailExists(email) {
      return Boolean(emailExistsStmt.get(email));
    },

    findByEmail(email) {
      return selectByEmailStmt.get(email) ?? null;
    },

    findPublicById(id) {
      return selectPublicByIdStmt.get(id) ?? null;
    },

    listUsers() {
      return listUsersStmt.all();
    },

    updateLastLoggedInAt(id, lastLoggedInAt) {
      updateLastLoggedInAtStmt.run({ id, lastLoggedInAt });
      return selectPublicByIdStmt.get(id) ?? null;
    },

    deleteUser(id) {
      const result = deleteUserStmt.run(id);
      return result.changes > 0;
    },

    createUser({ name, email, passwordHash, role = 'editor' }) {
      try {
        const result = insertStmt.run({ name, email, passwordHash, role });
        return selectPublicByIdStmt.get(result.lastInsertRowid);
      } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
          const duplicateError = new Error('Email already exists');
          duplicateError.statusCode = 409;
          duplicateError.publicMessage = 'Email already exists';
          throw duplicateError;
        }

        throw error;
      }
    }
  };
}
