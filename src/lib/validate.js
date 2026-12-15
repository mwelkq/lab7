// Перевірка вхідних даних. Кожна функція повертає перевірене значення
// або кидає помилку 400.
const { badRequest } = require('./errors');

const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_ID = 2147483647; // найбільше значення INTEGER у PostgreSQL

function parseId(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  const id = Number(value);
  if (!/^\d+$/.test(value) || id < 1 || id > MAX_ID) {
    throw badRequest(`Ідентифікатор має бути цілим числом від 1 до ${MAX_ID}`);
  }
  return id;
}

function checkText(value, field, maxLength) {
  if (typeof value !== 'string') throw badRequest(`Поле "${field}" має бути рядком`);
  if (value.length > maxLength) {
    throw badRequest(`Поле "${field}" довше за ${maxLength} символів`);
  }
  // Нульовий символ PostgreSQL у тексті не зберігає
  if (value.includes('\0')) throw badRequest(`Поле "${field}" містить недопустимий символ`);
  return value;
}

// Перевіряє лише ті поля, що є в тілі; які з них обов'язкові, вирішує маршрут
function parseItemFields(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw badRequest('Тіло запиту має бути об\'єктом');
  }
  const { inventory_name: name, description, ...extra } = body;

  // id, photo_url і дати формує сервер, тож спроба їх задати — помилка клієнта
  const extraNames = Object.keys(extra);
  if (extraNames.length > 0) {
    throw badRequest(`Недозволені поля: ${extraNames.join(', ')}`);
  }

  const fields = {};
  if (name !== undefined) {
    fields.name = checkText(name, 'inventory_name', MAX_NAME_LENGTH).trim();
    if (fields.name === '') throw badRequest('Назва ("inventory_name") не може бути порожньою');
  }
  if (description !== undefined) {
    fields.description = checkText(description, 'description', MAX_DESCRIPTION_LENGTH);
  }
  return fields;
}

module.exports = { parseId, parseItemFields };
