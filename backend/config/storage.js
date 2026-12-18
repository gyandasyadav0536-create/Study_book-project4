const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;

const uploadsRoot = path.join(__dirname, '..', 'uploads');
const pdfUploadsDir = path.join(uploadsRoot, 'pdfs');
const coverUploadsDir = path.join(uploadsRoot, 'covers');

[uploadsRoot, pdfUploadsDir, coverUploadsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

/**
 * Upload a file buffer or local path to Cloud Storage (Cloudinary) if configured,
 * or persist to local uploads/ storage and return a public URL path.
 */
async function uploadFile({ buffer, originalname, folder = 'pdfs', resourceType = 'auto' }) {
  const safeExt = path.extname(originalname || '').toLowerCase() || (folder === 'pdfs' ? '.pdf' : '.png');
  const baseName = path
    .basename(originalname || 'file', safeExt)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 50);
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e6)}-${baseName}${safeExt}`;

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `studybook/${folder}`,
          resource_type: resourceType,
          public_id: path.basename(filename, safeExt),
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            provider: 'cloudinary',
            publicId: result.public_id,
          });
        }
      );
      stream.end(buffer);
    });
  }

  const targetDir = folder === 'covers' ? coverUploadsDir : pdfUploadsDir;
  const targetPath = path.join(targetDir, filename);
  await fs.promises.writeFile(targetPath, buffer);

  return {
    url: `/uploads/${folder}/${filename}`,
    provider: 'local',
    publicId: filename,
  };
}

module.exports = {
  uploadFile,
  uploadsRoot,
  pdfUploadsDir,
  coverUploadsDir,
  isCloudinaryConfigured,
};
