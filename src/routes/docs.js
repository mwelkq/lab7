// Swagger UI: /docs/. Будується з файлу openapi.yaml під час запуску сервера.
const fs = require('fs');
const path = require('path');
const { Router } = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const { methodNotAllowed } = require('../lib/errors');

const specPath = path.join(__dirname, '..', '..', 'openapi.yaml');
const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));

const router = Router();

// serve віддає стилі та скрипти Swagger UI, setup — саму сторінку
router.use(swaggerUi.serve);
router.route('/')
  .get(swaggerUi.setup(spec, { customSiteTitle: spec.info.title }))
  .all(methodNotAllowed);

module.exports = router;
