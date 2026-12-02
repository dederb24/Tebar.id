/* ketua.js — dashboard ketua tim: hanya melihat performa timnya sendiri */
(function () {
  'use strict';
  var UI = window.UI, el = UI.el, icons = UI.icons, API = window.API;
  var root = document.getElementById('app');
  var token = UI.store('tebar_ketua');
  var data = null, acts = [];
  var lastSeen = Number(UI.store('tebar_ketua_seen')) || 0;

  function setMain(node) { while (root.firstChild) root.removeChild(root.firstChild); root.appendChild(node); }
  function clearNode(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function iconBtn(name, label, onclick, cls) { return el('button', { class: 'iconbtn ' + (cls || ''), 'aria-label': label, title: label, onclick: onclick, html: icons[name] }); }
  function btn(cls, iconName, label, onclick) {
    return el('button', { class: 'btn ' + cls, onclick: onclick }, iconName ? el('span', { html: icons[iconName], style: { display: 'inline-flex' } }) : null, el('span', { class: 'label', text: label }));
  }
  function userLink() { return UI.appUrl('index.html') + '?p=penyebar'; }
  function fill(tpl, vars) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; }); }
  function platLabel(p) { return (UI.PLAT[p] || { label: p }).label; }
  function pct(a, b) { return b ? Math.round(a * 100 / b) : 0; }
  function bar(a, b) { return el('div', { class: 'bar' }, el('i', { style: { width: pct(a, b) + '%' } })); }

  function A(action, payload) {
    return API.call(action, Object.assign({ token: token && token.t }, payload || {}), 45000).then(function (r) {
      if (r.auth === false) { token = null; UI.unstore('tebar_ketua'); loginView(r.error); return { ok: false, auth: false, error: r.error }; }
      return r;
    });
  }
  function fail(r) { if (r && r.auth === false) return; UI.toast((r && r.error) || 'Terjadi kesalahan', true); }

  function loginView(msg) {
    if (navHost) UI.bottomNav(navHost, null);
    var nomor = el('input', { class: 'input', type: 'tel', inputmode: 'tel', autocomplete: 'username', placeholder: 'Nomor WhatsApp ketua', 'aria-label': 'Nomor WhatsApp' });
    var pin = el('input', { class: 'input', type: 'password', inputmode: 'numeric', autocomplete: 'current-password', placeholder: 'PIN dari admin pusat', 'aria-label': 'PIN' });
    var err = el('div', { class: 'err-text', text: msg || '' });
    var b = btn('primary block tall', 'check', 'Masuk', submit);
    function submit() {
      if (!nomor.value.trim() || !pin.value.trim()) { err.textContent = 'Isi nomor dan PIN.'; return; }
      b.disabled = true; err.textContent = '';
      API.call('ketuaLogin', { nomor: nomor.value.trim(), pin: pin.value.trim() }).then(function (r) {
        b.disabled = false;
        if (r.ok) { token = { t: r.token, exp: Date.now() + (r.berlaku_detik - 120) * 1000 }; UI.store('tebar_ketua', token); load(); }
        else { err.textContent = r.error || 'Gagal masuk'; pin.value = ''; }
      });
    }
    pin.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    setMain(el('div', null,
      el('div', { class: 'topbar' }),
      el('div', { class: 'hero' }, 'Dashboard', el('br'), 'ketua tim.'),
      el('div', { class: 'card' },
        el('div', { class: 'field' }, el('label', { text: 'Nomor WhatsApp' }), nomor),
        el('div', { class: 'field' }, el('label', { text: 'PIN' }), pin), b, err),
      el('p', { class: 'center muted small', style: { textAlign: 'center', marginTop: '14px' } }, el('a', { href: 'index.html?pilih=1', text: 'Ganti peran' }))));
  }

  var tab = 'home';
  var navHost = document.getElementById('nav');

  function load() {
    UI.bottomNav(navHost, null);
    setMain(el('div', null, UI.spinner()));
    return A('ketuaData').then(function (r) {
      if (!r.ok) { if (r.auth !== false) { fail(r); setMain(el('div', null, el('div', { class: 'hero', text: 'Gagal memuat.' }), btn('primary block', 'refresh', 'Coba lagi', load))); } return; }
      data = r;
      return A('ketuaActivity', { since: 0 }).then(function (a) { if (a.ok) acts = a.aktivitas; render(); });
    });
  }

  function newCount() { return acts.filter(function (a) { return a.waktu > lastSeen; }).length; }
  function doLogout() {
    UI.confirmBox('Keluar dari dashboard ketua?', 'Keluar', true).then(function (y) { if (y) { token = null; UI.unstore('tebar_ketua'); data = null; loginView(''); } });
  }

  function render() {
    if (!token || Date.now() > token.exp) { token = null; UI.unstore('tebar_ketua'); return loginView('Sesi berakhir, masuk lagi.'); }
    var rg = data.ringkasan, nc = newCount();
    var bell = iconBtn('bell', 'Aktivitas tim', openActivity);
    if (nc) bell.appendChild(el('span', { class: 'dot', text: nc > 99 ? '99+' : String(nc) }));
    var refresh = iconBtn('refresh', 'Muat ulang', load);
    var main = el('div'), body = el('div');
    function ke(t) { return function () { tab = t; render(); window.scrollTo(0, 0); }; }
    var sapa = data.tim.ketua_nama || 'Ketua';
    if (tab === 'home') {
      main.appendChild(UI.header({ nama: sapa, title: 'Halo ' + sapa + ',', sub: 'Ketua ' + data.tim.nama, right: [refresh, bell] }));
      main.appendChild(UI.progressCard({
        pct: pct(rg.selesai, rg.target), small: 'Progres ' + data.tim.nama,
        strong: [el('em', { text: String(rg.selesai) }), ' dari ' + rg.target + ' ', el('span', { text: 'penyelesaian' })],
        goLabel: 'Tambah anggota', onGo: function () { tab = 'anggota'; render(); window.scrollTo(0, 0); }
      }));
      main.appendChild(el('div', { class: 'section-title', text: 'Menu Utama' }));
      main.appendChild(UI.menu([
        { icon: 'folder', label: 'Progres', on: true, onclick: function () { body.scrollIntoView({ behavior: 'smooth' }); } },
        { icon: 'users', label: 'Anggota (' + rg.anggota + ')', onclick: ke('anggota') },
        { icon: 'bell', label: 'Aktivitas', badge: nc || '', onclick: openActivity },
        { icon: 'refresh', label: 'Muat ulang', onclick: load }
      ]));
      body.appendChild(el('div', { class: 'section-title' }, el('span', { text: 'Progres per kampanye' })));
      if (!data.kampanye.length) body.appendChild(el('div', { class: 'empty', text: 'Belum ada kampanye aktif.' }));
      var cats = el('div', { class: 'cats' });
      data.kampanye.forEach(function (k, i) {
        cats.appendChild(UI.catCard({
          title: k.judul, i: i, left: 'Selesai ' + k.selesai + '/' + k.anggota_total + ' · Mulai ' + k.mulai, pct: pct(k.selesai, k.anggota_total),
          tag: k.anggota_total && k.selesai >= k.anggota_total ? 'LENGKAP' : '', tagCls: 'hijau', onclick: function () { openProgress(k); }
        }));
      });
      body.appendChild(cats);
    } else {
      main.appendChild(UI.header({ nama: sapa, title: 'Anggota Tim', sub: data.tim.nama, slim: true, right: [refresh, bell] }));
      body.style.marginTop = '18px';
      anggotaView(body);
    }
    main.appendChild(body);
    setMain(main);
    UI.bottomNav(navHost, [
      { icon: 'home', label: 'Beranda', on: tab === 'home', onclick: ke('home') },
      { icon: 'users', label: 'Anggota', on: tab === 'anggota', onclick: ke('anggota') },
      { icon: 'bell', label: 'Aktivitas', badge: nc || '', onclick: openActivity },
      { icon: 'logout', label: 'Keluar', onclick: doLogout }
    ], { icon: 'plus', label: 'Tambah anggota', onclick: function () { tab = 'anggota'; render(); window.scrollTo(0, 0); } });
  }

  function anggotaView(body) {
    var link = userLink();
    body.appendChild(UI.formTambah({
      judul: 'Tambah anggota tim', link: link,
      kirim: function (list) { return A('ketuaAddUsers', { list: list }); },
      onSelesai: function () { A('ketuaData').then(function (r) { if (r.ok) { data = r; render(); } }); }
    }));
    body.appendChild(el('div', { class: 'section-title', text: 'Anggota (' + data.anggota.length + ')' }));
    var rg = data.ringkasan, card = el('div', { class: 'card' });
    var ang = data.anggota.slice().sort(function (a, b) { return b.kampanye_selesai - a.kampanye_selesai || b.total_sebar - a.total_sebar || a.nama.localeCompare(b.nama); });
    ang.forEach(function (a) {
      card.appendChild(el('div', { class: 'item' },
        el('div', { class: 'avatar', text: UI.initial(a.nama) }),
        el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: a.nama }),
          el('div', null,
            el('span', { class: 'pill ' + (a.kampanye_selesai >= rg.kampanye_aktif && rg.kampanye_aktif ? 'ok' : 'warn'), text: a.kampanye_selesai + '/' + rg.kampanye_aktif + ' selesai' }),
            el('span', { class: 'pill', text: a.total_sebar + ' sebar' })),
          a.terakhir ? el('div', { class: 'muted small', text: 'Terakhir: ' + UI.fmtTanggal(a.terakhir.split(' ')[0]) + ' ' + a.terakhir.split(' ')[1] }) : el('div', { class: 'muted small', text: 'Belum pernah menyebar' })),
        el('button', { class: 'iconbtn', style: { width: '40px', height: '40px' }, 'aria-label': 'Kode akses ' + a.nama, html: icons.key, onclick: function () {
          UI.kodeSheet({ nama: a.nama, nomor: a.nomor, kode: a.kode, link: link, baru: function () {
            return A('ketuaUpdateUser', { id: a.id, buat_kode: true }).then(function (r) { if (r.ok) { a.kode = r.kode; return r.kode; } fail(r); return null; });
          } });
        } })));
    });
    if (!ang.length) card.appendChild(el('div', { class: 'muted', text: 'Belum ada anggota di tim ini. Tambahkan di atas.' }));
    body.appendChild(card);
  }

  function openProgress(k) {
    var box = el('div', null, UI.spinner());
    var s = UI.sheet(k.judul, box);
    A('ketuaProgress', { kampanye_id: k.id }).then(function (r) {
      clearNode(box);
      if (!r.ok) { s.close(); return fail(r); }
      var users = r.users.slice().sort(function (a, b) {
        function rank(u) { return u.selesai ? 2 : (u.mulai ? 1 : 0); }
        return rank(a) - rank(b) || a.nama.localeCompare(b.nama);
      });
      var belum = users.filter(function (u) { return !u.selesai; });
      var nSel = users.length - belum.length, nMul = belum.filter(function (u) { return u.mulai; }).length;
      box.appendChild(el('div', { style: { marginBottom: '12px' } },
        el('span', { class: 'pill ok', text: 'Selesai ' + nSel }), el('span', { class: 'pill warn', text: 'Berjalan ' + nMul }),
        el('span', { class: 'pill bad', text: 'Belum ' + (belum.length - nMul) })));
      var bt = btn('primary block', 'send', 'Ingatkan semua di grup tim', function () {
        var msg = fill(data.pengaturan.template_grup, { nama: 'teman-teman', kampanye: r.kampanye.judul, link: userLink(), belum: belum.map(function (u) { return u.nama; }).join(', ') || '-' });
        window.open(UI.waPilihChat(msg), '_blank', 'noopener');
      });
      if (!belum.length) bt.disabled = true;
      box.appendChild(bt);
      box.appendChild(el('p', { class: 'muted small', text: 'WhatsApp terbuka dengan pesan siap kirim. Pilih grup tim lalu kirim, atau ingatkan satu per satu.' }));
      var list = el('div');
      users.forEach(function (u) {
        var st = u.selesai ? el('span', { class: 'pill ok', text: 'Selesai' }) : (u.mulai ? el('span', { class: 'pill warn', text: 'Berjalan ' + u.done.length + '/' + r.platform.length }) : el('span', { class: 'pill bad', text: 'Belum' }));
        var row = el('div', { class: 'item' }, el('div', { class: 'avatar', text: UI.initial(u.nama) }),
          el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: u.nama }), el('div', null, st)));
        if (!u.selesai) row.appendChild(el('a', { class: 'btn small', target: '_blank', rel: 'noopener',
          href: UI.waLink(u.nomor, fill(data.pengaturan.template_pribadi, { nama: u.nama, kampanye: r.kampanye.judul, link: userLink(), belum: u.nama })) },
          el('span', { html: icons.send, style: { display: 'inline-flex' } }), 'Ingatkan'));
        list.appendChild(row);
      });
      if (!users.length) list.appendChild(el('div', { class: 'empty', text: 'Belum ada anggota.' }));
      box.appendChild(list);
    });
  }

  function openActivity() {
    var box = el('div', null, UI.spinner());
    var s = UI.sheet('Aktivitas tim', box, {
      onClose: function () { lastSeen = acts.reduce(function (m, a) { return Math.max(m, a.waktu); }, lastSeen); UI.store('tebar_ketua_seen', lastSeen); render(); }
    });
    function draw() {
      clearNode(box);
      box.appendChild(el('div', { class: 'row between', style: { marginBottom: '8px' } }, el('span', { class: 'muted small', text: '100 aktivitas terbaru' }), btn('small', 'refresh', 'Muat ulang', load2)));
      if (!acts.length) { box.appendChild(el('div', { class: 'empty', text: 'Belum ada aktivitas.' })); return; }
      var card = el('div', { class: 'card', style: { boxShadow: 'none' } });
      acts.forEach(function (a) {
        var mulai = a.aksi === 'mulai';
        card.appendChild(el('div', { class: 'item' },
          el('div', { class: 'avatar', style: { background: mulai ? 'var(--kuning)' : 'var(--hijau)' }, html: mulai ? icons.send : icons.check }),
          el('div', { class: 'grow' }, el('div', null, el('b', { text: a.nama }), mulai ? ' mulai ' : ' menyelesaikan ', el('b', { text: a.kampanye })),
            el('div', { class: 'muted small', text: UI.fmtTanggal(a.tanggal) + ' · ' + a.jam })),
          a.waktu > lastSeen ? el('span', { class: 'badge', text: 'BARU' }) : null));
      });
      box.appendChild(card);
    }
    function load2() { clearNode(box); box.appendChild(UI.spinner()); A('ketuaActivity', { since: 0 }).then(function (r) { if (r.ok) acts = r.aktivitas; else fail(r); draw(); }); }
    load2();
  }

  function start() {
    if (!API.terkonfigurasi()) {
      setMain(el('div', null, el('div', { class: 'hero', text: 'Hampir siap.' }), el('div', { class: 'card' }, el('p', { class: 'muted', text: 'Backend belum dihubungkan. Hubungi admin pusat.' }))));
      return;
    }
    if (token && token.exp > Date.now()) load(); else loginView('');
  }
  UI.registerSW();
  start();
})();
