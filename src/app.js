// Налаштування застосунку Express: middleware і маршрути.
// Порядок реєстрації важливий: Express перевіряє їх згори вниз.
const express = require('express');

const app = express();

app.disable('x-powered-by');

// Журнал запитів. Рядок пишеться після завершення відповіді,
// коли відомі код стану і час
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(req.method, req.originalUrl, res.statusCode, `${Date.now() - start}ms`);
  });
  next();
});

module.exports = app;
