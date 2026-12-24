// Builds app/ from source.html: bundles Tailwind and opens on sign-in / projects.
const fs = require('fs');
(async () => {
  fs.mkdirSync('app', { recursive: true });
  if (!fs.existsSync('app/tailwind.js')) {
    const res = await fetch('https://cdn.tailwindcss.com/3.4.17');
    if (!res.ok) throw new Error('Could not download Tailwind');
    fs.writeFileSync('app/tailwind.js', await res.text());
  }
  const html = fs.readFileSync('source.html', 'utf8')
    .replace('https://cdn.tailwindcss.com/3.4.17', 'tailwind.js')
    .replace(";$('newfile').click()}", '}') // show the empty project list with +
    .replace('</body></html>', () => "<script>$('go').click()</script></body></html>");
  fs.writeFileSync('app/index.html', html);
})();
