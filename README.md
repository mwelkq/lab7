# Лабораторна робота 7 — сервіс інвентаризації

Сервіс на **Express.js 5** веде облік речей: назва, опис і фото. Дані зберігаються
в **PostgreSQL**, фото — файлами на диску; сервер і база працюють у **Docker**.

## Вимоги

* Docker Desktop (Docker Engine 24+ з Compose v2)
* Git

## Запуск

```bash
git clone https://github.com/mwelkq/lab7.git
cd lab7
cp .env.sample .env          # у PowerShell: Copy-Item .env.sample .env
# відредагуйте .env: задайте власний DB_PASSWORD
docker compose up --build
```

Зупинка: `docker compose down` (дані й фото зберігаються в томах `pgdata` і `photos`).
Повне очищення разом із даними: `docker compose down --volumes`.

Пароль бази задається під час першого запуску. Якщо змінити `DB_PASSWORD` пізніше,
базу треба створити заново (`docker compose down --volumes`).

Після запуску:

| Адреса | Що там |
|---|---|
| http://localhost:3000/RegisterForm.html | форма реєстрації |
| http://localhost:3000/SearchForm.html | форма пошуку |
| http://localhost:3000/docs/ | Swagger UI |
| http://localhost:3000/inventory | перелік речей (JSON) |

Програма приймає три обов'язкові аргументи; у Docker їх передає `compose.yaml` зі змінних `.env`:

```
node src/server.js --host <адреса> --port <порт> --photos <директорія>
```

## API

### Ресурси

| Ресурс | Шлях | Що це |
|---|---|---|
| Колекція речей | `/inventory` | усі зареєстровані речі |
| Річ | `/inventory/{id}` | одна річ; `id` — ціле число, яке формує база |
| Фото речі | `/inventory/{id}/photo` | підресурс речі: саме зображення |

`/register` і `/search` — обробники двох HTML-форм. Вони не є ресурсами, а приймають те,
що надсилає браузер, і відповідають сторінкою або JSON.

### Операції

