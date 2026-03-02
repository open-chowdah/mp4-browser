const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const port = Number(process.env.PORT || 8080);
const mediaRoot = process.env.MEDIA_ROOT || '/media';

app.use(express.static(path.join(__dirname, 'public')));

function walkForMp4(dir, out = [], relBase = dir) {
  let items = [];
  try {
    items = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }

  for (const item of items) {
    const full = path.join(dir, item.name);
    try {
      if (item.isSymbolicLink()) continue;
      if (item.isDirectory()) {
        walkForMp4(full, out, relBase);
      } else if (item.isFile() && item.name.toLowerCase().endsWith('.mp4')) {
        const stat = fs.statSync(full);
        out.push({
          name: item.name,
          path: path.relative(relBase, full),
          sizeBytes: stat.size,
          modifiedAt: stat.mtime.toISOString(),
        });
      }
    } catch {
      // Skip unreadable paths/files
    }
  }
  return out;
}

app.get('/api/files', (req, res) => {
  try {
    if (!fs.existsSync(mediaRoot)) {
      return res.status(404).json({ error: `MEDIA_ROOT not found: ${mediaRoot}` });
    }

    const query = (req.query.q || '').toString().trim().toLowerCase();
    const page = Math.max(Number(req.query.page || 1), 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize || 10), 1), 100);

    // By default show nothing until the user starts typing.
    if (!query) {
      return res.json({
        mediaRoot,
        query,
        count: 0,
        page,
        pageSize,
        totalPages: 0,
        files: [],
      });
    }

    const filtered = walkForMp4(mediaRoot)
      .filter((f) => {
        const nameLower = f.name.toLowerCase();
        const pathLower = f.path.toLowerCase();

        // Skip empty files and likely hidden/system artifacts.
        if (f.sizeBytes <= 0) return false;
        if (nameLower.startsWith('.') || nameLower.startsWith('$')) return false;
        if (pathLower.includes('/.') || pathLower.includes('/$')) return false;
        if (pathLower.includes('$recycle.bin')) return false;

        return nameLower.includes(query) || pathLower.includes(query);
      })
      .sort((a, b) => a.path.localeCompare(b.path));

    const count = filtered.length;
    const totalPages = Math.ceil(count / pageSize);
    const start = (page - 1) * pageSize;
    const files = filtered.slice(start, start + pageSize);

    res.json({
      mediaRoot,
      query,
      count,
      page,
      pageSize,
      totalPages,
      files,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/exists', (req, res) => {
  try {
    const name = (req.query.name || '').toString().trim().toLowerCase();
    if (!name) return res.status(400).json({ error: 'name query param is required' });

    if (!fs.existsSync(mediaRoot)) {
      return res.status(404).json({ error: `MEDIA_ROOT not found: ${mediaRoot}` });
    }

    const files = walkForMp4(mediaRoot);
    const matches = files.filter((f) => {
      const nameLower = f.name.toLowerCase();
      const pathLower = f.path.toLowerCase();
      if (f.sizeBytes <= 0) return false;
      if (nameLower.startsWith('.') || nameLower.startsWith('$')) return false;
      if (pathLower.includes('/.') || pathLower.includes('/$')) return false;
      if (pathLower.includes('$recycle.bin')) return false;

      return nameLower === name || pathLower === name || nameLower.includes(name) || pathLower.includes(name);
    });

    res.json({
      mediaRoot,
      search: name,
      exists: matches.length > 0,
      count: matches.length,
      matches,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`mp4-browser listening on http://localhost:${port}`);
  console.log(`Scanning root: ${mediaRoot}`);
});
