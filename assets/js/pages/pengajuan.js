(() => {
  'use strict';
  PKshell('mahasiswa');
  const { MIN0, MIN1, ROOMS, USER, fm, esc, parseISO, iso, addDays, fmtDate, todayISO } = PK;
  const $ = (s) => document.querySelector(s);
  const toMin = (v) => { if (!/^\d{2}:\d{2}$/.test(v || '')) return null; const [h, m] = v.split(':').map(Number); return h * 60 + m; };
  const firstOpen = () => { let d = parseISO(todayISO); while (d.getDay() === 0) d = addDays(d, 1); return iso(d); };
  const q = new URLSearchParams(location.search);

  let mode = (q.get('barang_id') || q.get('jenis') === 'barang') ? 'barang' : 'ruang';

  /* ==================== MODE SWITCH ==================== */
  function setMode(nextMode, keepQuery = false) {
    mode = nextMode === 'barang' ? 'barang' : 'ruang';
    $('#m-ruang').checked = mode === 'ruang';
    $('#m-barang').checked = mode === 'barang';
    $('#done').hidden = true;
    $('#form').hidden = mode !== 'ruang';
    $('#form-barang').hidden = mode !== 'barang';
    $('#panel-ruang').hidden = mode !== 'ruang';
    $('#panel-barang').hidden = mode !== 'barang';
    $('#f-h').textContent = mode === 'barang' ? 'Data peminjaman barang' : 'Data peminjaman ruang';
    $('#page-sub').textContent = mode === 'barang'
      ? 'Isi data peminjam, pilih barang dan jumlah unit. Ketersediaan stok dicek langsung.'
      : 'Pilih ruang dan waktu. Bentrok dengan jadwal kuliah langsung diberi tahu.';
    const hdr = $('#hdr-link');
    hdr.href = mode === 'barang' ? 'barang.php' : 'ketersediaan.php';
    hdr.textContent = mode === 'barang' ? 'Lihat daftar barang' : 'Lihat kalender';
    if (!keepQuery) {
      const nextUrl = mode === 'barang' ? '?jenis=barang' : location.pathname;
      history.replaceState(null, '', nextUrl);
    }
    if (mode === 'barang') checkBarang();
    else checkRoom();
  }

  $('#mode-seg').addEventListener('change', (e) => setMode(e.target.value));

  /* ==================== FORM RUANG ==================== */
  $('#f-ruang').innerHTML = ROOMS.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
  $('#f-tgl').min = todayISO;

  const resetRoom = () => {
    $('#f-ruang').value = ROOMS.some((r) => r.id === q.get('ruang')) ? q.get('ruang') : (ROOMS[0] ? ROOMS[0].id : 'r101');
    $('#f-tgl').value = q.get('tanggal') || firstOpen();
    $('#f-mulai').value = q.get('mulai') || '09:00';
    $('#f-selesai').value = q.get('selesai') || '10:40';
    $('#f-perlu').value = '';
    $('#f-file').value = '';
    $('#f-err').textContent = '';
  };

  function readRoom() {
    return {
      room: $('#f-ruang').value,
      date: $('#f-tgl').value,
      s: toMin($('#f-mulai').value),
      e: toMin($('#f-selesai').value),
    };
  }
  function problemRoom(v) {
    if (!v.date) return 'Pilih tanggal.';
    if (v.date < todayISO) return 'Tanggal itu sudah lewat.';
    if (parseISO(v.date).getDay() === 0) return 'Kampus tidak melayani peminjaman hari Minggu.';
    if (v.s == null || v.e == null) return 'Isi jam mulai dan jam selesai.';
    if (v.s < MIN0 || v.e > MIN1) return 'Peminjaman hanya bisa antara ' + fm(MIN0) + ' dan ' + fm(MIN1) + '.';
    if (v.e <= v.s) return 'Jam selesai harus sesudah jam mulai.';
    return null;
  }

  let roomBlocked = true;
  function checkRoom() {
    const v = readRoom(), w = $('#warn'), room = PK.roomOf(v.room);
    $('#f-surat').hidden = $('#f-file-box').hidden = !PK.needsLetter(room);
    const bad = problemRoom(v);
    w.removeAttribute('data-ok'); w.removeAttribute('data-idle');
    let hit = [];
    if (bad) { w.textContent = bad; roomBlocked = true; }
    else {
      hit = PK.blockers(v.room, v.date, v.s, v.e);
      if (hit.length) {
        roomBlocked = true;
        w.textContent = hit.map((h) => (h.kind === 'kuliah' ? 'Bentrok dengan jadwal kuliah: ' : 'Bentrok dengan peminjaman yang sudah disetujui: ') + h.title + ', ' + fm(h.s) + ' sampai ' + fm(h.e) + '.').join(' ');
      } else {
        roomBlocked = false;
        w.setAttribute('data-ok', '');
        w.textContent = 'Tidak bentrok. ' + room.name + ' kosong pada ' + fm(v.s) + ' sampai ' + fm(v.e) + '.';
      }
    }
    $('#f-kirim').setAttribute('aria-disabled', String(roomBlocked));
    $('#f-kirim').classList.toggle('is-blocked', roomBlocked);
    [$('#f-mulai'), $('#f-selesai')].forEach((i) => (hit.length || (bad && v.s != null && v.e != null && v.e <= v.s)) ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'));
    renderDay(v, hit.length > 0 || !!bad);
    return { v, bad, hit };
  }
  function renderDay(v, isBad) {
    const room = PK.roomOf(v.room);
    $('#j-sub').textContent = room.name + (v.date ? ', ' + fmtDate(parseISO(v.date), { weekday: 'long', day: 'numeric', month: 'short' }) : '');
    if (!v.date) { $('#jadwal').innerHTML = ''; return; }
    const its = PK.itemsFor(v.room, v.date, PK.dowOf(parseISO(v.date)));
    const rows = its.map((i) => ({ s: i.s, html: `<li><div><b>${esc(i.title)}</b><small class="fig">${fm(i.s)}-${fm(i.e)}</small></div>${i.kind === 'kuliah' ? '<span class="tag">Kuliah tetap</span>' : i.kind === 'pinjam' ? '<span class="tag tag--in">Dipinjam</span>' : '<span class="tag tag--out">Diajukan</span>'}</li>` }));
    if (v.s != null && v.e != null && v.e > v.s) rows.push({ s: v.s, html: `<li class="mine${isBad ? ' is-bad' : ''}"><div><b>Pilihanmu</b><small class="fig">${fm(v.s)}-${fm(v.e)}</small></div><span class="tag ${isBad ? 'tag--late' : 'tag--on'}">${isBad ? 'Bentrok' : 'Aman'}</span></li>` });
    rows.sort((a, b) => a.s - b.s);
    $('#jadwal').innerHTML = rows.length ? rows.map((r) => r.html).join('') : '<li><div class="note">Belum ada jadwal pada hari ini. Semua jam kosong.</div></li>';
  }

  ['f-ruang', 'f-tgl', 'f-mulai', 'f-selesai'].forEach((id) => { $('#' + id).addEventListener('input', checkRoom); $('#' + id).addEventListener('change', checkRoom); });
  $('#f-reset').addEventListener('click', () => setTimeout(() => { resetRoom(); checkRoom(); }, 0));

  $('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { v, bad, hit } = checkRoom(), perlu = $('#f-perlu'), err = $('#f-err');
    err.textContent = ''; perlu.removeAttribute('aria-invalid'); $('#f-file').removeAttribute('aria-invalid');
    if (bad) return (err.textContent = bad);
    if (hit.length) { err.textContent = 'Pengajuan tidak bisa dikirim selama masih bentrok. Ubah jam atau ruang.'; $('#f-mulai').focus(); return; }
    if (!perlu.value.trim()) { perlu.setAttribute('aria-invalid', 'true'); err.textContent = 'Tulis keperluan peminjaman.'; perlu.focus(); return; }
    const file = $('#f-file').files[0], lerr = PK.checkLetter(PK.roomOf(v.room), file);
    if (lerr) { $('#f-file').setAttribute('aria-invalid', 'true'); err.textContent = lerr; $('#f-file').focus(); return; }
    const withLetter = file && PK.needsLetter(PK.roomOf(v.room));
    const r = await PK.busy($('#f-kirim'), () => PK.api('ajukan', { room: v.room, date: v.date, s: v.s, e: v.e, title: perlu.value.trim() }, withLetter ? file : null));
    if (!r) return;
    if (!r.ok) { err.textContent = r.pesan; checkRoom(); return; }
    $('#form').hidden = true; $('#done').hidden = false;
    $('#done-msg').textContent = PK.roomOf(v.room).name + ', ' + fmtDate(parseISO(v.date), { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + fm(v.s) + ' sampai ' + fm(v.e) + '. Admin akan memeriksanya. Statusnya bisa kamu lihat di Dashboard.';
    $('#done h2').setAttribute('tabindex', '-1'); $('#done h2').focus();
    renderDay(v, false);
  });

  /* ==================== FORM BARANG ==================== */
  function fillItemOptions(selectedId) {
    const items = PK.store.items || [];
    $('#b-item').innerHTML = items.map((i) => {
      const av = PK.avail(i.id);
      return `<option value="${esc(i.id)}"${av < 1 ? ' disabled' : ''}>${esc(i.name)} (${av > 0 ? av + ' tersedia' : 'Habis'})</option>`;
    }).join('');
    const pref = selectedId || q.get('barang_id');
    if (pref && items.some((i) => i.id === String(pref) && PK.avail(i.id) > 0)) {
      $('#b-item').value = String(pref);
    } else {
      const firstAvail = items.find((i) => PK.avail(i.id) > 0) || items[0];
      if (firstAvail) $('#b-item').value = firstAvail.id;
    }
  }

  $('#b-tgl-mulai').min = todayISO;
  $('#b-tgl-selesai').min = todayISO;

  function resetBarang(keepItem = false) {
    const curItem = keepItem ? $('#b-item').value : q.get('barang_id');
    fillItemOptions(curItem);
    $('#b-nama').value = USER.nama || '';
    $('#b-nim').value = USER.nim || '';
    $('#b-prodi').value = '';
    $('#b-wa').value = '';
    $('#b-qty').value = '1';
    const d = firstOpen();
    $('#b-tgl-mulai').value = d;
    $('#b-jam-mulai').value = '09:00';
    $('#b-tgl-selesai').value = d;
    $('#b-jam-selesai').value = '15:00';
    $('#b-perlu').value = '';
    $('#b-file').value = '';
    $('#b-err').textContent = '';
    $('#form-barang').querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  }

  function readBarang() {
    const itemId = $('#b-item').value;
    const qty = Number($('#b-qty').value);
    const tglMulai = $('#b-tgl-mulai').value;
    const jamMulai = $('#b-jam-mulai').value;
    const tglSelesai = $('#b-tgl-selesai').value;
    const jamSelesai = $('#b-jam-selesai').value;
    return {
      itemId,
      item: PK.itemOf(itemId),
      avail: PK.avail(itemId),
      qty,
      tglMulai,
      jamMulai,
      tglSelesai,
      jamSelesai,
      waktuMulai: tglMulai && jamMulai ? `${tglMulai} ${jamMulai}` : '',
      waktuSelesai: tglSelesai && jamSelesai ? `${tglSelesai} ${jamSelesai}` : '',
    };
  }

  function problemBarang(v) {
    if (!v.itemId || !PK.store.items.some((i) => i.id === v.itemId)) return 'Pilih barang yang akan dipinjam.';
    if (v.avail < 1) return 'Stok ' + v.item.name + ' sedang habis.';
    if (!Number.isInteger(v.qty) || v.qty < 1) return 'Jumlah unit minimal 1.';
    if (v.qty > v.avail) return 'Jumlah melebihi stok tersedia (' + v.avail + ' unit untuk ' + v.item.name + ').';
    if (!v.tglMulai || !v.jamMulai) return 'Isi tanggal dan jam pinjam.';
    if (!v.tglSelesai || !v.jamSelesai) return 'Isi tanggal dan jam kembali.';
    if (v.tglMulai < todayISO) return 'Tanggal pinjam sudah lewat.';
    if (parseISO(v.tglMulai).getDay() === 0) return 'Kampus tidak melayani peminjaman hari Minggu.';
    const startDt = PK.parseDT(v.waktuMulai), endDt = PK.parseDT(v.waktuSelesai);
    if (!startDt || !endDt) return 'Format tanggal atau jam tidak valid.';
    if (v.tglMulai === todayISO && startDt.getTime() < Date.now() - 60000) return 'Jam pinjam hari ini sudah lewat. Pilih jam lain.';
    if (endDt.getTime() <= startDt.getTime()) return 'Waktu kembali harus sesudah waktu pinjam.';
    return null;
  }

  function renderBarangPanel(v) {
    const it = v.item;
    $('#bi-sub').textContent = it ? it.name : '';
    if (!it) {
      $('#barang-detail').innerHTML = '<div class="empty"><p>Pilih barang untuk melihat detail.</p></div>';
      $('#barang-loans').innerHTML = '';
      return;
    }
    const ok = v.avail > 0;
    $('#barang-detail').innerHTML = `
      <div style="display:grid;gap:var(--space-xs)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-sm)">
          <b style="color:var(--color-ink);font-size:var(--text-lg)">${esc(it.name)}</b>
          ${ok ? `<span class="tag tag--in">${v.avail} / ${it.total} tersedia</span>` : '<span class="tag tag--out">Habis</span>'}
        </div>
        ${it.desc ? `<p class="note">${esc(it.desc)}</p>` : ''}
        <p class="note">Sedang dipinjam: <b class="num">${it.out}</b> unit${it.pending ? ` · Menunggu persetujuan: <b class="num">${it.pending}</b> unit` : ''}.</p>
      </div>`;

    const related = (PK.store.loans || []).filter((l) => l.item === it.id && ['diajukan', 'disetujui', 'keluar'].includes(l.status));
    $('#barang-loans').innerHTML = related.length
      ? related.map((l) => `<li>
          <div>
            <b>${l.qty} unit${l.mine && l.keperluan ? ' · ' + esc(l.keperluan) : ''}</b>
            <small class="fig">${esc(PK.whenLoan(l))}${l.mine ? ' (pengajuanmu)' : ''}</small>
          </div>
          ${PK.loanTag(l.status)}
        </li>`).join('')
      : '<li><div class="note">Belum ada peminjaman aktif atau antrean untuk barang ini.</div></li>';
  }

  let barangBlocked = true;
  function checkBarang() {
    const v = readBarang(), w = $('#b-warn');
    $('#b-qty').max = Math.max(1, v.avail);
    if (v.tglMulai && $('#b-tgl-selesai').value && $('#b-tgl-selesai').value < v.tglMulai) {
      $('#b-tgl-selesai').value = v.tglMulai;
    }
    $('#b-tgl-selesai').min = v.tglMulai || todayISO;
    const bad = problemBarang(v);
    w.removeAttribute('data-ok'); w.removeAttribute('data-idle');
    if (bad) {
      barangBlocked = true;
      w.textContent = bad;
    } else {
      barangBlocked = false;
      w.setAttribute('data-ok', '');
      w.textContent = `Stok mencukupi (${v.avail} dari ${v.item.total} unit ${v.item.name} tersedia). Pengajuan ${v.qty} unit siap dikirim.`;
    }
    $('#b-kirim').setAttribute('aria-disabled', String(barangBlocked));
    $('#b-kirim').classList.toggle('is-blocked', barangBlocked);
    if (v.qty > v.avail || !Number.isInteger(v.qty) || v.qty < 1) $('#b-qty').setAttribute('aria-invalid', 'true');
    else $('#b-qty').removeAttribute('aria-invalid');
    renderBarangPanel(v);
    return { v, bad };
  }

  ['b-item', 'b-qty', 'b-tgl-mulai', 'b-jam-mulai', 'b-tgl-selesai', 'b-jam-selesai'].forEach((id) => {
    $('#' + id).addEventListener('input', checkBarang);
    $('#' + id).addEventListener('change', checkBarang);
  });
  $('#b-reset').addEventListener('click', () => { resetBarang(false); checkBarang(); });

  $('#form-barang').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { v, bad } = checkBarang();
    const err = $('#b-err');
    err.textContent = '';
    const focusErr = (msg, sel) => {
      err.textContent = msg;
      if (sel) { const el = $(sel); el.setAttribute('aria-invalid', 'true'); el.focus(); }
    };
    ['#b-nama', '#b-nim', '#b-prodi', '#b-wa', '#b-perlu', '#b-file'].forEach((s) => $(s).removeAttribute('aria-invalid'));

    const nama = $('#b-nama').value.trim();
    const nim = $('#b-nim').value.trim();
    const prodi = $('#b-prodi').value.trim();
    const noWa = $('#b-wa').value.trim();
    const keperluan = $('#b-perlu').value.trim();
    const file = $('#b-file').files[0];

    if (!nama) return focusErr('Isi nama lengkap.', '#b-nama');
    if (!nim) return focusErr('Isi NIM peminjam.', '#b-nim');
    if (!prodi) return focusErr('Isi program studi.', '#b-prodi');
    if (!/^[0-9+\-\s()]{8,20}$/.test(noWa)) return focusErr('Isi nomor WhatsApp yang valid (8-20 digit).', '#b-wa');
    if (bad) return focusErr(bad, v.qty > v.avail ? '#b-qty' : '#b-tgl-mulai');
    if (!keperluan) return focusErr('Tulis keperluan peminjaman.', '#b-perlu');
    const lerr = PK.checkOptionalLetter(file);
    if (lerr) return focusErr(lerr, '#b-file');

    const r = await PK.busy($('#b-kirim'), () => PK.api('ajukan_barang', {
      barang_id: v.itemId,
      jumlah: v.qty,
      nama,
      nim,
      prodi,
      no_wa: noWa,
      keperluan,
      waktu_mulai: v.waktuMulai,
      waktu_selesai: v.waktuSelesai,
    }, file || null));
    if (!r) return;
    if (!r.ok) { err.textContent = r.pesan; fillItemOptions(v.itemId); checkBarang(); return; }

    fillItemOptions(v.itemId);
    renderBarangPanel(readBarang());
    $('#form-barang').hidden = true;
    $('#done').hidden = false;
    $('#done-msg').textContent = `${v.qty} unit ${v.item.name} (${PK.whenLoan({ start: v.waktuMulai, end: v.waktuSelesai })}) atas nama ${nama} (${nim}, ${prodi}). Admin akan memverifikasi pengajuanmu. Statusnya bisa kamu pantau di Dashboard.`;
    $('#done h2').setAttribute('tabindex', '-1');
    $('#done h2').focus();
  });

  $('#lagi').addEventListener('click', () => {
    $('#done').hidden = true;
    if (mode === 'barang') {
      $('#form-barang').hidden = false;
      resetBarang(true);
      checkBarang();
      $('#b-item').focus();
    } else {
      $('#form').hidden = false;
      resetRoom();
      checkRoom();
      $('#f-ruang').focus();
    }
  });

  resetRoom();
  resetBarang(false);
  setMode(mode, true);
})();
