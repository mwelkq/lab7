// Рядок таблиці inventory -> об'єкт Item, який бачить клієнт.
// Ім'я файлу на диску (photo_file) назовні не віддаємо, лише посилання.
function toItem(req, row) {
  return {
    id: row.id,
    inventory_name: row.inventory_name,
    description: row.description,
    photo_url: row.photo_file
      ? `${req.protocol}://${req.get('host')}/inventory/${row.id}/photo`
      : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

module.exports = { toItem };
