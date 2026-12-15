// Робота з таблицею inventory. Усі SQL-запити зібрані тут;
// значення передаються параметрами ($1, $2) — pg-promise
// екранує їх сам, тож SQL-ін'єкція неможлива.
const db = require('./db');

function insert({ name, description = '', photo }) {
  return db.one(
    `INSERT INTO inventory (inventory_name, description, photo_file, photo_type)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [name, description, photo?.file, photo?.type],
  );
}

function list() {
  return db.any('SELECT * FROM inventory ORDER BY id');
}

// Рядок або null, якщо такої речі немає
function findById(id) {
  return db.oneOrNone('SELECT * FROM inventory WHERE id = $1', [id]);
}

// COALESCE: поле, якого немає в запиті (NULL), зберігає попереднє значення
function update(id, { name, description }) {
  return db.oneOrNone(
    `UPDATE inventory
     SET inventory_name = COALESCE($2, inventory_name),
         description = COALESCE($3, description),
         updated_at = now()
     WHERE id = $1 RETURNING *`,
    [id, name, description],
  );
}

module.exports = {
  insert,
  list,
  findById,
  update,
};
