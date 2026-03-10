export function createAdminService(options) {
  const { adminPassword, adminTokenTtlSeconds, signAdminToken } = options;

  return {
    login(password) {
      if (!password || password !== adminPassword) {
        const error = new Error('Invalid credentials');
        error.statusCode = 401;
        error.publicMessage = 'Invalid credentials';
        throw error;
      }

      const token = signAdminToken({ role: 'admin' }, adminTokenTtlSeconds);
      const expiresAt = Date.now() + adminTokenTtlSeconds * 1000;
      return { token, expiresAt };
    }
  };
}
