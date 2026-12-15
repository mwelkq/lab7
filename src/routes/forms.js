// HTML-форми та їх обробники: /register і /search.
const path = require('path');
const { Router } = require('express');
const repo = require('../repository');
const { toItem } = require('../lib/item');
const { itemPage } = require('../lib/views');
const { parseId, parseItemFields } = require('../lib/validate');
const { receiveForm, savePhoto, removePhoto } = require('../lib/photos');
const { badRequest, itemNotFound, methodNotAllowed } = require('../lib/errors');

const router = Router();
const publicDir = path.join(__dirname, '..', '..', 'public');

// Форми — звичайні файли; sendFile сам ставить Content-Type: text/html
const sendForm = (file) => (req, res) => {
  res.sendFile(file, { root: publicDir, etag: false, lastModified: false, acceptRanges: false });
};

// Браузер просить text/html — йому відповідаємо сторінкою, решті клієнтів — JSON.
// Прапорець res.locals.html читає і обробник помилок
function chooseFormat(req, res, next) {
  res.vary('Accept');
  res.locals.html = req.accepts(['json', 'html']) === 'html';
  next();
}

function sendItem(res, title, item) {
  if (res.locals.html) return res.send(itemPage(title, item));
  res.json(item);
}

// POST /register — реєстрація речі
async function register(req, res) {
  const fields = parseItemFields(req.body);
  if (fields.name === undefined) throw badRequest('Не передано назву ("inventory_name")');

  // Спершу файл, потім рядок: так у базі ніколи немає посилання на відсутній файл
  const photo = req.file ? await savePhoto(req.file.buffer) : undefined;
  let row;
  try {
    row = await repo.insert({ ...fields, photo });
  } catch (err) {
    await removePhoto(photo?.file);
    throw err;
  }

  res.status(201).location(`/inventory/${row.id}`);
  sendItem(res, 'Річ зареєстровано', toItem(req, row));
}

// Вимкнений прапорець браузер не надсилає зовсім, увімкнений — як "on"
function parseCheckbox(value) {
  if (value === undefined) return false;
  if (value === 'on') return true;
  throw badRequest('Параметр "includePhoto" може мати лише значення "on"');
}

// GET /search?id=1&includePhoto=on — пошук за ідентифікатором
async function search(req, res) {
  const id = parseId(req.query.id);
  const includePhoto = parseCheckbox(req.query.includePhoto);

  const row = await repo.findById(id);
  if (!row) throw itemNotFound(id);

  const item = toItem(req, row);
  if (!includePhoto) delete item.photo_url;
  sendItem(res, 'Результат пошуку', item);
}

router.route('/RegisterForm.html').get(sendForm('RegisterForm.html')).all(methodNotAllowed);
router.route('/SearchForm.html').get(sendForm('SearchForm.html')).all(methodNotAllowed);
router.route('/register').post(chooseFormat, receiveForm, register).all(methodNotAllowed);
router.route('/search').get(chooseFormat, search).all(methodNotAllowed);

module.exports = router;
