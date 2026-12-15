// HTML-форми та їх обробники: /register і /search.
const path = require('path');
const { Router } = require('express');
const { methodNotAllowed } = require('../lib/errors');

const router = Router();
const publicDir = path.join(__dirname, '..', '..', 'public');

// Форми — звичайні файли; sendFile сам ставить Content-Type: text/html
const sendForm = (file) => (req, res) => {
  res.sendFile(file, { root: publicDir, etag: false, lastModified: false, acceptRanges: false });
};

router.route('/RegisterForm.html').get(sendForm('RegisterForm.html')).all(methodNotAllowed);
router.route('/SearchForm.html').get(sendForm('SearchForm.html')).all(methodNotAllowed);

module.exports = router;
