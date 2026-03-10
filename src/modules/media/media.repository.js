export function createMediaRepository(db) {
  const insertStmt = db.prepare(`
    INSERT INTO media (
      post_id,
      uuid,
      type,
      original_name,
      stored_name,
      mime_type,
      size_bytes,
      url
    ) VALUES (
      @post_id,
      @uuid,
      @type,
      @original_name,
      @stored_name,
      @mime_type,
      @size_bytes,
      @url
    )
  `);

  const byIdStmt = db.prepare(`
    SELECT
      id,
      post_id,
      uuid,
      type,
      original_name,
      stored_name,
      mime_type,
      size_bytes,
      url,
      created_at
    FROM media
    WHERE id = ?
  `);

  const listByPostIdStmt = db.prepare(`
    SELECT
      id,
      post_id,
      uuid,
      type,
      original_name,
      stored_name,
      mime_type,
      size_bytes,
      url,
      created_at
    FROM media
    WHERE post_id = ?
    ORDER BY created_at DESC, id DESC
  `);

  return {
    createMedia(input) {
      const result = insertStmt.run({
        post_id: input.post_id ?? null,
        uuid: input.uuid,
        type: input.type,
        original_name: input.original_name ?? null,
        stored_name: input.stored_name,
        mime_type: input.mime_type ?? null,
        size_bytes: input.size_bytes ?? null,
        url: input.url
      });

      return byIdStmt.get(Number(result.lastInsertRowid));
    },

    listMediaByPostId(postId) {
      return listByPostIdStmt.all(postId);
    }
  };
}
