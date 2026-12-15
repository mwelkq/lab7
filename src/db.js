// Єдиний на весь застосунок об'єкт бази даних pg-promise.
// pg-promise сам керує пулом з'єднань: з'єднання береться з пулу
// на час запиту і повертається назад.
const pgp = require('pg-promise')();
const config = require('./config');

module.exports = pgp(config.db);