| Операція | Метод і шлях | Вхідні дані | Успіх | Помилки |
|---|---|---|---|---|
| Форма реєстрації | `GET /RegisterForm.html` | — | `200` `text/html` | — |
| Форма пошуку | `GET /SearchForm.html` | — | `200` `text/html` | — |
| Зареєструвати річ | `POST /register` | `multipart/form-data`: `inventory_name` (обов'язково), `description`, `photo` (файл) | `201` Item, заголовок `Location: /inventory/{id}` | `400`, `413`, `415`, `500` |
| Знайти річ | `GET /search` | рядок запиту: `id` (обов'язково), `includePhoto=on` (необов'язково) | `200` Item; `photo_url` є лише за ввімкненого прапорця | `400`, `404`, `500` |
| Перелік речей | `GET /inventory` | — | `200` масив Item | `500` |
| Одна річ | `GET /inventory/{id}` | — | `200` Item | `400`, `404`, `500` |
| Змінити назву та/або опис | `PATCH /inventory/{id}` | `application/json`: `inventory_name`, `description` (хоча б одне) | `200` Item | `400`, `404`, `413`, `415`, `500` |
| Видалити річ | `DELETE /inventory/{id}` | — | `204` без тіла | `400`, `404`, `500` |
| Отримати фото | `GET /inventory/{id}/photo` | заголовок `If-None-Match` (необов'язково) | `200` `image/*`; `304` без тіла, якщо фото не змінилося | `400`, `404`, `500` |
| Завантажити або замінити фото | `PUT /inventory/{id}/photo` | `multipart/form-data`: `photo` (файл, обов'язково) | `200` Item, якщо фото замінено; `201` Item і `Location`, якщо фото ще не було | `400`, `404`, `413`, `415`, `500` |
| Документація | `GET /docs/` | — | `200` `text/html` (Swagger UI) | — |

Для всіх цих шляхів непідтримуваний метод дає `405` із заголовком `Allow`
(наприклад, `DELETE /inventory`). Невідомий шлях — `404`.
Непередбачена помилка сервера на будь-якому шляху — `500`.
Де є `GET`, там працює і `HEAD` (та сама відповідь без тіла).

`POST /register` і `GET /search` відповідають JSON або HTML-сторінкою залежно від заголовка
`Accept`: браузер просить `text/html`, інші клієнти за замовчуванням отримують JSON.
Решта операцій відповідає лише JSON.

### Item — дані про річ

| Поле | Тип | Хто задає | Опис |
|---|---|---|---|
| `id` | integer | сервер | ідентифікатор |
| `inventory_name` | string, 1–100 символів | клієнт, обов'язково | назва |
| `description` | string, до 1000 символів | клієнт, необов'язково | опис, за замовчуванням `""` |
| `photo_url` | string або `null` | сервер | посилання на фото; `null`, якщо фото немає |
| `created_at` | string (date-time) | сервер | дата реєстрації |
| `updated_at` | string (date-time) | сервер | дата останньої зміни даних або фото |

### Помилки

Тіло помилки однакове для всіх операцій: `{"error": "КОД", "message": "пояснення"}`.

| Стан | `error` | Коли |
|---|---|---|
| `400` | `VALIDATION_ERROR` | немає назви, некоректний `id`, зайве поле, не передано файл |
| `400` | `INVALID_JSON` | тіло не є коректним JSON |
| `404` | `NOT_FOUND` | речі немає або шлях не існує |
| `404` | `PHOTO_NOT_FOUND` | річ є, але фото не завантажене |
| `405` | `METHOD_NOT_ALLOWED` | метод не підтримується для цього шляху |
| `413` | `PAYLOAD_TOO_LARGE` | фото понад 5 МБ або JSON понад 10 КБ |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | не той `Content-Type` тіла або файл не є JPEG, PNG, GIF чи WebP |
| `500` | `INTERNAL_ERROR` | непередбачена помилка: недоступна база, немає файлу фото на диску |

## Розробка і відлагодження

* **Автоматичний перезапуск.** Директорії `src` і `public` та `openapi.yaml` підключено до контейнера
  з диска, тож після збереження файлу nodemon сам перезапускає сервер. Після зміни `package.json`
  потрібен `docker compose up --build`.
* **Відлагодження.** Інспектор Node.js доступний на `localhost:9229`: відкрийте
  `chrome://inspect`, під «Remote Target» натисніть **inspect** і поставте точку зупинки
  у вкладці Sources.
* **Журнал:** `docker compose logs -f app`.
* **Перевірка специфікації:** `npm run lint:api`.

## Тестування в Postman

Імпортуйте [`collection.json`](collection.json). Файли для завантаження лежать у `samples/`:
у налаштуваннях Postman (Settings → General → Working directory) вкажіть корінь репозиторію.
Адреса сервера задана один раз — у змінній колекції `baseUrl`.

Теки 1–8 запускайте по черзі. Тека 9 перевіряє код `500`: перед нею виконайте
`docker compose stop db`, після неї — `docker compose start db`.

Те саме з командного рядка:

```bash
npx newman run collection.json --working-dir .
```

(без зупиненої бази запити теки 9 очікувано не пройдуть).

### Джерела зображень

Фото в `samples/` узято з Wikimedia Commons, зменшено й збережено в потрібному форматі:

* `laptop.jpg` — [Lenovo ThinkPad T410](https://commons.wikimedia.org/wiki/File:Lenovo_ThinkPad_T410_laptop_with_Intel_Core_i5C,_c._2011.jpg),
  Pittigrilli, CC0 (також обрізано);
* `laptop-new.png` — [Lenovo ThinkPad T490](https://commons.wikimedia.org/wiki/File:Lenovo_ThinkPad_T490.jpg),
  P2u111, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
* `projector.webp` — [Epson EX3280 Projector](https://commons.wikimedia.org/wiki/File:Epson_EX3280_Projector.jpg),
  TaurusEmerald, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Структура проєкту

```
lab7/
├── compose.yaml          # сервіси app і db, томи pgdata і photos
├── Dockerfile            # образ сервера: цілі development і production
├── nodemon.json          # за чим стежить nodemon
├── .env.sample           # шаблон змінних оточення (.env не комітиться)
├── openapi.yaml          # специфікація для Swagger UI
├── collection.json       # колекція Postman
├── db/init.sql           # створення таблиці inventory
├── public/               # HTML-форми
├── samples/              # файли для тестування завантаження
└── src/
    ├── server.js         # точка входу, запуск HTTP-сервера
    ├── config.js         # аргументи командного рядка і змінні оточення
    ├── app.js            # middleware і порядок маршрутів
    ├── db.js             # підключення pg-promise
    ├── repository.js     # SQL-запити до таблиці inventory
    ├── routes/
    │   ├── forms.js      # форми, /register, /search
    │   ├── inventory.js  # /inventory...
    │   └── docs.js       # Swagger UI
    └── lib/
        ├── errors.js     # формат помилок, 405 і обробник помилок
        ├── validate.js   # перевірка вхідних даних
        ├── photos.js     # приймання, перевірка і збереження файлів
        ├── item.js       # рядок бази -> JSON
        └── views.js      # HTML-сторінки з результатом
```
