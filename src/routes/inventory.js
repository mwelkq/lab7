// REST API речей: /inventory, /inventory/{id}, /inventory/{id}/photo
const express = require('express');
const config = require('../config');
const repo = require('../repository');
const { toItem } = require('../lib/item');
const { parseId, parseItemFields } = require('../lib/validate');
const { receiveForm, savePhoto, removePhoto } = require('../lib/photos');
const {
  badRequest,
  itemNotFound,
  photoNotFound,
  unsupportedType,
  methodNotAllowed,
} = require('../lib/errors');

const router = express.Router();

// GET /inventory — перелік усіх речей
async function listItems(req, res) {
  const rows = await repo.list();
  res.json(rows.map((row) => toItem(req, row)));
}

// GET /inventory/:id — одна річ
async function getItem(req, res) {
  const id = parseId(req.params.id);
  const row = await repo.findById(id);
  if (!row) throw itemNotFound(id);
  res.json(toItem(req, row));
}

// express.json() мовчки пропускає тіло іншого типу, тому тип перевіряємо самі
function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    throw unsupportedType('Очікується Content-Type: application/json');
  }
  next();
}

// PATCH /inventory/:id — зміна назви та/або опису
async function updateItem(req, res) {
  const id = parseId(req.params.id);
  const fields = parseItemFields(req.body);
  if (Object.keys(fields).length === 0) {
    throw badRequest('Передайте "inventory_name" та/або "description"');
  }

  const row = await repo.update(id, fields);
  if (!row) throw itemNotFound(id);
  res.json(toItem(req, row));
}

// DELETE /inventory/:id — видалення речі разом із файлом фото
async function deleteItem(req, res) {
  const id = parseId(req.params.id);
  const row = await repo.remove(id);
  if (!row) throw itemNotFound(id);

  await removePhoto(row.photo_file);
  res.status(204).end();
}

// GET /inventory/:id/photo — саме зображення
async function getPhoto(req, res) {
  const id = parseId(req.params.id);
  const row = await repo.findById(id);
  if (!row) throw itemNotFound(id);
  if (!row.photo_file) throw photoNotFound(id);

  res.set({
    // Тип, який визначив сервер; nosniff забороняє браузеру вгадувати інший
    'Content-Type': row.photo_type,
    'X-Content-Type-Options': 'nosniff',
    // inline — показати на сторінці, а не завантажити
    'Content-Disposition': 'inline',
    // Адреса фото не змінюється після заміни, тому браузер має щоразу
    // перепитувати (If-None-Match -> 304, якщо файл той самий)
    'Cache-Control': 'no-cache',
    // Кожен файл має унікальне ім'я, тож воно і є міткою версії
    ETag: `"${row.photo_file}"`,
  });
  res.sendFile(row.photo_file, { root: config.photosDir, acceptRanges: false, cacheControl: false });
}

// PUT /inventory/:id/photo — завантажити або замінити фото
async function putPhoto(req, res) {
  const id = parseId(req.params.id);
  if (Object.keys(req.body).length > 0) throw badRequest('Дозволене лише поле "photo" з файлом');
  if (!req.file) throw badRequest('Не передано файл у полі "photo"');

  const photo = await savePhoto(req.file.buffer);
  let result;
  try {
    result = await repo.setPhoto(id, photo);
    if (!result) throw itemNotFound(id);
  } catch (err) {
    await removePhoto(photo.file); // новий файл нікому не належить
    throw err;
  }

  // Старий файл видаляємо лише після того, як база вже вказує на новий
  await removePhoto(result.oldFile);
  if (!result.oldFile) res.status(201).location(`/inventory/${id}/photo`);
  res.json(toItem(req, result.row));
}

// Методи одного шляху згруповано через router.route();
// .all() у кінці відповідає 405 на решту
router.route('/')
  .get(listItems)
  .all(methodNotAllowed);

router.route('/:id')
  .get(getItem)
  .patch(requireJson, express.json({ limit: '10kb' }), updateItem)
  .delete(deleteItem)
  .all(methodNotAllowed);

router.route('/:id/photo')
  .get(getPhoto)
  .put(receiveForm, putPhoto)
  .all(methodNotAllowed);

module.exports = router;
