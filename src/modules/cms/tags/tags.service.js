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
  if (msg.includes('tags.slug')) {
    return conflict('Tag slug already exists');
  }

  if (msg.includes('tags.name')) {
    return conflict('Tag name already exists');
  }

  return conflict('Tag already exists');
}

export function createTagsService(repository) {
  return {
    listTags() {
      return repository.listTags();
    },
    createTag(input) {
      try {
        return repository.createTag(input);
      } catch (error) {
        throw mapUniqueConstraintError(error) ?? error;
      }
    },
    updateTag(id, input) {
      try {
        return repository.updateTag(id, input);
      } catch (error) {
        throw mapUniqueConstraintError(error) ?? error;
      }
    },
    deleteTag(id) {
      repository.deleteTag(id);
    }
  };
}
