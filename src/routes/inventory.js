// REST API речей: /inventory, /inventory/{id}, /inventory/{id}/photo
const express = require('express');
const repo = require('../repository');
const { toItem } = require('../lib/item');
const { parseId, parseItemFields } = require('../lib/validate');
const {
  badRequest,
  itemNotFound,
  unsupportedType,
  methodNotAllowed,
} = require('../lib/errors');

const router = express.Router();

// GET /inventory — перелік усіх речей
async function listItems(req, res) {
  const rows = await repo.list();
  res.json(rows.map((row) => toItem(req, row)));
}

// GET /inventory/:id — одна річ
async function getItem(req, res) {
  const id = parseId(req.params.id);
  const row = await repo.findById(id);
  if (!row) throw itemNotFound(id);
  res.json(toItem(req, row));
}

// express.json() мовчки пропускає тіло іншого типу, тому тип перевіряємо самі
function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    throw unsupportedType('Очікується Content-Type: application/json');
  }
  next();
}

// PATCH /inventory/:id — зміна назви та/або опису
async function updateItem(req, res) {
  const id = parseId(req.params.id);
  const fields = parseItemFields(req.body);
  if (Object.keys(fields).length === 0) {
    throw badRequest('Передайте "inventory_name" та/або "description"');
  }

  const row = await repo.update(id, fields);
  if (!row) throw itemNotFound(id);
  res.json(toItem(req, row));
}

// Методи одного шляху згруповано через router.route();
// .all() у кінці відповідає 405 на решту
router.route('/')
  .get(listItems)
  .all(methodNotAllowed);

router.route('/:id')
  .get(getItem)
  .patch(requireJson, express.json({ limit: '10kb' }), updateItem)
  .all(methodNotAllowed);

module.exports = router;
