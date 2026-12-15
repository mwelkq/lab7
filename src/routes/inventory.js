// REST API речей: /inventory, /inventory/{id}, /inventory/{id}/photo
const { Router } = require('express');
const repo = require('../repository');
const { toItem } = require('../lib/item');
const { parseId } = require('../lib/validate');
const { itemNotFound, methodNotAllowed } = require('../lib/errors');

const router = Router();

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

// Методи одного шляху згруповано через router.route();
// .all() у кінці відповідає 405 на решту
router.route('/')
  .get(listItems)
  .all(methodNotAllowed);

router.route('/:id')
  .get(getItem)
  .all(methodNotAllowed);

module.exports = router;
