function conflict(message) {
  const error = new Error(message);
  error.statusCode = 409;
  error.publicMessage = message;
  return error;
}

function mapUniqueConstraintError(error) {
  if (error?.code !== 'SQLITE_CONSTRAINT_UNIQUE') {
    return null;
  }

  const msg = String(error.message || '');
  if (msg.includes('authors.slug')) {
    return conflict('Author slug already exists');
  }

  return conflict('Author already exists');
}

export function createAuthorsService(repository) {
  return {
    listAuthors() {
      return repository.listAuthors();
    },
    listPublicAuthors() {
      return repository.listActiveAuthors();
    },
    createAuthor(input) {
      try {
        return repository.createAuthor(input);
      } catch (error) {
        throw mapUniqueConstraintError(error) ?? error;
      }
    },
    updateAuthor(id, input) {
      try {
        return repository.updateAuthor(id, input);
      } catch (error) {
        throw mapUniqueConstraintError(error) ?? error;
      }
    },
    deleteAuthor(id) {
      repository.deleteAuthor(id);
    }
  };
}
