// HTML-сторінки з результатом для тих, хто надіслав форму з браузера.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// Назву й опис вводить користувач: без екранування в них можна
// було б передати <script> (XSS)
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => ENTITIES[char]);

// body — уже готовий HTML
function page(title, body) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
</head>
<body>
  <h2>${escapeHtml(title)}</h2>
  ${body}
  <p><a href="/RegisterForm.html">Реєстрація речі</a> | <a href="/SearchForm.html">Пошук речі</a></p>
</body>
</html>
`;
}

const messagePage = (title, message) => page(title, `<p>${escapeHtml(message)}</p>`);

// Рядок «Фото» є лише тоді, коли в item є поле photo_url
function itemPage(title, item) {
  let photo = '';
  if (item.photo_url) {
    const url = escapeHtml(item.photo_url);
    photo = `<dt>Фото</dt><dd><a href="${url}">${url}</a></dd>`;
  } else if (item.photo_url === null) {
    photo = '<dt>Фото</dt><dd>не завантажене</dd>';
  }

  return page(title, `<dl>
    <dt>Ідентифікатор</dt><dd>${item.id}</dd>
    <dt>Назва</dt><dd>${escapeHtml(item.inventory_name)}</dd>
    <dt>Опис</dt><dd>${escapeHtml(item.description) || '—'}</dd>
    ${photo}
  </dl>`);
}

module.exports = { messagePage, itemPage };
