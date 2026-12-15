// HTML-форми та їх обробники: /register і /search.
const path = require('path');
const { Router } = require('express');
const repo = require('../repository');
const { toItem } = require('../lib/item');
const { itemPage } = require('../lib/views');
const { parseItemFields } = require('../lib/validate');
const { receiveForm, savePhoto, removePhoto } = require('../lib/photos');
const { badRequest, methodNotAllowed } = require('../lib/errors');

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

router.route('/RegisterForm.html').get(sendForm('RegisterForm.html')).all(methodNotAllowed);
router.route('/SearchForm.html').get(sendForm('SearchForm.html')).all(methodNotAllowed);
router.route('/register').post(chooseFormat, receiveForm, register).all(methodNotAllowed);

module.exports = router;
