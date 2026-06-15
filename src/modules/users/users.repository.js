export function createUsersRepository(db) {
  const selectByEmailStmt = db.prepare(`
    SELECT id, name, email, password_hash, role, is_active, created_at, updated_at
    FROM users
    WHERE email = ?
  `);

  const selectPublicByIdStmt = db.prepare(`
    SELECT id, name, email, role, created_at
    FROM users
    WHERE id = ?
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
