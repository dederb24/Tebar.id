/* admin.js — dashboard admin (dipakai lewat HP) */
(function () {
  'use strict';
  var UI = window.UI, el = UI.el, icons = UI.icons, API = window.API, Xlsx = window.Xlsx;
  var root = document.getElementById('app');
  var navHost = document.getElementById('nav');

  var token = UI.store('tebar_admin');
  var data = null;
  var tab = 'kampanye';
  var acts = [];
  var lastSeen = Number(UI.store('tebar_admin_seen')) || 0;
  var rep = null;                       // data laporan terakhir
  var filt = { dari: '', sampai: '', kampanye_id: '', tim_id: 'semua' };
  var penTim = 'semua';                 // filter tim di tab Penyebar
  var timKamp = '';                     // filter kampanye di papan perbandingan tim
  
  function setMain(node) { while (root.firstChild) root.removeChild(root.firstChild); root.appendChild(node); }
  function iconBtn(name, label, onclick, cls) {
    return el('button', { class: 'iconbtn ' + (cls || ''), 'aria-label': label, title: label, onclick: onclick, html: icons[name] });
  }
  function btn(cls, iconName, label, onclick) {
    return el('button', { class: 'btn ' + cls, onclick: onclick }, iconName ? el('span', { html: icons[iconName], style: { display: 'inline-flex' } }) : null, el('span', { class: 'label', text: label }));
  }
  function clearNode(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function userLink() { return UI.appUrl('index.html') + '?p=penyebar'; }
  function fill(tpl, vars) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; }); }
  function platLabel(p) { return (UI.PLAT[p] || { label: p }).label; }
  function timNama(id) {
    if (!id) return 'Tanpa tim';
    var t = (data && data.tim || []).filter(function (x) { return x.id === id; })[0];
    return t ? t.nama : 'Tanpa tim';
  }
  /* pilihan tim: semua = tambah "Semua tim"; none = tambah "Tanpa tim" */
  function timSelect(value, semua, none) {
    var sel = el('select', { class: 'input' });
    function add(v, t) { var o = el('option', { value: v, text: t }); if (v === value) o.selected = true; sel.appendChild(o); }
    if (semua) add('semua', 'Semua tim');
    if (none) add(semua ? 'none' : '', 'Tanpa tim');
    data.tim.forEach(function (t) { add(t.id, t.nama + (t.aktif ? '' : ' (nonaktif)')); });
    return sel;
  }
  function ketuaLink() { return UI.appUrl('index.html') + '?p=ketua'; }
  function pct(a, b) { return b ? Math.round(a * 100 / b) : 0; }

  /* ---------- API dengan token ---------- */
  function A(action, payload) {
    return API.call(action, Object.assign({ token: token && token.t }, payload || {}), action === 'adminData' ? 60000 : 45000).then(function (r) {
      if (r.auth === false) { token = null; UI.unstore('tebar_admin'); loginView(r.error); return { ok: false, auth: false, error: r.error }; }
      return r;
    });
  }
  function fail(r) { if (r && r.auth === false) return; UI.toast((r && r.error) || 'Terjadi kesalahan', true); }

  /* ---------- login ---------- */
  function loginView(msg) {
    navHost.innerHTML = '';
    var pin = el('input', { class: 'input', type: 'password', inputmode: 'numeric', autocomplete: 'current-password', placeholder: 'PIN admin', 'aria-label': 'PIN admin' });
    var err = el('div', { class: 'err-text', text: msg || '' });
    var b = btn('primary block tall', 'check', 'Masuk', submit);
    function submit() {
      var v = pin.value.trim();
      if (!v) { err.textContent = 'Isi PIN admin.'; return; }
      b.disabled = true; err.textContent = '';
      API.call('adminLogin', { pin: v }).then(function (r) {
        b.disabled = false;
        if (r.ok) {
          token = { t: r.token, exp: Date.now() + (r.berlaku_detik - 120) * 1000 };
          UI.store('tebar_admin', token);
          loadAll();
        } else { err.textContent = r.error || 'Gagal masuk'; pin.value = ''; }
      });
    }
    pin.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    setMain(el('div', null,
      el('div', { class: 'topbar' }),
      el('div', { class: 'hero' }, 'Dashboard', el('br'), 'admin.'),
      el('div', { class: 'card' },
        el('div', { class: 'field' }, el('label', { text: 'PIN admin' }), pin), b, err),
      el('p', { class: 'center muted small', style: { textAlign: 'center', marginTop: '14px' } }, el('a', { href: 'index.html?pilih=1', text: 'Ganti peran' }))));
  }

  /* ---------- muat semua ---------- */
  function loadAll(keepTab) {
    if (!keepTab) tab = tab || 'kampanye';
    setMain(el('div', null, UI.spinner()));
    return A('adminData').then(function (r) {
      if (!r.ok) { if (r.auth !== false) { fail(r); setMain(el('div', null, el('div', { class: 'hero', text: 'Gagal memuat.' }), btn('primary block', 'refresh', 'Coba lagi', function () { loadAll(); }))); } return; }
      data = r;
      return A('activity', { since: 0 }).then(function (a) {
        if (a.ok) acts = a.aktivitas;
        render();
      });
    });
  }
  function reloadData() {
    return A('adminData').then(function (r) { if (r.ok) { data = r; render(); } else fail(r); });
  }

  /* ---------- kerangka ---------- */
  function newCount() { return acts.filter(function (a) { return a.waktu > lastSeen; }).length; }

  function render() {
    if (!token || Date.now() > token.exp) { token = null; UI.unstore('tebar_admin'); return loginView('Sesi berakhir, masuk lagi.'); }
    var nc = newCount();
    var bellBtn = iconBtn('bell', 'Aktivitas', openActivity);
    if (nc) bellBtn.appendChild(el('span', { class: 'dot', text: nc > 99 ? '99+' : String(nc) }));
    var refreshBtn = iconBtn('refresh', 'Muat ulang data', function () { loadAll(true); });
    var titles = { penyebar: 'Penyebar', tim: 'Performa Tim', laporan: 'Laporan' };
    var main = el('div'), body = el('div');
    function ke(t) { return function () { tab = t; render(); window.scrollTo(0, 0); }; }
    if (tab === 'kampanye') {
      var aktif = data.kampanye.filter(function (k) { return k.aktif; });
      var tu = data.penyebar.filter(function (u) { return u.aktif; }).length;
      var sel = aktif.reduce(function (a, k) { return a + k.jumlah_selesai; }, 0), target = aktif.length * tu;
      main.appendChild(UI.header({ nama: 'Admin', title: 'Halo, Admin Pusat', sub: 'Dashboard semua tim', right: [refreshBtn, bellBtn] }));
      main.appendChild(UI.progressCard({
        pct: pct(sel, target), small: 'Progres Seluruh Tim',
        strong: [el('em', { text: String(sel) }), ' dari ' + target + ' ', el('span', { text: 'penyelesaian' })],
        goLabel: 'Lihat laporan', onGo: ke('laporan')
      }));
      main.appendChild(el('div', { class: 'section-title', text: 'Menu Utama' }));
      main.appendChild(UI.menu([
        { icon: 'folder', label: 'Kampanye', on: true, onclick: function () { body.scrollIntoView({ behavior: 'smooth' }); } },
        { icon: 'users', label: 'Penyebar', onclick: ke('penyebar') },
        { icon: 'star', label: 'Tim', onclick: ke('tim') },
        { icon: 'chart', label: 'Laporan', onclick: ke('laporan') },
        { icon: 'bell', label: 'Aktivitas', badge: nc || '', onclick: openActivity },
        { icon: 'edit', label: 'Template WA', onclick: openTemplate },
        { icon: 'refresh', label: 'Muat ulang', onclick: function () { loadAll(true); } },
        { icon: 'logout', label: 'Keluar', onclick: doLogout }
      ]));
      body.style.marginTop = '8px';
    } else {
      main.appendChild(UI.header({ nama: 'Admin', title: titles[tab], sub: 'Admin Pusat', slim: true, right: [refreshBtn, bellBtn] }));
      body.style.marginTop = '18px';
    }
    main.appendChild(body);
    setMain(main);
    if (tab === 'kampanye') kampanyeTab(body);
    else if (tab === 'penyebar') penyebarTab(body);
    else if (tab === 'tim') timTab(body);
    else laporanTab(body);
    UI.bottomNav(navHost, [
      { icon: 'home', label: 'Beranda', on: tab === 'kampanye', onclick: ke('kampanye') },
      { icon: 'users', label: 'Penyebar', on: tab === 'penyebar', onclick: ke('penyebar') },
      { icon: 'star', label: 'Tim', on: tab === 'tim', onclick: ke('tim') },
      { icon: 'chart', label: 'Laporan', on: tab === 'laporan', onclick: ke('laporan') }
    ], { icon: 'plus', label: 'Kampanye baru', onclick: function () { openCampaignForm({}); } });
  }



  function doLogout() {
    UI.confirmBox('Keluar dari dashboard admin?', 'Keluar', true).then(function (y) {
      if (!y) return;
      token = null; UI.unstore('tebar_admin'); data = null; loginView('');
    });
  }

  /* ================= TAB KAMPANYE ================= */
  function kampanyeTab(body) {
    var quick = el('input', { class: 'input', type: 'url', placeholder: 'Tempel link postingan', 'aria-label': 'Link postingan' });
    function mulai() { openCampaignForm({ links: [quick.value.trim()] }); }
    quick.addEventListener('keydown', function (e) { if (e.key === 'Enter') mulai(); });
    body.appendChild(el('div', { class: 'quick' },
      quick,
      iconBtn('paste', 'Tempel dari clipboard', function () {
        if (!navigator.clipboard || !navigator.clipboard.readText) return UI.toast('Browser tidak mengizinkan tempel otomatis. Tempel manual.', true);
        navigator.clipboard.readText().then(function (t) { quick.value = (t || '').trim(); }, function () { UI.toast('Izin clipboard ditolak. Tempel manual.', true); });
      }),
      el('button', { class: 'btn primary', 'aria-label': 'Buat kampanye', onclick: mulai, html: icons.plus })));

    body.appendChild(el('div', { class: 'section-title', text: 'Semua kampanye (' + data.kampanye.length + ')' }));
    if (!data.kampanye.length) {
      body.appendChild(el('div', { class: 'empty', text: 'Belum ada kampanye. Tempel link postingan di atas lalu tekan +.' }));
      return;
    }
    data.kampanye.forEach(function (k) { body.appendChild(campaignCard(k)); });
  }

  function campaignCard(k) {
    var sw = el('input', { type: 'checkbox', 'aria-label': 'Aktif' });
    sw.checked = k.aktif;
    sw.addEventListener('change', function () {
      var want = sw.checked;
      A('saveCampaign', { id: k.id, judul: k.judul, links: k.links, sampul: k.sampul, link_gdrive: k.link_gdrive, caption: k.caption, platform: k.platform, aktif: want }).then(function (r) {
        if (r.ok) { UI.toast(want ? 'Kampanye diaktifkan' : 'Kampanye dinonaktifkan'); reloadData(); } else { sw.checked = !want; fail(r); }
      });
    });
    return el('div', { class: 'card' },
      el('div', { class: 'row between' },
        (function () {
          var cv = UI.coverUrl(k); if (!cv) return null;
          var im = el('img', { class: 'thumb', src: cv, alt: '', loading: 'lazy' });
          im.addEventListener('error', function () { im.remove(); });
          return im;
        })(),
        el('div', { class: 'grow', style: { fontWeight: '900', fontSize: '18px', wordBreak: 'break-word' }, text: k.judul }),
        el('label', { class: 'switch' }, sw, el('span'))),
      el('div', { style: { margin: '8px 0' } },
        el('span', { class: 'pill ' + (k.aktif ? 'ok' : 'bad'), text: k.aktif ? 'Aktif' : 'Nonaktif' }),
        el('span', { class: 'pill', text: k.jumlah_selesai + '/' + k.total_user + ' selesai' }),
        el('span', { class: 'pill warn', text: k.jumlah_mulai + ' mulai' }),
        el('span', { class: 'pill', text: (k.links ? k.links.length : 0) + ' link' }),
        k.punya_video ? el('span', { class: 'pill', text: 'Video' }) : null),
      el('div', { class: 'muted small', style: { marginBottom: '10px' }, text: k.platform.map(platLabel).join(' · ') }),
      el('div', { class: 'row wrap' },
        btn('small primary', 'send', 'Progres & ingatkan', function () { openProgress(k); }),
        btn('small', 'edit', 'Edit', function () { openCampaignForm(k); }),
        btn('small pink', 'trash', 'Hapus', function () {
          UI.confirmBox('Hapus kampanye "' + k.judul + '"? Riwayat sebaran yang sudah masuk laporan tetap tersimpan.', 'Hapus', true).then(function (y) {
            if (!y) return;
            A('deleteCampaign', { id: k.id }).then(function (r) { if (r.ok) { UI.toast('Kampanye dihapus'); reloadData(); } else fail(r); });
          });
        })));
  }

  function openCampaignForm(k) {
    var edit = !!k.id, s;
    var f = {
      judul: el('input', { class: 'input', placeholder: 'Contoh: Reels promo Desember', value: k.judul || '' }),
      sampul: el('input', { class: 'input', type: 'url', placeholder: 'https://… (gambar atau link Google Drive gambar)', value: k.sampul || '' }),
      link_gdrive: el('input', { class: 'input', type: 'url', placeholder: 'https://drive.google.com/file/d/…', value: k.link_gdrive || '' }),
      caption: el('textarea', { class: 'input', placeholder: 'Caption yang akan disalin user' })
    };
    f.caption.value = k.caption || '';
    var MAXL = 10, linkRows = [], linksBox = el('div');
    var addLinkBtn = btn('small', 'plus', 'Tambah link', function () { addLinkRow(''); });
    function updAdd() { addLinkBtn.disabled = linkRows.length >= MAXL; }
    function addLinkRow(v) {
      if (linkRows.length >= MAXL) return UI.toast('Maksimal ' + MAXL + ' link per kampanye', true);
      var inp = el('input', { class: 'input', type: 'url', placeholder: 'https://www.instagram.com/reel/…', 'aria-label': 'Link postingan' });
      inp.value = v || '';
      var row = el('div', { class: 'linkrow' }, inp,
        el('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Hapus link', html: icons.trash, onclick: function () {
          if (linkRows.length === 1) { inp.value = ''; return; }
          linkRows = linkRows.filter(function (r) { return r.row !== row; }); row.remove(); updAdd();
        } }));
      inp.addEventListener('paste', function (e) { // tempel beberapa link sekaligus -> dipecah jadi beberapa baris
        var t = ((e.clipboardData || window.clipboardData).getData('text') || '');
        var parts = t.split(/\s+/).filter(function (x) { return /^https?:\/\//i.test(x); });
        if (parts.length > 1) { e.preventDefault(); inp.value = parts[0]; parts.slice(1).forEach(addLinkRow); }
      });
      linkRows.push({ input: inp, row: row }); linksBox.appendChild(row); updAdd();
    }
    (k.links && k.links.length ? k.links : [k.link_post || '']).forEach(addLinkRow);
    var chosen = k.platform || UI.PLAT_ORDER.slice(), checks = {};
    var checkRow = el('div', { class: 'checks' });
    UI.PLAT_ORDER.forEach(function (p) {
      var cb = el('input', { type: 'checkbox' }); cb.checked = chosen.indexOf(p) >= 0; checks[p] = cb;
      checkRow.appendChild(el('label', { class: 'check' }, cb, UI.platIcon(p), platLabel(p)));
    });
    var aktifCb = el('input', { type: 'checkbox' }); aktifCb.checked = k.aktif === undefined ? true : k.aktif;
    var err = el('div', { class: 'err-text' });
    var save = btn('primary block tall', 'check', edit ? 'Simpan perubahan' : 'Simpan kampanye', function () {
      var plat = UI.PLAT_ORDER.filter(function (p) { return checks[p].checked; });
      if (!f.judul.value.trim()) { err.textContent = 'Judul wajib diisi.'; return; }
      if (!plat.length) { err.textContent = 'Pilih minimal satu platform.'; return; }
      var links = linkRows.map(function (r) { return r.input.value.trim(); }).filter(Boolean);
      if (links.some(function (u) { return !/^https?:\/\/\S+$/i.test(u); })) { err.textContent = 'Semua link harus diawali http:// atau https://'; return; }
      if (!links.length && !f.caption.value.trim()) { err.textContent = 'Isi minimal satu link postingan atau caption.'; return; }
      save.disabled = true; err.textContent = '';
      A('saveCampaign', {
        id: k.id, judul: f.judul.value, links: links, sampul: f.sampul.value, link_gdrive: f.link_gdrive.value,
        caption: f.caption.value, platform: plat, aktif: aktifCb.checked
      }).then(function (r) {
        save.disabled = false;
        if (!r.ok) { if (r.auth !== false) err.textContent = r.error || 'Gagal menyimpan'; return; }
        s.close();
        UI.toast('Kampanye tersimpan');
        var judul = f.judul.value.trim();
        reloadData().then(function () { if (!edit && aktifCb.checked) tawarkanKabar(judul); });
      });
    });
    var form = el('div', null,
      el('div', { class: 'field' }, el('label', { text: 'Judul kampanye' }), f.judul),
      el('div', { class: 'field' }, el('label', { text: 'Link postingan (maksimal 10)' }), linksBox, addLinkBtn,
        el('div', { class: 'muted small', style: { marginTop: '5px' }, text: 'Boleh lebih dari satu (IG, YouTube Shorts, TikTok, dll.). Semua link ikut dibagikan bersama caption.' })),
      el('div', { class: 'field' }, el('label', { text: 'Gambar sampul (opsional)' }), f.sampul,
        el('div', { class: 'muted small', style: { marginTop: '5px' }, text: 'Kosongkan untuk otomatis memakai gambar dari link YouTube bila ada.' })),
      el('div', { class: 'field' }, el('label', { text: 'Link video Google Drive (opsional, untuk WhatsApp)' }), f.link_gdrive,
        el('div', { class: 'muted small', style: { marginTop: '5px' }, text: 'File harus milik akun Google yang memasang backend, atau dibagikan ke akun itu. Format MP4.' })),
      el('div', { class: 'field' }, el('label', { text: 'Caption' }), f.caption),
      el('div', { class: 'field' }, el('label', { text: 'Platform tujuan' }), checkRow),
      el('div', { class: 'field row between' }, el('label', { text: 'Kampanye aktif', style: { margin: 0 } }), el('label', { class: 'switch' }, aktifCb, el('span'))),
      save, err);
    s = UI.sheet(edit ? 'Edit kampanye' : 'Kampanye baru', form);
  }

  function tawarkanKabar(judul) {
    var s;
    var msg = 'Ada kampanye baru: ' + judul + '. Yuk segera disebar lewat: ' + userLink();
    var body = el('div', { class: 'stack' },
      el('p', { text: 'Kampanye baru sudah muncul otomatis di semua penyebar terdaftar. Mau kabari mereka lewat WhatsApp?', style: { margin: 0 } }),
      el('div', { class: 'caption-box', text: msg }),
      el('div', { class: 'row' },
        btn('grow', null, 'Nanti saja', function () { s.close(); }),
        el('a', { class: 'btn primary grow', href: UI.waPilihChat(msg), target: '_blank', rel: 'noopener', onclick: function () { setTimeout(function () { s.close(); }, 300); } },
          el('span', { html: icons.send, style: { display: 'inline-flex' } }), 'Kabari')));
    s = UI.sheet('Kabari penyebar?', body);
  }

  /* ---------- progres & pengingat ---------- */
  function openProgress(k) {
    var box = el('div', null, UI.spinner());
    var s = UI.sheet(k.judul, box);
    A('adminProgress', { kampanye_id: k.id }).then(function (r) {
      var timF = 'semua';
      if (!r.ok) { s.close(); return fail(r); }
      function draw() {
        clearNode(box);
        var all = r.users.filter(function (u) { return timF === 'semua' || (timF === 'none' ? !u.tim_id : u.tim_id === timF); });
        var users = all.slice().sort(function (a, b) {
          function rank(u) { return u.selesai ? 2 : (u.mulai ? 1 : 0); }
          return rank(a) - rank(b) || a.nama.localeCompare(b.nama);
        });
        var nSel = users.filter(function (u) { return u.selesai; }).length;
        var nMul = users.filter(function (u) { return !u.selesai && u.mulai; }).length;
        var nBel = users.length - nSel - nMul;
        var belum = users.filter(function (u) { return !u.selesai; });
        var tf = timSelect(timF, true, true);
        tf.addEventListener('change', function () { timF = tf.value; draw(); });
        box.appendChild(el('div', { class: 'field' }, el('label', { text: 'Tampilkan tim' }), tf));
        box.appendChild(el('div', { style: { marginBottom: '12px' } },
          el('span', { class: 'pill ok', text: 'Selesai ' + nSel }),
          el('span', { class: 'pill warn', text: 'Berjalan ' + nMul }),
          el('span', { class: 'pill bad', text: 'Belum ' + nBel }),
          el('span', { class: 'pill', text: 'Total ' + users.length })));
        var grpMsg = function () {
          return fill(data.pengaturan.template_grup, { nama: 'teman-teman', kampanye: r.kampanye.judul, link: userLink(), belum: belum.map(function (u) { return u.nama; }).join(', ') || '-' });
        };
        box.appendChild(el('div', { class: 'row wrap', style: { marginBottom: '8px' } },
          (function () {
            var bt = btn('primary grow', 'send', 'Ingatkan semua di grup', function () { window.open(UI.waPilihChat(grpMsg()), '_blank', 'noopener'); });
            if (!belum.length) bt.disabled = true;
            return bt;
          })(),
          btn('grow', 'edit', 'Edit template', openTemplate)));
        box.appendChild(el('p', { class: 'muted small', text: 'WhatsApp akan terbuka dengan pesan sudah terisi. Pilih grup penyebar lalu tekan kirim. Atau ingatkan satu per satu di bawah.' }));
        var list = el('div');
        users.forEach(function (u) {
          var status = u.selesai ? el('span', { class: 'pill ok', text: 'Selesai' }) : (u.mulai ? el('span', { class: 'pill warn', text: 'Berjalan ' + u.done.length + '/' + r.platform.length }) : el('span', { class: 'pill bad', text: 'Belum' }));
          var row = el('div', { class: 'item' },
            el('div', { class: 'avatar', text: UI.initial(u.nama) }),
            el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: u.nama }),
              el('div', null, el('span', { class: 'pill', text: u.tim }), status, u.done.map(function (p) { return el('span', { class: 'pill', text: platLabel(p) }); }))));
          if (!u.selesai) {
            row.appendChild(el('a', {
              class: 'btn small', target: '_blank', rel: 'noopener',
              href: UI.waLink(u.nomor, fill(data.pengaturan.template_pribadi, { nama: u.nama, kampanye: r.kampanye.judul, link: userLink(), belum: u.nama }))
            }, el('span', { html: icons.send, style: { display: 'inline-flex' } }), 'Ingatkan'));
          }
          list.appendChild(row);
        });
        if (!users.length) list.appendChild(el('div', { class: 'empty', text: 'Belum ada penyebar aktif.' }));
        box.appendChild(list);
      }
      draw();
    });
  }

  function openTemplate() {
    var s;
    var tp = el('textarea', { class: 'input' }); tp.value = data.pengaturan.template_pribadi;
    var tg = el('textarea', { class: 'input' }); tg.value = data.pengaturan.template_grup;
    var save = btn('primary block', 'check', 'Simpan template', function () {
      save.disabled = true;
      A('saveTemplate', { template_pribadi: tp.value, template_grup: tg.value }).then(function (r) {
        save.disabled = false;
        if (r.ok) { data.pengaturan.template_pribadi = tp.value; data.pengaturan.template_grup = tg.value; UI.toast('Template disimpan'); s.close(); } else fail(r);
      });
    });
    s = UI.sheet('Template pengingat', el('div', null,
      el('p', { class: 'muted small', text: 'Isian otomatis: {nama} {kampanye} {link} {belum} (daftar nama yang belum selesai).' }),
      el('div', { class: 'field' }, el('label', { text: 'Pesan pribadi (per orang)' }), tp),
      el('div', { class: 'field' }, el('label', { text: 'Pesan grup (sekali kirim)' }), tg),
      save));
  }

  /* ================= TAB PENYEBAR ================= */
  function penyebarTab(body) {
    var link = userLink();
    body.appendChild(el('div', { class: 'card kuning' },
      el('h3', { text: 'Link untuk semua orang' }),
      el('div', { class: 'linkbox', text: UI.appUrl('index.html') }),
      el('p', { class: 'muted small', text: 'Satu link untuk penyebar, ketua tim, dan admin. Penyebar masuk dengan nomor WhatsApp + kode akses yang dikirim saat didaftarkan.' }),
      el('div', { class: 'row wrap' },
        btn('small', 'copy', 'Salin link', function () { UI.copyText(UI.appUrl('index.html')).then(function (ok) { UI.toast(ok ? 'Link disalin' : 'Gagal menyalin', !ok); }); }),
        el('a', { class: 'btn small dark', target: '_blank', rel: 'noopener', href: UI.waPilihChat('Buka link ini untuk menyebarkan kampanye: ' + UI.appUrl('index.html')) },
          el('span', { html: icons.send, style: { display: 'inline-flex' } }), 'Kirim lewat WhatsApp'))));

    var addTim = timSelect(penTim === 'semua' || penTim === 'none' ? '' : penTim, false, true);
    body.appendChild(UI.formTambah({
      judul: 'Tambah penyebar', link: link,
      extra: el('div', { class: 'field' }, el('label', { text: 'Masukkan ke tim' }), addTim),
      kirim: function (list) { var tid = addTim.value; return A('addUsers', { list: list.map(function (x) { x.tim_id = tid; return x; }) }); },
      onSelesai: function () { reloadData(); }
    }));

    var q = el('input', { class: 'input', type: 'search', placeholder: 'Cari nama atau nomor' });
    var fTim = timSelect(penTim, true, true);
    var listBox = el('div', { class: 'card' });
    body.appendChild(el('div', { class: 'section-title', text: 'Penyebar terdaftar (' + data.penyebar.length + ')' }));
    body.appendChild(el('div', { class: 'stack', style: { marginBottom: '12px' } }, fTim, q));
    fTim.addEventListener('change', function () { penTim = fTim.value; renderList(); });
    body.appendChild(listBox);
    function renderList() {
      clearNode(listBox);
      var term = q.value.trim().toLowerCase();
      var arr = data.penyebar.filter(function (u) {
        if (penTim !== 'semua' && (penTim === 'none' ? u.tim_id : u.tim_id !== penTim)) return false;
        return !term || u.nama.toLowerCase().indexOf(term) >= 0 || u.nomor.indexOf(term) >= 0;
      });
      if (!arr.length) { listBox.appendChild(el('div', { class: 'muted', text: data.penyebar.length ? 'Tidak ada yang cocok.' : 'Belum ada penyebar. Tambahkan di atas.' })); return; }
      arr.forEach(function (u) {
        var sw = el('input', { type: 'checkbox', 'aria-label': 'Aktif' }); sw.checked = u.aktif;
        sw.addEventListener('change', function () {
          var want = sw.checked;
          A('updateUser', { id: u.id, aktif: want }).then(function (r) { if (r.ok) { u.aktif = want; UI.toast(want ? 'Diaktifkan' : 'Dinonaktifkan'); } else { sw.checked = !want; fail(r); } });
        });
        listBox.appendChild(el('div', { class: 'item' },
          el('div', { class: 'avatar', text: UI.initial(u.nama) }),
          el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: u.nama }), el('div', { class: 'muted small mono', text: '+' + u.nomor }), el('span', { class: 'pill', text: timNama(u.tim_id) })),
          el('button', { class: 'iconbtn', style: { width: '40px', height: '40px' }, 'aria-label': 'Kode akses', html: icons.key, onclick: function () {
            UI.kodeSheet({ nama: u.nama, nomor: u.nomor, kode: u.kode, link: link, baru: function () {
              return A('updateUser', { id: u.id, buat_kode: true }).then(function (r) { if (r.ok) { u.kode = r.kode; return r.kode; } fail(r); return null; });
            } });
          } }),
          el('button', { class: 'iconbtn', style: { width: '40px', height: '40px' }, 'aria-label': 'Ubah nama atau tim', html: icons.edit, onclick: function () { editNama(u); } }),
          el('label', { class: 'switch' }, sw, el('span')),
          el('button', { class: 'iconbtn', style: { width: '40px', height: '40px', background: '#FFDCE3' }, 'aria-label': 'Hapus', html: icons.trash, onclick: function () {
            UI.confirmBox('Hapus ' + u.nama + ' dari daftar penyebar?', 'Hapus', true).then(function (y) {
              if (!y) return;
              A('deleteUser', { id: u.id }).then(function (r) { if (r.ok) { UI.toast('Dihapus'); reloadData(); } else fail(r); });
            });
          } })));
      });
    }
    q.addEventListener('input', renderList);
    renderList();
  }

  function editNama(u) {
    var s, inp = el('input', { class: 'input', value: u.nama }), ts = timSelect(u.tim_id || '', false, true);
    var save = btn('primary block', 'check', 'Simpan', function () {
      var v = inp.value.trim(); if (!v) return UI.toast('Nama tidak boleh kosong', true);
      save.disabled = true;
      A('updateUser', { id: u.id, nama: v, tim_id: ts.value }).then(function (r) { save.disabled = false; if (r.ok) { s.close(); UI.toast('Tersimpan'); reloadData(); } else fail(r); });
    });
    s = UI.sheet('Ubah penyebar', el('div', null,
      el('div', { class: 'field' }, el('label', { text: 'Nama' }), inp),
      el('div', { class: 'field' }, el('label', { text: 'Tim' }), ts), save));
  }

  /* ================= TAB TIM ================= */
  function bar(a, b, cls) {
    return el('div', { class: 'bar ' + (cls || '') }, el('i', { style: { width: pct(a, b) + '%' } }));
  }
  function timTab(body) {
    var sel = el('select', { class: 'input' }, el('option', { value: '', text: 'Semua kampanye aktif' }));
    data.kampanye.forEach(function (k) { var o = el('option', { value: k.id, text: k.judul }); if (k.id === timKamp) o.selected = true; sel.appendChild(o); });
    var board = el('div');
    function muat() {
      timKamp = sel.value; clearNode(board); board.appendChild(UI.spinner());
      A('timStats', { kampanye_id: timKamp }).then(function (r) {
        clearNode(board);
        if (!r.ok) return fail(r);
        var list = r.tim.slice().sort(function (a, b) { return pct(b.selesai, b.target) - pct(a.selesai, a.target) || b.sebar - a.sebar; });
        if (!list.length) { board.appendChild(el('div', { class: 'empty', text: 'Belum ada tim.' })); return; }
        list.forEach(function (t, i) {
          board.appendChild(el('div', { class: 'card' },
            el('div', { class: 'row between' },
              el('div', { class: 'grow' }, el('div', { style: { fontWeight: '900', fontSize: '18px' }, text: (i + 1) + '. ' + t.nama }),
                el('div', { class: 'muted small', text: t.ketua_nama ? 'Ketua: ' + t.ketua_nama : (t.id ? 'Ketua belum diisi' : '') })),
              el('div', { style: { fontWeight: '900', fontSize: '26px' }, text: pct(t.selesai, t.target) + '%' })),
            bar(t.selesai, t.target),
            el('div', { style: { marginTop: '8px' } },
              el('span', { class: 'pill ok', text: 'Selesai ' + t.selesai + '/' + t.target }),
              el('span', { class: 'pill warn', text: 'Mulai ' + t.mulai }),
              el('span', { class: 'pill', text: t.anggota + ' anggota' }),
              el('span', { class: 'pill', text: t.sebar + ' sebaran' }),
              el('span', { class: 'pill', text: t.melapor + ' melapor' }))));
        });
        board.appendChild(el('p', { class: 'muted small', text: 'Selesai = jumlah penyebar yang menuntaskan kampanye (dari target: anggota aktif × jumlah kampanye).' }));
      });
    }
    sel.addEventListener('change', muat);
    body.appendChild(el('div', { class: 'card' }, el('div', { class: 'field', style: { margin: 0 } }, el('label', { text: 'Perbandingan untuk' }), sel)));
    body.appendChild(board);
    muat();

    body.appendChild(el('div', { class: 'section-title', text: 'Kelola tim (' + data.tim.length + ')' }));
    var kel = el('div', { class: 'card' });
    data.tim.forEach(function (t) {
      kel.appendChild(el('div', { class: 'item' },
        el('div', { class: 'avatar', text: UI.initial(t.nama) }),
        el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: t.nama }),
          el('div', { class: 'muted small', text: (t.ketua_nomor ? (t.ketua_nama || 'Ketua') + ' · +' + t.ketua_nomor : 'Ketua belum diisi') + ' · ' + t.anggota + ' anggota' }),
          t.aktif ? null : el('span', { class: 'pill bad', text: 'Nonaktif' })),
        el('button', { class: 'iconbtn', style: { width: '40px', height: '40px', }, 'aria-label': 'Atur ' + t.nama, html: icons.edit, onclick: function () { openTimForm(t); } })));
    });
    if (data.tanpa_tim) kel.appendChild(el('div', { class: 'muted small', style: { marginTop: '8px' }, text: data.tanpa_tim + ' penyebar belum punya tim (atur di tab Penyebar).' }));
    body.appendChild(kel);
    body.appendChild(btn('block primary', 'plus', 'Tambah tim', function () { openTimForm({}); }));
  }

  function kirimAkses(t) {
    var msg = 'Halo ' + (t.ketua_nama || 'Ketua') + ', ini akses dashboard ketua ' + t.nama + ':\n' + ketuaLink() + '\nNomor: ' + t.ketua_nomor + '\nPIN: ' + t.ketua_pin + '\n\nJangan dibagikan ke orang lain.';
    var s;
    s = UI.sheet('Kirim akses ketua', el('div', { class: 'stack' },
      el('div', { class: 'caption-box', text: msg }),
      el('div', { class: 'row' },
        btn('grow', null, 'Tutup', function () { s.close(); }),
        el('a', { class: 'btn primary grow', href: UI.waLink(t.ketua_nomor, msg), target: '_blank', rel: 'noopener' },
          el('span', { html: icons.send, style: { display: 'inline-flex' } }), 'Kirim WhatsApp'))));
  }

  function openTimForm(t) {
    var edit = !!t.id, s;
    var nama = el('input', { class: 'input', value: t.nama || '', placeholder: 'Nama tim' });
    var kn = el('input', { class: 'input', value: t.ketua_nama || '', placeholder: 'Nama ketua' });
    var kno = el('input', { class: 'input', type: 'tel', inputmode: 'tel', value: t.ketua_nomor ? '0' + String(t.ketua_nomor).replace(/^62/, '') : '', placeholder: 'Nomor WhatsApp ketua' });
    var aktif = el('input', { type: 'checkbox' }); aktif.checked = t.aktif === undefined ? true : t.aktif;
    var baru = el('input', { type: 'checkbox' });
    var err = el('div', { class: 'err-text' });
    var save = btn('primary block tall', 'check', edit ? 'Simpan' : 'Buat tim', function () {
      if (!nama.value.trim()) { err.textContent = 'Nama tim wajib diisi.'; return; }
      save.disabled = true; err.textContent = '';
      A('saveTim', { id: t.id, nama: nama.value, ketua_nama: kn.value, ketua_nomor: kno.value, aktif: aktif.checked, buat_pin: baru.checked }).then(function (r) {
        save.disabled = false;
        if (!r.ok) { if (r.auth !== false) err.textContent = r.error || 'Gagal menyimpan'; return; }
        s.close(); UI.toast('Tim tersimpan');
        var pinBerubah = r.ketua_pin && r.ketua_pin !== (t.ketua_pin || '');
        reloadData().then(function () {
          if (pinBerubah) {
            var nt = data.tim.filter(function (x) { return x.id === r.id; })[0];
            if (nt) kirimAkses(nt);
          }
        });
      });
    });
    var form = el('div', null,
      el('div', { class: 'field' }, el('label', { text: 'Nama tim' }), nama),
      UI.kontakOK ? el('div', { style: { marginBottom: '12px' } }, btn('small ungu', 'contact', 'Ambil ketua dari kontak HP', function () {
        UI.pilihKontak(false).then(function (l) { if (l[0]) { kn.value = l[0].nama || kn.value; kno.value = l[0].nomor; } else UI.toast('Kontak tanpa nomor', true); }).catch(function () { /* dibatalkan */ });
      })) : null,
      el('div', { class: 'field' }, el('label', { text: 'Nama ketua' }), kn),
      el('div', { class: 'field' }, el('label', { text: 'Nomor WhatsApp ketua' }), kno,
        el('div', { class: 'muted small', style: { marginTop: '5px' }, text: 'Hanya nomor ini yang bisa masuk dashboard ketua tim, bersama PIN. PIN dibuat otomatis saat nomor diisi atau diganti.' })));
    if (edit && t.ketua_pin) {
      form.appendChild(el('div', { class: 'card kuning', style: { boxShadow: 'none' } },
        el('div', { class: 'muted small', text: 'PIN ketua saat ini' }),
        el('div', { class: 'mono', style: { fontWeight: '900', fontSize: '24px', letterSpacing: '3px' }, text: t.ketua_pin }),
        el('label', { class: 'check', style: { marginTop: '8px' } }, baru, 'Buat PIN baru (PIN lama langsung tidak berlaku)'),
        el('div', { class: 'row', style: { marginTop: '8px' } }, btn('small', 'send', 'Kirim akses via WhatsApp', function () { s.close(); kirimAkses(t); }))));
    }
    form.appendChild(el('div', { class: 'field row between' }, el('label', { text: 'Tim aktif', style: { margin: 0 } }), el('label', { class: 'switch' }, aktif, el('span'))));
    form.appendChild(save);
    if (edit) {
      form.appendChild(el('div', { style: { marginTop: '10px' } }, btn('block pink', 'trash', 'Hapus tim', function () {
        UI.confirmBox('Hapus ' + t.nama + '? Anggotanya tidak dihapus, hanya menjadi "Tanpa tim". Akses ketua dicabut.', 'Hapus', true).then(function (y) {
          if (!y) return;
          A('deleteTim', { id: t.id }).then(function (r) { if (r.ok) { s.close(); UI.toast('Tim dihapus'); reloadData(); } else fail(r); });
        });
      })));
    }
    form.appendChild(err);
    s = UI.sheet(edit ? 'Atur tim' : 'Tim baru', form);
  }

  /* ================= TAB LAPORAN ================= */
  function laporanTab(body) {
    var dari = el('input', { class: 'input', type: 'date', value: filt.dari });
    var sampai = el('input', { class: 'input', type: 'date', value: filt.sampai });
    var sel = el('select', { class: 'input' }, el('option', { value: '', text: 'Semua kampanye' }));
    data.kampanye.forEach(function (k) { var o = el('option', { value: k.id, text: k.judul }); if (k.id === filt.kampanye_id) o.selected = true; sel.appendChild(o); });
    var out = el('div');
    var selTim = timSelect(filt.tim_id, true, true);
    function terapkan() {
      filt = { dari: dari.value, sampai: sampai.value, kampanye_id: sel.value, tim_id: selTim.value };
      clearNode(out); out.appendChild(UI.spinner());
      A('reportRows', filt).then(function (r) {
        if (!r.ok) { clearNode(out); return fail(r); }
        rep = r; renderReport(out);
      });
    }
    body.appendChild(el('div', { class: 'card' },
      el('div', { class: 'row' },
        el('div', { class: 'field grow' }, el('label', { text: 'Dari' }), dari),
        el('div', { class: 'field grow' }, el('label', { text: 'Sampai' }), sampai)),
      el('div', { class: 'field' }, el('label', { text: 'Kampanye' }), sel),
      el('div', { class: 'field' }, el('label', { text: 'Tim' }), selTim),
      el('div', { class: 'row wrap' },
        btn('primary grow', 'refresh', 'Tampilkan', terapkan),
        btn('hijau grow', 'download', 'Ekspor Excel', function () { exportExcel(terapkan); })),
      el('div', { style: { marginTop: '10px' } }, btn('pink block', 'trash', 'Hapus laporan...', function () { hapusLaporan(dari.value, sampai.value, sel.value, terapkan); }))));
    body.appendChild(out);
    if (rep) renderReport(out); else terapkan();
  }

  /* hapus laporan per kampanye dan/atau rentang tanggal (khusus admin pusat) */
  function hapusLaporan(d0, s0, k0, sesudah) {
    var form = el('div');
    var dari = el('input', { class: 'input', type: 'date', value: d0 || '' });
    var sampai = el('input', { class: 'input', type: 'date', value: s0 || '' });
    var sel = el('select', { class: 'input' }, el('option', { value: '', text: 'Semua kampanye' }));
    data.kampanye.forEach(function (k) { var o = el('option', { value: k.id, text: k.judul }); if (k.id === k0) o.selected = true; sel.appendChild(o); });
    var info = el('div', { class: 'hint', text: 'Pilih kampanye, atau isi tanggal, atau keduanya.' });
    var err = el('div', { class: 'err-text' });
    var s;
    form.appendChild(el('div', { class: 'hint', text: 'Yang dihapus: catatan mulai, sebar, dan selesai milik semua penyebar pada pilihan di bawah. Tidak bisa dibatalkan. Sebaiknya Ekspor Excel dulu sebagai cadangan.' }));
    form.appendChild(el('div', { class: 'field' }, el('label', { text: 'Kampanye' }), sel));
    form.appendChild(el('div', { class: 'row' },
      el('div', { class: 'field grow' }, el('label', { text: 'Dari tanggal' }), dari),
      el('div', { class: 'field grow' }, el('label', { text: 'Sampai tanggal' }), sampai)));
    form.appendChild(info); form.appendChild(err);
    function param(dry) { return { kampanye_id: sel.value, dari: dari.value, sampai: sampai.value, dry: !!dry }; }
    form.appendChild(el('div', { style: { marginTop: '10px' } }, btn('block pink', 'trash', 'Hapus sekarang', function () {
      err.textContent = '';
      A('deleteReports', param(true)).then(function (c) {
        if (!c.ok) { err.textContent = c.error || 'Gagal.'; return; }
        if (!c.jumlah) { info.textContent = 'Tidak ada catatan yang cocok.'; return; }
        UI.confirmBox('Hapus ' + c.jumlah + ' catatan laporan' + (sel.value ? ' untuk kampanye terpilih' : '') + '? Tidak bisa dibatalkan.', 'Hapus', true).then(function (y) {
          if (!y) return;
          A('deleteReports', param(false)).then(function (r) {
            if (!r.ok) { err.textContent = r.error || 'Gagal.'; return; }
            s.close(); UI.toast(r.jumlah + ' catatan dihapus'); sesudah();
          });
        });
      });
    })));
    s = UI.sheet('Hapus laporan', form);
  }

  function groupRows(r) {
    var map = {}, order = [];
    r.rows.forEach(function (x) {
      var key = x.nomor;
      if (!map[key]) { map[key] = { nama: x.nama, nomor: x.nomor, tim: x.tim, items: [] }; order.push(key); }
      map[key].items.push(x);
    });
    var list = order.map(function (k) { return map[k]; });
    r.penyebar.forEach(function (u) { if (u.aktif && !map[u.nomor]) list.push({ nama: u.nama, nomor: u.nomor, tim: u.tim, items: [] }); });
    list.sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); });
    return list;
  }

  function renderReport(out) {
    clearNode(out);
    var groups = groupRows(rep);
    out.appendChild(el('div', { style: { marginBottom: '12px' } },
      el('span', { class: 'pill ok', text: rep.rows.length + ' sebaran' }),
      el('span', { class: 'pill', text: groups.filter(function (g) { return g.items.length; }).length + ' penyebar aktif melapor' })));
    if (!groups.length) { out.appendChild(el('div', { class: 'empty', text: 'Belum ada data.' })); return; }
    groups.forEach(function (g) {
      var det = el('details', { class: 'card', style: { padding: '10px 14px' } });
      det.appendChild(el('summary', null,
        el('span', { style: { fontWeight: '900' }, text: g.nama }), ' ',
        el('span', { class: 'pill', text: g.tim }),
        el('span', { class: 'pill ' + (g.items.length ? 'ok' : 'bad'), text: g.items.length ? g.items.length + ' sebaran' : 'belum ada' })));
      if (g.items.length) {
        g.items.forEach(function (x) {
          det.appendChild(el('div', { class: 'item' },
            el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: platLabel(x.platform) }), el('div', { class: 'muted small', text: x.kampanye })),
            el('div', { class: 'muted small mono', style: { textAlign: 'right' } }, UI.fmtTanggal(x.tanggal), el('br'), x.jam.substring(0, 5))));
        });
      } else det.appendChild(el('div', { class: 'muted small', text: 'Belum menyebar pada filter ini.' }));
      out.appendChild(det);
    });
  }

  function exportExcel(ensure) {
    if (!rep) return ensure();
    var groups = groupRows(rep);
    UI.toast('Menyiapkan file…');
    A('timStats', { kampanye_id: filt.kampanye_id, dari: filt.dari, sampai: filt.sampai }).then(function (ts) {
      if (!ts.ok) return fail(ts);
      var rows = [['Nama', 'Nomor WA', 'Tim', 'Kampanye', 'Platform', 'Tanggal', 'Jam (WIB)']];
      groups.forEach(function (g) {
        g.items.forEach(function (x) { rows.push([g.nama, g.nomor, g.tim, x.kampanye, platLabel(x.platform), x.tanggal, x.jam]); });
      });
      var rekap = [['Nama', 'Nomor WA', 'Tim', 'Jumlah sebar'].concat(UI.PLAT_ORDER.map(platLabel), ['Sebar terakhir'])];
      groups.forEach(function (g) {
        var c = {}, last = '';
        g.items.forEach(function (x) { c[x.platform] = (c[x.platform] || 0) + 1; var t = x.tanggal + ' ' + x.jam; if (t > last) last = t; });
        rekap.push([g.nama, g.nomor, g.tim, g.items.length].concat(UI.PLAT_ORDER.map(function (p) { return c[p] || 0; }), [last]));
      });
      var rt = [['Tim', 'Ketua', 'Anggota aktif', 'Target selesai', 'Mulai', 'Selesai', '% selesai', 'Total sebaran', 'Penyebar melapor'].concat(UI.PLAT_ORDER.map(platLabel))];
      ts.tim.forEach(function (t) {
        rt.push([t.nama, t.ketua_nama, t.anggota, t.target, t.mulai, t.selesai, pct(t.selesai, t.target) + '%', t.sebar, t.melapor].concat(UI.PLAT_ORDER.map(function (p) { return t.platform[p] || 0; })));
      });
      var bytes = Xlsx.build([
        { name: 'Laporan', widths: [24, 16, 16, 34, 14, 12, 11], rows: rows },
        { name: 'Rekap', widths: [24, 16, 16, 13, 11, 11, 11, 13, 11, 13, 20], rows: rekap },
        { name: 'Rekap Tim', widths: [18, 20, 13, 14, 9, 9, 10, 13, 16, 11, 11, 11, 13, 11, 13], rows: rt }
      ]);
      var d = new Date(), stamp = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      Xlsx.download(bytes, 'laporan-tebar-link_' + stamp + '.xlsx');
      UI.toast('File Excel diunduh (' + (rows.length - 1) + ' baris)');
    });
  }

  /* ================= AKTIVITAS ================= */
  function openActivity() {
    var box = el('div', null, UI.spinner());
    var s = UI.sheet('Aktivitas penyebar', box, {
      onClose: function () {
        var mx = acts.reduce(function (m, a) { return Math.max(m, a.waktu); }, lastSeen);
        lastSeen = mx; UI.store('tebar_admin_seen', lastSeen); render();
      }
    });
    function draw() {
      clearNode(box);
      box.appendChild(el('div', { class: 'row between', style: { marginBottom: '8px' } },
        el('span', { class: 'muted small', text: 'Menampilkan 100 aktivitas terbaru' }),
        btn('small', 'refresh', 'Muat ulang', function () { load(); })));
      if (!acts.length) { box.appendChild(el('div', { class: 'empty', text: 'Belum ada aktivitas.' })); return; }
      var card = el('div', { class: 'card', style: { boxShadow: 'none' } });
      acts.forEach(function (a) {
        var baru = a.waktu > lastSeen, mulai = a.aksi === 'mulai';
        card.appendChild(el('div', { class: 'item' },
          el('div', { class: 'avatar', style: { background: mulai ? 'var(--kuning)' : 'var(--hijau)' }, html: mulai ? icons.send : icons.check }),
          el('div', { class: 'grow' },
            el('div', null, el('b', { text: a.nama }), ' (' + a.tim + ')', mulai ? ' mulai ' : ' menyelesaikan ', el('b', { text: a.kampanye })),
            el('div', { class: 'muted small', text: UI.fmtTanggal(a.tanggal) + ' · ' + a.jam })),
          baru ? el('span', { class: 'badge', text: 'BARU' }) : null));
      });
      box.appendChild(card);
    }
    function load() {
      clearNode(box); box.appendChild(UI.spinner());
      A('activity', { since: 0 }).then(function (r) { if (r.ok) acts = r.aktivitas; else fail(r); draw(); });
    }
    load();
  }

  /* ================= mulai ================= */
  function start() {
    if (!API.terkonfigurasi()) {
      setMain(el('div', null, el('div', { class: 'hero', text: 'Hampir siap.' }),
        el('div', { class: 'card' }, el('h3', { text: 'Backend belum dihubungkan' }),
          el('p', { class: 'muted', text: 'Isi API_URL di js/config.js dengan alamat Web App Google Apps Script, lalu unggah ulang ke GitHub.' }))));
      return;
    }
    if (token && token.exp > Date.now()) loadAll(); else loginView('');
  }
  UI.registerSW();
  start();
})();
