// Файли фото: приймання з multipart/form-data, перевірка, збереження, видалення.
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const multer = require('multer');
const config = require('../config');
const { badRequest, payloadTooLarge, unsupportedType } = require('./errors');

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

// memoryStorage: файл тримається в пам'яті (не більше 5 МБ), доки не перевірено
// його вміст, тож на диск не потрапляє нічого, що не є зображенням
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE },
}).single('photo');

// Middleware: текстові поля форми -> req.body, файл із поля photo -> req.file
function receiveForm(req, res, next) {
  if (!req.is('multipart/form-data')) {
    throw unsupportedType('Очікується Content-Type: multipart/form-data');
  }
  upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(payloadTooLarge('Фото більше за 5 МБ'));
    // Файл у полі з іншою назвою, обірване тіло тощо
    next(badRequest(`Некоректні дані форми: ${err.message}`));
  });
}

// Тип визначаємо за першими байтами файлу: ім'я і Content-Type
// повідомляє клієнт, тож їм не можна довіряти
function detectType(buffer) {
  const ascii = buffer.toString('latin1', 0, 12);
  if (ascii.startsWith('\xFF\xD8\xFF')) return 'image/jpeg';
  if (ascii.startsWith('\x89PNG\r\n\x1A\n')) return 'image/png';
  if (ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a')) return 'image/gif';
  if (ascii.startsWith('RIFF') && ascii.slice(8) === 'WEBP') return 'image/webp';
  return null;
}

// Записує файл під випадковим ім'ям і повертає { file, type } для бази
async function savePhoto(buffer) {
  const type = detectType(buffer);
  if (!type) throw unsupportedType('Фото має бути у форматі JPEG, PNG, GIF або WebP');

  const file = `${crypto.randomUUID()}.${type.split('/')[1]}`;
  await fs.writeFile(path.join(config.photosDir, file), buffer);
  return { file, type };
}

// Невдале видалення не скасовує операцію: у базі файл уже не згадується,
// тож лише записуємо помилку в лог
async function removePhoto(file) {
  if (!file) return;
  try {
    await fs.unlink(path.join(config.photosDir, file));
  } catch (err) {
    console.error(`Не вдалося видалити фото ${file}:`, err.message);
  }
}

module.exports = { receiveForm, savePhoto, removePhoto };
