<?php
declare(strict_types=1);
require __DIR__ . '/../app/bootstrap.php';
$user = require_role('mahasiswa');
?>
<!doctype html>
<html lang="id">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Daftar Barang Tersedia</title>
  <meta name="description"
    content="Katalog barang inventaris kampus yang tersedia beserta spesifikasi, stok, status ketersediaan, dan pengajuan peminjaman online.">
  <link
    href="https://fonts.googleapis.com/css2?family=Epilogue:wght@400;600;700&family=IBM+Plex+Mono:wght@400&display=swap"
    rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/app.css">
</head>

<body>
  <div class="app">
    <aside class="side" id="side" aria-label="Navigasi"></aside>
    <main class="main" id="isi">
      <header class="top">
        <div class="top__l">
          <button class="btn btn--icon menu-btn" type="button" id="menu-btn" aria-label="Buka menu"
            aria-expanded="false"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg></button>
          <div>
            <h1>Barang tersedia</h1>
            <p>Pilih barang inventaris yang tersedia lalu ajukan peminjaman langsung secara online.</p>
          </div>
        </div>
        <a class="btn btn--primary" href="pengajuan.php?jenis=barang">Ajukan Peminjaman</a>
      </header>

      <div class="stats" id="brg-stats"></div>

      <section class="well panel" aria-labelledby="brg-h">
        <div class="panel__head">
          <h2 id="brg-h">Katalog barang inventaris</h2><span class="note" id="brg-n"></span>
        </div>
        <div class="toolbar">
          <div class="field grow">
            <label class="visually-hidden" for="brg-cari">Cari barang</label>
            <input type="search" id="brg-cari" placeholder="Cari nama atau spesifikasi barang">
          </div>
          <fieldset class="seg" id="brg-filter">
            <legend class="visually-hidden">Filter ketersediaan</legend>
            <input type="radio" name="brg-f" id="bf-tersedia" value="tersedia" checked><label for="bf-tersedia">Tersedia</label>
            <input type="radio" name="brg-f" id="bf-semua" value="semua"><label for="bf-semua">Semua barang</label>
          </fieldset>
        </div>
        <div class="tablewrap" tabindex="0" role="region"
          aria-label="Tabel katalog barang, geser ke samping bila layar sempit">
          <table>
            <thead>
              <tr>
                <th>Barang &amp; Spesifikasi</th>
                <th class="act">Stok Tersedia</th>
                <th>Status</th>
                <th class="act"><span class="visually-hidden">Aksi</span></th>
              </tr>
            </thead>
            <tbody id="rows"></tbody>
          </table>
        </div>
      </section>
    </main>
  </div>

  <?= boot_script($user) ?>
  <script src="../assets/js/data.js"></script>
  <script src="../assets/js/shell.js"></script>
  <script src="../assets/js/pages/barang.js"></script>
</body>

</html>
