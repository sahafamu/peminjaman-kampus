/* Menu samping & bilah atas bergaya portal kampus (Hijau Emerald + Emas). Pemakaian: PKshell('admin' | 'mahasiswa'). */
(() => {
  'use strict';
  const NAV = {
    mahasiswa: {
      title: 'Mahasiswa',
      modul: 'Modul Peminjaman',
      items: [
        ['mahasiswa/', 'Dashboard', 'grid'],
        ['mahasiswa/ketersediaan.php', 'Cek ketersediaan', 'cal'],
        ['mahasiswa/pengajuan.php', 'Ajukan peminjaman', 'plus'],
        ['mahasiswa/barang.php', 'Barang tersedia', 'box'],
        ['mahasiswa/#riwayat', 'Status dan riwayat', 'clock']
      ]
    },
    admin: {
      title: 'Admin',
      modul: 'Modul Sarpras',
      home: '#ringkasan',
      items: [
        ['admin/#ringkasan', 'Ringkasan', 'grid'],
        ['admin/#persetujuan', 'Persetujuan', 'check'],
        ['admin/#jadwal', 'Jadwal tetap', 'book'],
        ['admin/#inventaris', 'Inventaris barang', 'box'],
        ['admin/#barang', 'Barang keluar dan kembali', 'swap'],
        ['admin/#laporan', 'Laporan', 'chart']
      ]
    }
  };

  /* lambang kampus sederhana bernuansa hijau & emas */
  const CREST = `<span class="brand__crest" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M12 2.5L4 6.2v5.4c0 5.1 3.4 8.6 8 9.9 4.6-1.3 8-4.8 8-9.9V6.2L12 2.5Z" stroke="#e59800" stroke-width="1.8" fill="#ffffff"/>
    <path d="M8.5 14.8V9.2l3.5-1.7 3.5 1.7v5.6" stroke="#15803d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12 7.5v7.3M9.5 14.8h5" stroke="#22b573" stroke-width="1.8" stroke-linecap="round"/>
  </svg></span>`;

  const initialsOf = (name) => {
    const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
    return (parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0] || 'U').slice(0, 2)).toUpperCase();
  };

  /* halaman yang dibuka lagi lewat tombol Back dari cache browser dimuat ulang */
  window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

  window.PKshell = (role) => {
    const cfg = NAV[role], side = document.getElementById('side'), esc = PK.esc, B = PK.BASE;
    const id = PK.USER.nim ? PK.USER.nim : PK.USER.username;
    const idLabel = PK.USER.nim ? 'NIM ' + PK.USER.nim : PK.USER.username;
    const ini = initialsOf(PK.USER.nama);

    side.innerHTML = `<a class="brand" href="${B}" style="text-decoration:none">${CREST}<span class="brand__txt"><b>Peminjaman Kampus</b><span>Sarpras &amp; Inventaris</span></span></a>
      <div class="side__profile">
        <div class="side__avatar" aria-hidden="true">${esc(ini)}</div>
        <div class="side__mod">${esc(cfg.modul)}</div>
        <div class="side__role">${esc(cfg.title)}</div>
        <div class="side__div">Menu</div>
      </div>
      <nav aria-label="Menu utama"><ul>${cfg.items.map(([href, label, ic]) => `<li><a href="${B + href}" data-nav>${PK.icon(ic)}<span>${label}</span>${href.endsWith('#persetujuan') ? '<span class="count" id="nav-count" hidden></span>' : ''}</a></li>`).join('')}</ul></nav>
      <div class="side__foot"><div class="who"><b>${esc(PK.USER.nama)}</b><span>${esc(cfg.title)} · ${esc(idLabel)}</span></div>
        <a href="${B}">Beranda</a>
        <form method="post" action="${B}auth/logout.php"><input type="hidden" name="csrf" value="${esc(PK.CSRF || '')}"><button class="linkish" type="submit">Keluar</button></form></div>`;

    /* Sisipkan bilah atas ala portal Cyber Campus & footer di dalam area konten utama */
    const main = document.getElementById('isi');
    if (main && !main.querySelector('.topbar')) {
      const topbar = document.createElement('div');
      topbar.className = 'topbar';
      topbar.innerHTML = `<div class="topbar__l">
          <span class="topbar__title">Portal Peminjaman Kampus</span>
          <span class="topbar__ver">Online</span>
        </div>
        <div class="topbar__r">
          <div class="topbar__who">
            <b>${esc(PK.USER.nama)}</b>
            <span>(${esc(cfg.title)}) ${esc(id)}</span>
          </div>
          <div class="topbar__av" aria-hidden="true">${esc(ini)}</div>
        </div>`;
      main.prepend(topbar);
    }
    if (main && !main.querySelector('.app__foot')) {
      const foot = document.createElement('footer');
      foot.className = 'app__foot';
      foot.textContent = '© ' + new Date().getFullYear() + ' | Sistem Peminjaman Ruang & Barang Kampus — Sarpras';
      main.appendChild(foot);
    }

    const scrim = document.createElement('div'); scrim.className = 'scrim'; document.body.appendChild(scrim);
    const btn = document.getElementById('menu-btn');
    const set = (o) => { side.toggleAttribute('data-open', o); scrim.toggleAttribute('data-open', o); if (btn) btn.setAttribute('aria-expanded', String(o)); };
    if (btn) btn.addEventListener('click', () => set(!side.hasAttribute('data-open')));
    scrim.addEventListener('click', () => set(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    side.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });

    const norm = (p) => p.replace(/index\.php$/, '');
    const mark = () => {
      const here = norm(location.pathname), hash = location.hash || cfg.home || '';
      const links = [...side.querySelectorAll('[data-nav]')];
      links.forEach((a) => a.removeAttribute('aria-current'));
      const same = links.filter((a) => norm(new URL(a.href).pathname) === here);
      const best = same.find((a) => new URL(a.href).hash === hash) || same.find((a) => !new URL(a.href).hash);
      if (best) best.setAttribute('aria-current', 'page');
    };
    mark(); window.addEventListener('hashchange', mark);
    window.PKnavCount = () => {
      const c = document.getElementById('nav-count'); if (!c) return;
      const nRoom = (PK.store.bookings || []).filter((b) => b.status === 'diajukan').length;
      const nItem = (PK.store.loans || []).filter((l) => l.status === 'diajukan').length;
      const n = nRoom + nItem;
      c.textContent = n; c.hidden = !n;
    };
    window.PKnavCount();
  };
})();
