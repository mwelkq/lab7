// Помилки API та middleware, що перетворює їх на відповідь
// єдиного формату { error, message }.
const { messagePage } = require('./views');

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const badRequest = (message) => new ApiError(400, 'VALIDATION_ERROR', message);
const notFound = (message) => new ApiError(404, 'NOT_FOUND', message);
const itemNotFound = (id) => notFound(`Річ з ідентифікатором ${id} не знайдено`);
const photoNotFound = (id) => new ApiError(404, 'PHOTO_NOT_FOUND', `Річ ${id} не має фото`);
const payloadTooLarge = (message) => new ApiError(413, 'PAYLOAD_TOO_LARGE', message);
const unsupportedType = (message) => new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', message);

// 405: шлях існує, але метод не підтримується. Ставиться останнім у router.route()
// через .all(), тому перелік для заголовка Allow береться із самого маршруту
function methodNotAllowed(req, res) {
  const allowed = Object.keys(req.route.methods)
    .filter((method) => method !== '_all')
    .map((method) => method.toUpperCase());
  // HEAD Express обробляє маршрутом GET
  if (allowed.includes('GET')) allowed.push('HEAD');

  res.set('Allow', allowed.join(', '));
  throw new ApiError(405, 'METHOD_NOT_ALLOWED',
    `Метод ${req.method} не підтримується. Дозволено: ${allowed.join(', ')}`);
}

// Маршрут не знайдено — підключається після всіх маршрутів
function notFoundHandler(req) {
  throw notFound(`Шлях ${req.path} не існує`);
}

// Зводить помилки бібліотек до ApiError
function toApiError(err) {
  if (err instanceof ApiError) return err;
  // express.json(): синтаксис, розмір, невідоме кодування
  if (err.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Тіло запиту не є коректним JSON');
  }
  if (err.status === 413) return payloadTooLarge('Тіло запиту завелике');
  if (err.status === 415) return unsupportedType('Кодування тіла запиту не підтримується');
  if (err.status === 400) return badRequest('Некоректний запит');

  // Усе інше — непередбачена помилка: недоступна база, немає файлу на диску.
  // Подробиці пишемо в лог, але не віддаємо клієнту
  console.error(err);
  return new ApiError(500, 'INTERNAL_ERROR', 'Внутрішня помилка сервера');
}

// Обробник помилок Express розпізнає за чотирма параметрами.
// Express 5 сам передає сюди помилки з async-обробників.
function errorHandler(err, req, res, next) {
  // Відповідь уже почала надсилатися — змінити її не можна
  if (res.headersSent) return next(err);

  const { status, code, message } = toApiError(err);
  res.status(status);
  if (res.locals.html) return res.send(messagePage('Помилка', message));
  // type: маршрут фото міг уже встановити Content-Type: image/*
  res.type('json').json({ error: code, message });
}

module.exports = {
  badRequest,
  itemNotFound,
  photoNotFound,
  payloadTooLarge,
  unsupportedType,
  methodNotAllowed,
  notFoundHandler,
  errorHandler,
};
