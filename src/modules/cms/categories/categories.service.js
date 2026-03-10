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
  if (msg.includes('categories.slug')) {
    return conflict('Category slug already exists');
  }

  if (msg.includes('categories.name')) {
    return conflict('Category name already exists');
  }

  return conflict('Category already exists');
}

export function createCategoriesService(repository) {
  return {
    listCategories() {
      return repository.listCategories();
    },
    createCategory(input) {
      try {
        return repository.createCategory(input);
      } catch (error) {
        throw mapUniqueConstraintError(error) ?? error;
      }
    },
    updateCategory(id, input) {
      try {
        return repository.updateCategory(id, input);
      } catch (error) {
        throw mapUniqueConstraintError(error) ?? error;
      }
    },
    deleteCategory(id) {
      repository.deleteCategory(id);
    }
  };
}
