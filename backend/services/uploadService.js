const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
const ALLOWED_DOC_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  'application/pdf'
];

const memoryStorage = multer.memoryStorage();

function createUploadMiddleware({ allowPdf = false, maxFiles = 5, maxFileSizeMB = 5 } = {}) {
  const allowed = allowPdf ? ALLOWED_DOC_MIME_TYPES : ALLOWED_IMAGE_MIME_TYPES;
  return multer({
    storage: memoryStorage,
    limits: {
      fileSize: maxFileSizeMB * 1024 * 1024,
      files: maxFiles
    },
    fileFilter: (req, file, cb) => {
      if (allowed.includes(file.mimetype)) {
        cb(null, true);
      } else {
        const err = new Error(
          allowPdf
            ? 'Only JPG, PNG, WEBP images and PDF documents are allowed.'
            : 'Only JPG, PNG, and WEBP images are allowed.'
        );
        err.statusCode = 400;
        cb(err);
      }
    }
  });
}

async function persistUploadedFiles(files = [], folder = 'civic-issues') {
  if (!files || files.length === 0) return [];

  const results = [];
  for (const file of files) {
    if (isCloudinaryConfigured()) {
      const uploaded = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: file.mimetype === 'application/pdf' ? 'raw' : 'image'
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(file.buffer);
      });
      results.push({
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        originalName: file.originalname,
        mimeType: file.mimetype
      });
    } else {
      const ext = path.extname(file.originalname) || '.bin';
      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext.replace(/[^a-zA-Z0-9.]/g, '')}`;
      const subDir = path.join(UPLOAD_DIR, folder);
      if (!fs.existsSync(subDir)) {
        fs.mkdirSync(subDir, { recursive: true });
      }
      const fullPath = path.join(subDir, safeName);
      await fs.promises.writeFile(fullPath, file.buffer);
      results.push({
        url: `/uploads/${folder}/${safeName}`,
        publicId: `${folder}/${safeName}`,
        originalName: file.originalname,
        mimeType: file.mimetype
      });
    }
  }
  return results;
}

module.exports = {
  createUploadMiddleware,
  persistUploadedFiles,
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_DOC_MIME_TYPES
};
