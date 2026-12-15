// Точка входу: готує директорію для фото, перевіряє базу
// і запускає HTTP-сервер.
const fs = require('fs');
const config = require('./config');
const db = require('./db');
const app = require('./app');

async function start() {
  // recursive: створює і проміжні директорії, а наявну не вважає помилкою
  fs.mkdirSync(config.photosDir, { recursive: true });
  console.log(`Директорія для фото: ${config.photosDir}`);

  await db.one('SELECT 1 AS ok');
  console.log(`База даних доступна: ${config.db.host}:${config.db.port}/${config.db.database}`);

  // Express 5 передає в цю функцію і помилку запуску (наприклад, порт зайнятий)
  app.listen(config.port, config.host, (err) => {
    if (err) throw err;
    console.log(`Сервер працює: http://${config.host}:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Не вдалося запустити сервер:', err.message);
  process.exit(1);
});
