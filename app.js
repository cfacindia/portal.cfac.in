const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');

// Use environment variable so cPanel Production mode works correctly
const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  }).listen(process.env.PORT || 3000, (err) => {
    if (err) throw err;
    console.log('> CFAC Portal ready on port ' + (process.env.PORT || 3000) + ' (dev: ' + dev + ')');
  });
});