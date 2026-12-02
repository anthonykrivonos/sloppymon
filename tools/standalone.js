import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
// A static, self-contained edition that also works when a user opens a downloaded file.
export async function standalone(dir) {
  const [html, css, js, icon, notice, plates] = await Promise.all(
    ['index.html', 'app.css', 'app.js', 'fieldmark.svg', 'NOTICE.txt', 'event-plates.json'].map(
      (n) => readFile(path.join(dir, n), 'utf8'),
    ),
  );
  // dist/index.html was written by build.js with its words filled in from the catalogs.
  if (/__COPY_[A-Z_]+__/.test(html)) throw new Error('index.html still holds copy tokens');
  const page = html
    .replace(
      '</body>',
      () =>
        `<script type="application/json" id="ev-local-plates">${plates.replaceAll('<', '\\u003c')}</script></body>`,
    )
    .replace('</head>', `<!--\n${notice.replaceAll('--', '—')}\n-->\n</head>`)
    .replace('./fieldmark.svg', 'data:image/svg+xml,' + encodeURIComponent(icon))
    .replace(
      /<link\s+rel="stylesheet"\s+href="\.\/app\.css"\s*\/?>/i,
      () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`,
    )
    .replace(
      /<script\s+type="module"\s+src="\.\/app\.js"\s*>\s*<\/script>/i,
      () => `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`,
    );
  await writeFile(path.join(dir, 'Pokemon-Yellow.html'), page);
}
