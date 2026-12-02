(() => {
  'use strict';
  PKshell('mahasiswa');
  const { fm, esc, iso, addDays, DAYS, ROOMS, MIN0, MIN1 } = PK;
  const $ = (s) => document.querySelector(s);
  const mineRooms = () => (PK.store.bookings || []).filter((b) => b.mine);
  const mineLoans = () => (PK.store.loans || []).filter((l) => l.mine);
  const after = (b) => b.date > PK.todayISO || (b.date === PK.todayISO && b.e > new Date().getHours() * 60 + new Date().getMinutes());
  const loanAfter = (l) => {
    if (l.end) { const dt = PK.parseDT(l.end); return dt ? dt.getTime() > Date.now() : true; }
    return (l.date || '') >= PK.todayISO;
  };
  const ACTIVE_ROOM = ['diajukan', 'disetujui', 'berjalan'];
  const ACTIVE_LOAN = ['diajukan', 'disetujui', 'keluar'];

  function stats() {
    const mr = mineRooms(), ml = mineLoans();
    const pendingCount = mr.filter((b) => b.status === 'diajukan').length + ml.filter((l) => l.status === 'diajukan').length;
    const approvedCount = mr.filter((b) => b.status === 'disetujui' && after(b)).length + ml.filter((l) => ['disetujui', 'keluar'].includes(l.status)).length;
    const doneCount = mr.filter((b) => b.status === 'selesai').length + ml.filter((l) => l.status === 'kembali').length;
    const activeItems = ml.filter((l) => ['disetujui', 'keluar'].includes(l.status)).reduce((a, l) => a + l.qty, 0);
    $('#stats').innerHTML = [
      ['Menunggu persetujuan', pendingCount, ''],
      ['Disetujui / aktif', approvedCount, 'stat--open'],
      ['Selesai / dikembalikan', doneCount, ''],
      ['Unit barang dipinjam', activeItems, ''],
    ].map(([l, v, c]) => `<div class="well stat ${c}"><b>${v}</b><span>${l}</span></div>`).join('');
  }

  function next() {
    const upcoming = [];
    mineRooms().filter((b) => ['disetujui', 'berjalan'].includes(b.status) && after(b)).forEach((b) => {
      upcoming.push({
        sort: b.date + ' ' + PK.pad(Math.floor(b.s / 60)) + ':' + PK.pad(b.s % 60),
        title: PK.roomOf(b.room).name,
        sub: b.title,
        when: PK.when(b),
        badge: PK.tag(b.status),
        kind: 'Ruang',
      });
    });
    mineLoans().filter((l) => ['disetujui', 'keluar'].includes(l.status) && loanAfter(l)).forEach((l) => {
      upcoming.push({
        sort: l.start || (l.date + ' 00:00:00'),
        title: PK.itemOf(l.item).name + ' (' + l.qty + ' unit)',
        sub: l.keperluan || 'Peminjaman barang',
        when: PK.whenLoan(l),
        badge: PK.loanTag(l.status),
        kind: 'Barang',
      });
    });
    upcoming.sort((a, b) => a.sort.localeCompare(b.sort));
    const u = upcoming[0];
    $('#next').innerHTML = u
      ? `<p class="stat" style="padding:0"><b style="font-size:var(--text-3xl)">${esc(u.title)}</b></p><p style="margin-top:var(--space-xs)"><strong style="color:var(--color-ink)">${esc(u.sub)}</strong></p><p class="num" style="margin-top:var(--space-2xs)">${esc(u.when)}</p><p style="margin-top:var(--space-sm);display:flex;gap:var(--space-xs);align-items:center"><span class="tag">${u.kind}</span>${u.badge}</p>`
      : `<div class="empty"><p>Belum ada peminjaman yang disetujui.</p><div class="acts"><a class="btn" href="pengajuan.php">Pinjam Ruang</a><a class="btn" href="barang.php">Pinjam Barang</a></div></div>`;
  }

  function now() {
    const n = new Date(); let d = new Date(n.getFullYear(), n.getMonth(), n.getDate()), m = n.getHours() * 60 + n.getMinutes(), lab = 'Pukul ' + fm(m);
    let dow = PK.dowOf(d);
    if (dow === 6 || m >= MIN1) { do { d = addDays(d, 1); dow = PK.dowOf(d); } while (dow === 6); m = MIN0; lab = DAYS[dow] + ' ' + fm(MIN0); }
    else if (m < MIN0) { m = MIN0; lab = 'Buka ' + fm(MIN0); }
    $('#now-when').textContent = lab;
    $('#now').innerHTML = ROOMS.map((r) => {
      const its = PK.itemsFor(r.id, iso(d), dow, false), cur = its.find((i) => m >= i.s && m < i.e);
      const txt = cur ? `<span class="tag tag--out">${cur.kind === 'kuliah' ? 'Kuliah' : 'Dipinjam'} sampai ${fm(cur.e)}</span>` : `<span class="tag tag--in">Kosong sampai ${fm((its.find((i) => i.s > m) || { s: MIN1 }).s)}</span>`;
      return `<li><b>${esc(r.name)}</b>${txt}</li>`;
    }).join('');
  }

  const q = new URLSearchParams(location.search);
  let filter = q.get('status') || 'semua';
  let jenisFilter = q.get('jenis') || 'semua';

  function borrowerMeta(l) {
    const parts = [];
    if (l.by) parts.push(l.by);
    if (l.nim) parts.push('NIM ' + l.nim);
    if (l.prodi) parts.push(l.prodi);
    if (l.no_wa) parts.push('WA ' + l.no_wa);
    return parts.join(' · ');
  }

  function rows() {
    const roomMatch = {
      semua: () => true,
      aktif: (b) => ACTIVE_ROOM.includes(b.status),
      selesai: (b) => b.status === 'selesai',
      lain: (b) => ['ditolak', 'dibatalkan', 'terlambat'].includes(b.status),
    }[filter] || (() => true);

    const loanMatch = {
      semua: () => true,
      aktif: (l) => ACTIVE_LOAN.includes(l.status),
      selesai: (l) => l.status === 'kembali',
      lain: (l) => ['ditolak', 'dibatalkan'].includes(l.status),
    }[filter] || (() => true);

    const combined = [];
    if (jenisFilter === 'semua' || jenisFilter === 'ruang') {
      mineRooms().filter(roomMatch).forEach((b) => {
        combined.push({
          sort: b.date + ' ' + PK.pad(Math.floor(b.s / 60)) + ':' + PK.pad(b.s % 60),
          html: `<tr>
            <td><b>${esc(PK.roomOf(b.room).name)}</b><small>Peminjaman Ruang</small></td>
            <td class="num">${esc(PK.when(b))}</td>
            <td>${esc(b.title)}${b.letter ? `<small><a href="${PK.letterURL(b)}" target="_blank" rel="noopener">Surat: ${esc(b.letter)}</a></small>` : ''}</td>
            <td>${PK.tag(b.status)}</td>
            <td class="act">${['diajukan', 'disetujui'].includes(b.status) && after(b) ? `<button class="btn btn--sm" type="button" data-cancel="${b.id}">Batalkan</button>` : ''}</td>
          </tr>`,
        });
      });
    }
    if (jenisFilter === 'semua' || jenisFilter === 'barang') {
      mineLoans().filter(loanMatch).forEach((l) => {
        const meta = borrowerMeta(l);
        combined.push({
          sort: l.start || (l.date + ' 00:00:00'),
          html: `<tr>
            <td><b>${esc(PK.itemOf(l.item).name)}</b><small>Barang · ${l.qty} unit</small></td>
            <td class="num">${esc(PK.whenLoan(l))}</td>
            <td>${esc(l.keperluan || 'Peminjaman barang')}${meta ? `<small>${esc(meta)}</small>` : ''}${l.letter ? `<small><a href="${PK.letterURL(l, false, 'barang')}" target="_blank" rel="noopener">Surat: ${esc(l.letter)}</a></small>` : ''}</td>
            <td>${PK.loanTag(l.status)}</td>
            <td class="act">${['diajukan', 'disetujui'].includes(l.status) ? `<button class="btn btn--sm" type="button" data-cancel-loan="${l.id}">Batalkan</button>` : ''}</td>
          </tr>`,
        });
      });
    }

    combined.sort((a, b) => b.sort.localeCompare(a.sort));
    $('#rows').innerHTML = combined.length
      ? combined.map((c) => c.html).join('')
      : `<tr><td colspan="5"><div class="empty"><p>Tidak ada pengajuan di filter ini.</p><div class="acts"><a class="btn" href="pengajuan.php">Pinjam Ruang</a><a class="btn" href="barang.php">Pinjam Barang</a></div></div></td></tr>`;
  }

  const all = () => { stats(); next(); now(); rows(); window.PKnavCount && PKnavCount(); };
  document.getElementById('f-' + filter) && (document.getElementById('f-' + filter).checked = true);
  document.getElementById('jf-' + jenisFilter) && (document.getElementById('jf-' + jenisFilter).checked = true);

  const syncQuery = () => history.replaceState(null, '', `?jenis=${jenisFilter}&status=${filter}` + location.hash);
  $('#filter').addEventListener('change', (e) => { filter = e.target.value; syncQuery(); rows(); });
  $('#jenis-filter').addEventListener('change', (e) => { jenisFilter = e.target.value; syncQuery(); rows(); });

  $('#rows').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cancel]');
    if (b) {
      const bk = PK.store.bookings.find((x) => x.id === b.dataset.cancel);
      if (!bk || !confirm('Batalkan peminjaman ' + PK.roomOf(bk.room).name + ' pada ' + PK.when(bk) + '?')) return;
      const r = await PK.busy(b, () => PK.api('batal', { id: bk.id }));
      if (!r) return;
      all();
      const k = $('#kabar'); k.textContent = r.pesan; k.classList.toggle('is-err', !r.ok);
      return;
    }
    const bl = e.target.closest('[data-cancel-loan]');
    if (bl) {
      const ln = (PK.store.loans || []).find((x) => x.id === bl.dataset.cancelLoan);
      if (!ln || !confirm('Batalkan pengajuan ' + ln.qty + ' ' + PK.itemOf(ln.item).name + '?')) return;
      const r = await PK.busy(bl, () => PK.api('batal_barang', { id: ln.id }));
      if (!r) return;
      all();
      const k = $('#kabar'); k.textContent = r.pesan; k.classList.toggle('is-err', !r.ok);
    }
  });
  all();
})();
