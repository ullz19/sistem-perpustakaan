http = require("http");
const { Pool } = require("pg");

const port = 3000;

const pool = new Pool({
  host: process.env.PGHOST || "db",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "modul",
  password: process.env.PGPASSWORD || "contoh-saja-bukan-asli",
  database: process.env.PGDATABASE || "modul_db",
});

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function badgeClass(status) {
  if (status === "Tersedia") return "badge tersedia";
  if (status === "Dipinjam") return "badge dipinjam";
  return "badge lain";
}

function renderPage(buku, pesan) {
  const total = buku.length;
  const tersedia = buku.filter((b) => b.status === "Tersedia").length;
  const dipinjam = buku.filter((b) => b.status === "Dipinjam").length;
  const baris = buku
    .map(
      (b) =>
        `<tr><td>${escapeHtml(b.judul)}</td><td>${escapeHtml(
          b.penulis,
        )}</td><td><span class="${badgeClass(b.status)}">${escapeHtml(
          b.status,
        )}</span></td></tr>`,
    )
    .join("\n");
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Katalog Buku — Sistem Perpustakaan</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #f2f4f7; color: #1f2937; }
  header { background: #1e3a5f; color: #fff; padding: 28px 20px; }
  header .wrap, main { max-width: 900px; margin: 0 auto; }
  header h1 { margin: 0 0 6px; font-size: 28px; }
  header p { margin: 0; color: #cbd5e1; }
  main { padding: 20px; }
  .ringkasan { display: flex; gap: 12px; margin-bottom: 20px; }
  .kotak { flex: 1; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px; }
  .kotak .angka { font-size: 26px; font-weight: bold; }
  .kotak .label { color: #6b7280; font-size: 14px; }
  .kartu { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 18px; margin-bottom: 20px; }
  .kartu h2 { margin: 0 0 12px; font-size: 19px; }
  .kartu p.kecil { color: #6b7280; font-size: 14px; margin-top: 0; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e5e7eb; vertical-align: middle; }
  th { color: #6b7280; font-size: 13px; text-transform: uppercase; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 13px; }
  .badge.tersedia { background: #dcfce7; color: #166534; }
  .badge.dipinjam { background: #fef3c7; color: #92400e; }
  .badge.lain { background: #e5e7eb; color: #374151; }
  footer { text-align: center; color: #6b7280; font-size: 13px; padding: 0 20px 28px; }
</style>
</head>
<body>
<header><div class="wrap">
<h1>Sistem Perpustakaan</h1>
<p>Katalog buku perpustakaan</p>
</div></header>
<main>
${pesan ? `<p><strong>${escapeHtml(pesan)}</strong></p>` : ""}
<section class="ringkasan">
<div class="kotak"><div class="angka">${total}</div><div class="label">Total buku</div></div>
<div class="kotak"><div class="angka">${tersedia}</div><div class="label">Tersedia</div></div>
<div class="kotak"><div class="angka">${dipinjam}</div><div class="label">Dipinjam</div></div>
</section>
<section class="kartu">
<h2>Daftar Buku</h2>
<p class="kecil">Data di bawah ini adalah data demo</p>
<table>
<thead><tr><th>Judul</th><th>Penulis</th><th>Status</th></tr></thead>
<tbody>
${baris}
</tbody>
</table>
</section>
</main>
<footer>
<p>Image: modul-web:1.0 &mdash; Node.js 20-alpine &mdash; Port container: 3000.</p>
</footer>
</body>
</html>`;
}

function renderError(res, err) {
  res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
  res.end(`<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Katalog Buku — Sistem Perpustakaan</title>
<style>body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#f2f4f7;color:#1f2937}header{background:#1e3a5f;color:#fff;padding:28px 20px}main{max-width:900px;margin:0 auto;padding:20px}.kartu{background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:18px}</style>
</head>
<body>
<header><h1>Sistem Perpustakaan</h1><p>Katalog buku &mdash; versi terhubung database.</p></header>
<main><div class="kartu">
<h2>Database belum bisa dibaca</h2>
<p>${escapeHtml(err.message)}</p>
<p>Pastikan di laptop 1 sudah dijalankan <code>docker compose up -d</code> dan layanan <code>db</code> tertulis <code>(healthy)</code>, lalu refresh halaman ini.</p>
</div></main>
</body>
</html>`);
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({ status: "ok", app: "modul-web", version: "1.0.0" }),
      );
      return;
    }

    if (req.method === "GET" && (req.url === "/" || req.url.startsWith("/?"))) {
      const result = await pool.query(
        "SELECT id, judul, penulis, status FROM buku ORDER BY id",
      );
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(renderPage(result.rows, ""));
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Tidak ditemukan");
  } catch (err) {
    if (req.method === "GET" && req.url === "/") {
      renderError(res, err);
    } else {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Terjadi galat: " + err.message);
    }
  }
});

server.listen(port, () => {
  console.log(`modul-web berjalan di port ${port}`);
});
