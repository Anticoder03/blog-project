import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

fs.mkdirSync(config.uploadDir, { recursive: true });

const allowedTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, config.uploadDir),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase().slice(0, 10);
    const safeExtension = /^\.[a-z0-9]+$/.test(extension) ? extension : '';
    callback(null, `${randomUUID()}${safeExtension}`);
  },
});

const fileFilter = (_req, file, callback) => {
  if (!allowedTypes.has(file.mimetype)) {
    return callback(
      new AppError('Only JPEG, PNG, WEBP and GIF images are allowed', 400),
    );
  }
  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxUploadMb * 1024 * 1024,
    files: 1,
  },
});

export const uploadImage = (fieldName = 'image') => upload.single(fieldName);

export const publicImagePath = (file) =>
  file ? `/uploads/${path.basename(file.filename)}` : null;

export async function removeUploadedImage(url) {
  if (!url || !url.startsWith('/uploads/')) return;

  const filePath = path.join(config.uploadDir, path.basename(url));
  await fs.promises.unlink(filePath).catch(() => {});
}
