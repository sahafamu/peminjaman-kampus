(() => {
  'use strict';
  PKshell('mahasiswa');
  const { esc } = PK;
  const $ = (s) => document.querySelector(s);

  let filter = 'tersedia';
  let query = '';

  function render() {
    const all = PK.store.items.map((i) => ({
      ...i,
      avail: PK.avail(i.id),
    }));
    const availableCount = all.filter((i) => i.avail > 0).length;
    const totalUnits = all.reduce((a, i) => a + i.total, 0);
    const availUnits = all.reduce((a, i) => a + i.avail, 0);
    const myPending = (PK.store.loans || []).filter((l) => l.mine && l.status === 'diajukan').length;

    $('#brg-stats').innerHTML = [
      ['Jenis barang tersedia', availableCount, 'stat--open'],
      ['Unit siap dipinjam', availUnits, ''],
      ['Total unit inventaris', totalUnits, ''],
      ['Pengajuan barangmu menunggu', myPending, ''],
    ].map(([l, v, c]) => `<div class="well stat ${c}"><b>${v}</b><span>${l}</span></div>`).join('');

    const q = query.trim().toLowerCase();
    const list = all.filter((i) => {
      if (filter === 'tersedia' && i.avail < 1) return false;
      if (q && !i.name.toLowerCase().includes(q) && !(i.desc || '').toLowerCase().includes(q)) return false;
      return true;
    });

    $('#brg-n').textContent = `${list.length} dari ${all.length} jenis barang`;
    $('#rows').innerHTML = list.length
      ? list.map((i) => {
        const ok = i.avail > 0;
        const statusTag = ok
          ? `<span class="tag tag--in">Tersedia</span>`
          : `<span class="tag tag--out">Habis dipinjam</span>`;
        const act = ok
          ? `<a class="btn btn--sm btn--primary" href="pengajuan.php?barang_id=${encodeURIComponent(i.id)}">Ajukan Peminjaman</a>`
          : `<button class="btn btn--sm" type="button" disabled aria-disabled="true">Stok habis</button>`;
        return `<tr>
          <td><b>${esc(i.name)}</b>${i.desc ? `<small>${esc(i.desc)}</small>` : ''}</td>
          <td class="act num"><b>${i.avail}</b> / ${i.total} unit</td>
          <td>${statusTag}</td>
          <td class="act">${act}</td>
        </tr>`;
      }).join('')
      : `<tr><td colspan="4"><div class="empty"><p>${q ? 'Tidak ada barang yang cocok dengan pencarianmu.' : 'Semua barang sedang dipinjam saat ini.'}</p></div></td></tr>`;
  }

  $('#brg-cari').addEventListener('input', (e) => { query = e.target.value; render(); });
  $('#brg-filter').addEventListener('change', (e) => { filter = e.target.value; render(); });

  render();
})();
