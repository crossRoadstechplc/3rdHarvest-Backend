import multer from 'multer';
import { Router } from 'express';
import { uploadBodySchema, parseUploadError } from './media.validation.js';

const IMAGE_MAX_BYTES = 1 * 1024 * 1024;
const VIDEO_MAX_BYTES = 3 * 1024 * 1024;

function runSingleUpload(upload, req, res) {
  return new Promise((resolve, reject) => {
    upload.single('file')(req, res, (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

function mapMulterError(error, expectedType) {
  if (!error) {
    return error;
  }

  if (error.code === 'LIMIT_FILE_SIZE') {
    const label = expectedType === 'image' ? 'Image' : 'Video';
    const max = expectedType === 'image' ? '1MB' : '3MB';
    const mapped = new Error(`${label} exceeds max size ${max}`);
    mapped.statusCode = 400;
    mapped.publicMessage = mapped.message;
    return mapped;
  }

  return error;
}

function createUploadMiddleware(maxBytes) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxBytes
    }
  });
}

export function createMediaRouter(options) {
  const { requireAdmin, mediaService } = options;

  const imageUpload = createUploadMiddleware(IMAGE_MAX_BYTES);
  const videoUpload = createUploadMiddleware(VIDEO_MAX_BYTES);
  const router = Router();

  router.use(requireAdmin);

  router.post('/image', async (req, res) => {
    try {
      await runSingleUpload(imageUpload, req, res);
      const payload = uploadBodySchema.parse(req.body ?? {});
      const media = mediaService.saveUploadedFile({
        file: req.file,
        expectedType: 'image',
        postId: payload.postId
      });
      return res.status(201).json({ ok: true, media });
    } catch (error) {
      const mappedError = mapMulterError(error, 'image');
      const statusCode = mappedError.statusCode ?? 400;
      const message = mappedError.publicMessage ?? parseUploadError(mappedError);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  router.post('/video', async (req, res) => {
    try {
      await runSingleUpload(videoUpload, req, res);
      const payload = uploadBodySchema.parse(req.body ?? {});
      const media = mediaService.saveUploadedFile({
        file: req.file,
        expectedType: 'video',
        postId: payload.postId
      });
      return res.status(201).json({ ok: true, media });
    } catch (error) {
      const mappedError = mapMulterError(error, 'video');
      const statusCode = mappedError.statusCode ?? 400;
      const message = mappedError.publicMessage ?? parseUploadError(mappedError);
      return res.status(statusCode).json({ ok: false, error: message });
    }
  });

  return router;
}
