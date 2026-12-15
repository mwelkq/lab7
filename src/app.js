// Налаштування застосунку Express: middleware і маршрути.
// Порядок реєстрації важливий: Express перевіряє їх згори вниз.
const express = require('express');
const formsRouter = require('./routes/forms');
const inventoryRouter = require('./routes/inventory');
const docsRouter = require('./routes/docs');
const { notFoundHandler, errorHandler } = require('./lib/errors');

const app = express();

app.disable('x-powered-by');
// Автоматичний ETag вимкнено: JSON не кешуємо, а для фото мітку задає маршрут
app.set('etag', false);

// 1. Журнал запитів. Рядок пишеться після завершення відповіді,
// коли відомі код стану і час
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(req.method, req.originalUrl, res.statusCode, `${Date.now() - start}ms`);
  });
  next();
});

// 2. Маршрути. Тіло запиту розбирають самі маршрути: multer — для форм
// із файлом, express.json — для JSON
app.use(formsRouter);
app.use('/inventory', inventoryRouter);
app.use('/docs', docsRouter);

// 3. Нічого не підійшло — 404; останнім — обробник помилок
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
