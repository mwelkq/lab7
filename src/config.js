// Налаштування застосунку: аргументи командного рядка (commander)
// і параметри бази зі змінних оточення (dotenv).
const path = require('path');
const { program, InvalidArgumentError } = require('commander');
// dotenv читає .env, якщо він є. У Docker змінні вже передав compose.yaml
// (env_file), а dotenv не перезаписує наявні
require('dotenv').config({ quiet: true });

function parsePort(value) {
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('Порт має бути цілим числом від 1 до 65535.');
  }
  return port;
}

// requiredOption: без параметра commander виводить помилку
// і завершує програму з кодом 1
program
  .name('node src/server.js')
  .description('Сервіс інвентаризації')
  .requiredOption('-H, --host <host>', 'адреса сервера')
  .requiredOption('-p, --port <port>', 'порт сервера', parsePort)
  .requiredOption('-d, --photos <dir>', 'директорія для файлів фото')
  .parse();

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Не задано змінну оточення ${name} (див. .env.sample)`);
    process.exit(1);
  }
  return value;
}

const options = program.opts();

module.exports = {
  host: options.host,
  port: options.port,
  photosDir: path.resolve(options.photos),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    database: requiredEnv('DB_NAME'),
    user: requiredEnv('DB_USER'),
    password: requiredEnv('DB_PASSWORD'),
    // Не чекати на недоступну базу довше 3 с
    connectionTimeoutMillis: 3000,
  },
};
