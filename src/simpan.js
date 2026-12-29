// Penyimpanan di D1: tabel "simpan" untuk nilai tunggal, "pesanan" dan "iklan" untuk data harian, "catatan" untuk transaksi yang ditulis sendiri.
let siap = false;

export async function siapkan(db) {
  if (siap) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS simpan (k TEXT PRIMARY KEY, v TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS pesanan (sn TEXT PRIMARY KEY, tgl TEXT NOT NULL, status TEXT NOT NULL, barang TEXT NOT NULL, bersih REAL, cek INTEGER NOT NULL DEFAULT 0, cekStatus TEXT)'),
    db.prepare('CREATE INDEX IF NOT EXISTS pesananTgl ON pesanan (tgl)'),
    db.prepare('CREATE TABLE IF NOT EXISTS iklan (tgl TEXT PRIMARY KEY, biaya REAL, dilihat INTEGER, klik INTEGER, pesanan INTEGER, omzet REAL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS catatan (id INTEGER PRIMARY KEY, tgl TEXT NOT NULL, kategori TEXT NOT NULL, ket TEXT NOT NULL, jumlah INTEGER NOT NULL)'),
    // Permintaan retur dan mutasi saldo penjual. Nama pembeli sengaja tidak disimpan.
    db.prepare('CREATE TABLE IF NOT EXISTS retur (rsn TEXT PRIMARY KEY, sn TEXT NOT NULL, tgl TEXT NOT NULL, status TEXT NOT NULL, alasan TEXT, dana REAL, solusi INTEGER, batas INTEGER, diubah INTEGER NOT NULL, barang TEXT)'),
    db.prepare('CREATE TABLE IF NOT EXISTS mutasi (id TEXT PRIMARY KEY, tgl TEXT NOT NULL, waktu INTEGER NOT NULL, jenis TEXT NOT NULL, ket TEXT NOT NULL, jumlah REAL NOT NULL, sn TEXT NOT NULL, saldo REAL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS mutasiTgl ON mutasi (tgl)'),
    db.prepare('CREATE INDEX IF NOT EXISTS mutasiSn ON mutasi (sn)')
  ]);
  // Kolom yang ditambahkan belakangan.
  for (const [tabel, kolom] of [['pesanan', 'kode TEXT'], ['pesanan', 'rinci TEXT'], ['catatan', 'barang TEXT'], ['catatan', 'pcs INTEGER']]) {
    const ada = (await db.prepare(`PRAGMA table_info(${tabel})`).all()).results.some((k) => k.name === kolom.split(' ')[0]);
    if (!ada) await db.prepare(`ALTER TABLE ${tabel} ADD COLUMN ${kolom}`).run().catch((e) => { if (!/duplicate column/i.test(e.message)) throw e; });
  }
  // Pesanan lama hanya berisi dua produk ini. Kode produk lain terisi saat pesanannya ditarik.
  await db.prepare(`UPDATE pesanan SET kode = '|' || CASE WHEN barang LIKE '%"sku":"PH-01%' THEN 'PH-01|' ELSE '' END || CASE WHEN barang LIKE '%"sku":"KC-%' THEN 'KC-|' ELSE '' END WHERE kode IS NULL`).run();
  siap = true;
}

export async function ambil(db, ...kunci) {
  const r = await db.prepare('SELECT k, v FROM simpan WHERE k IN (' + kunci.map(() => '?').join(',') + ')').bind(...kunci).all();
  return Object.fromEntries(r.results.map((b) => [b.k, JSON.parse(b.v)]));
}

export async function taruh(db, isi) {
  await db.batch(Object.entries(isi).map(([k, v]) =>
    db.prepare('INSERT INTO simpan (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v').bind(k, JSON.stringify(v))));
}

// Kunci supaya dua penarikan (jadwal dan tombol) tidak berjalan bersamaan. Lepas sendiri setelah 2 menit.
export async function kunci(db) {
  const kini = Date.now();
  const r = await db.prepare('INSERT INTO simpan (k, v) VALUES (\'kunci\', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v WHERE CAST(simpan.v AS INTEGER) < ?')
    .bind(String(kini + 120000), kini).run();
  return r.meta.changes > 0;
}

export const lepas = (db) => db.prepare('UPDATE simpan SET v = \'0\' WHERE k = \'kunci\'').run();
