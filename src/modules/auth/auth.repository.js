export function createInMemoryOtpRepository(store = new Map()) {
  return {
    save(email, record) {
      store.set(email, record);
    },
    findByEmail(email) {
      return store.get(email);
    },
    incrementAttempts(email) {
      const record = store.get(email);
      if (!record) {
        return;
      }

      record.attempts += 1;
      store.set(email, record);
    },
    delete(email) {
      store.delete(email);
    }
  };
}
