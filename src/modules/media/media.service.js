import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const MIME_TO_TYPE = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'video/mp4': 'video',
  'video/webm': 'video'
};

const FALLBACK_EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/webm': '.webm'
};

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.publicMessage = message;
  return error;
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function getFileExtension(file) {
  const fromName = path.extname(file.originalname ?? '').toLowerCase();
  if (fromName) {
    return fromName;
  }

  return FALLBACK_EXT_BY_MIME[file.mimetype] ?? '';
}

function buildPublicUrl(relativePath) {
  const urlPath = relativePath.split(path.sep).join('/');
  return `/${urlPath.replace(/^\/+/, '')}`;
}

export function createMediaService(repository, options = {}) {
  const uploadsDir = path.resolve(options.uploadsDir ?? './uploads');

  return {
    saveUploadedFile({ file, expectedType, postId }) {
      if (!file) {
        throw validationError('File is required');
      }

      const resolvedType = MIME_TO_TYPE[file.mimetype];
      if (!resolvedType || resolvedType !== expectedType) {
        throw validationError(`Invalid ${expectedType} mime type`);
      }

      const idPart = postId ? String(postId) : 'unassigned';
      const relativeDir = path.join('uploads', 'posts', idPart);
      const absoluteDir = path.join(uploadsDir, 'posts', idPart);
      ensureDir(absoluteDir);

      const uuid = crypto.randomUUID();
      const extension = getFileExtension(file);
      const storedName = `${uuid}${extension}`;
      const absoluteFilePath = path.join(absoluteDir, storedName);
      const relativeFilePath = path.join(relativeDir, storedName);

      fs.writeFileSync(absoluteFilePath, file.buffer);

      const row = repository.createMedia({
        post_id: postId ?? null,
        uuid,
        type: resolvedType,
        original_name: file.originalname ?? null,
        stored_name: storedName,
        mime_type: file.mimetype,
        size_bytes: file.size,
        url: buildPublicUrl(relativeFilePath)
      });

      return {
        id: row.id,
        post_id: row.post_id,
        uuid: row.uuid,
        type: row.type,
        url: row.url,
        original_name: row.original_name,
        size_bytes: row.size_bytes,
        mime_type: row.mime_type
      };
    }
  };
}
