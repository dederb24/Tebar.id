/* user.js — halaman penyebar */
(function () {
  'use strict';
  var UI = window.UI, el = UI.el, icons = UI.icons, API = window.API, CFG = window.TEBAR_CONFIG || {};
  var root = document.getElementById('app');
  var MIN_TUNGGU = 4; // detik minimum antara tekan sebar dan konfirmasi

  var session = UI.store('tebar_user');
  var feed = null;
  var pend = UI.store('tebar_pend') || {};
  var vstate = {};      // status video per kampanye
  var vparts = {};      // file potongan video per kampanye
  var searchOpen = false, searchQ = '';
  var curRoute = '';
  var navHost = document.getElementById('nav');
  function userLinkHint() { return UI.appUrl('index.html') + '?p=penyebar'; }
  function nav(on) {
    if (!navHost) return;
    if (!on) return UI.bottomNav(navHost, null);
    UI.bottomNav(navHost, [
      { icon: 'home', label: 'Beranda', on: on === 'home', onclick: function () { go('#/'); } },
      { icon: 'list', label: 'Riwayat', on: on === 'riwayat', onclick: function () { go('#/riwayat'); } },
      { icon: 'search', label: 'Cari', onclick: function () { searchOpen = !searchOpen; if (!searchOpen) searchQ = ''; go('#/'); if (location.hash === '#/' || !location.hash) homeView(); } },
      { icon: 'gear', label: 'Akun', onclick: openProfile }
    ], { icon: 'arrow', label: 'Lanjut sebar', onclick: lanjut });
  }
  function lanjut() {
    var k = (feed || []).filter(function (x) { return !x.selesai; })[0];
    if (k) go('#/k/' + k.id); else UI.toast(feed && feed.length ? 'Semua kampanye sudah selesai. Terima kasih!' : 'Belum ada kampanye aktif');
  }

  function enc(s) { return encodeURIComponent(s || ''); }
  function setView(node) { while (root.firstChild) root.removeChild(root.firstChild); root.appendChild(node); window.scrollTo(0, 0); }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function iconBtn(name, label, onclick, cls) {
    return el('button', { class: 'iconbtn ' + (cls || ''), 'aria-label': label, title: label, onclick: onclick, html: icons[name] });
  }
  function btn(cls, iconName, label, onclick) {
    return el('button', { class: 'btn ' + cls, onclick: onclick }, iconName ? el('span', { html: icons[iconName], style: { display: 'inline-flex' } }) : null, el('span', { class: 'label', text: label }));
  }
  function pendKey(k, p) { return k.id + ':' + p; }
  function savePend() { UI.store('tebar_pend', pend); }
  function nowHM() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function logout(silent) {
    session = null; feed = null; UI.unstore('tebar_user'); UI.unstore('tebar_pend'); pend = {};
    if (!silent) UI.toast('Anda sudah keluar');
    else UI.toast('Sesi berakhir. Masuk lagi dengan nomor WhatsApp Anda.', true);
    go('#/');
  }

  /* ---------------- muat data ---------------- */
  function loadFeed(silent) {
    return API.call('feed', { nomor: session.nomor, kode: session.kode }).then(function (r) {
      if (r.ok) { feed = r.kampanye; session.nama = r.nama; session.tim = r.tim; UI.store('tebar_user', session); return true; }
      if (r.logout) { logout(true); return false; }
      if (!silent) UI.toast(r.error || 'Gagal memuat kampanye', true);
      return false;
    });
  }

  /* ---------------- tampilan: setup & login ---------------- */
  function setupView() {
    nav(false);
    setView(el('div', null,
      el('div', { class: 'hero', text: 'Hampir siap.' }),
      el('div', { class: 'card' },
        el('h3', { text: 'Backend belum dihubungkan' }),
        el('p', { class: 'muted', text: 'Admin perlu mengisi API_URL di berkas js/config.js dengan alamat Web App dari Google Apps Script, lalu mengunggah ulang ke GitHub.' }))));
  }

  function loginView() {
    nav(false);
    var input = el('input', { class: 'input', type: 'tel', inputmode: 'tel', placeholder: 'Contoh: 08123456789', autocomplete: 'username', 'aria-label': 'Nomor WhatsApp' });
    var kode = el('input', { class: 'input', type: 'password', inputmode: 'numeric', placeholder: 'Kode akses dari admin / ketua tim', autocomplete: 'current-password', 'aria-label': 'Kode akses' });
    var err = el('div', { class: 'err-text' });
    var b = btn('primary block tall', 'check', 'Masuk', submit);
    function submit() {
      var v = input.value.trim(), k = kode.value.trim();
      if (!v || !k) { err.textContent = 'Isi nomor WhatsApp dan kode akses.'; return; }
      b.disabled = true; err.textContent = '';
      API.call('login', { nomor: v, kode: k }).then(function (r) {
        b.disabled = false;
        if (r.ok) { session = { nomor: r.user.nomor, nama: r.user.nama, kode: k }; UI.store('tebar_user', session); go('#/'); }
        else { err.textContent = r.error || 'Gagal masuk'; kode.value = ''; }
      });
    }
    kode.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    setView(el('div', null,
      el('div', { class: 'topbar' }),
      el('div', { class: 'hero' }, 'Sebar link.', el('br'), 'Lapor otomatis.'),
      el('div', { class: 'card' },
        el('div', { class: 'field' }, el('label', { text: 'Nomor WhatsApp Anda' }), input),
        el('div', { class: 'field' }, el('label', { text: 'Kode akses' }), kode),
        b, err,
        el('p', { class: 'muted small', text: 'Nomor harus didaftarkan admin atau ketua tim. Kode akses dikirim ke WhatsApp Anda. Setelah masuk, HP ini akan mengingat Anda.' })),
      el('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '14px' } }, el('a', { href: 'index.html?pilih=1', text: 'Ganti peran' }))));
  }

  /* ---------------- beranda ---------------- */
  function homeView() {
    curRoute = 'home';
    if (!feed) {
      nav(false);
      setView(el('div', null, UI.spinner()));
      loadFeed().then(function (ok) { if (ok && curRoute === 'home') homeView(); else if (!ok && session) renderRetry(); });
      return;
    }
    var gridBox = el('div');
    function renderGrid() {
      while (gridBox.firstChild) gridBox.removeChild(gridBox.firstChild);
      var list = feed.filter(function (k) { return !searchQ || k.judul.toLowerCase().indexOf(searchQ.toLowerCase()) >= 0; });
      if (!list.length) {
        gridBox.appendChild(el('div', { class: 'empty', text: feed.length ? 'Tidak ada kampanye yang cocok.' : 'Belum ada kampanye aktif. Kampanye baru dari admin akan muncul di sini.' }));
        return;
      }
      var g = el('div', { class: 'cats' });
      list.forEach(function (k, i) { g.appendChild(folderCard(k, i)); });
      gridBox.appendChild(g);
    }
    var total = feed.length, selesai = feed.filter(function (k) { return k.selesai; }).length;
    var pct = total ? Math.round(selesai / total * 100) : 0;
    var baruN = feed.filter(function (k) { return !k.mulai && UI.isBaru(k.dibuat); }).length;
    var belum = feed.filter(function (k) { return !k.selesai; }).length;
    var tim = session.tim && session.tim !== 'Tanpa tim' ? ' · ' + session.tim : '';
    var refreshBtn = iconBtn('refresh', 'Muat ulang', function () {
      refreshBtn.disabled = true;
      loadFeed().then(function () { if (curRoute === 'home') homeView(); });
    });
    var searchInput = el('input', {
      class: 'input', type: 'search', placeholder: 'Cari kampanye', value: searchQ, 'aria-label': 'Cari kampanye',
      oninput: function (e) { searchQ = e.target.value; renderGrid(); }
    });
    var judulList = el('div', { class: 'section-title' }, el('span', { text: 'Kampanye untuk disebar' }));
    var view = el('div', null,
      UI.header({ nama: session.nama, sub: 'Penyebar' + tim, right: [refreshBtn] }),
      UI.progressCard({
        pct: pct, small: 'Progres Sebaran Kamu',
        strong: [el('em', { text: String(selesai) }), ' dari ' + total + ' kampanye ', el('span', { text: 'selesai' })],
        goLabel: belum ? 'Lanjut sebar' : 'Selesai semua', onGo: lanjut, goDisabled: !belum
      }),
      el('div', { class: 'section-title', text: 'Menu Utama' }),
      UI.menu([
        { icon: 'folder', label: 'Kampanye', on: true, badge: baruN || '', onclick: function () { judulList.scrollIntoView({ behavior: 'smooth' }); } },
        { icon: 'list', label: 'Riwayat', onclick: function () { go('#/riwayat'); } },
        { icon: 'search', label: 'Cari', onclick: function () { searchOpen = !searchOpen; if (!searchOpen) searchQ = ''; homeView(); } },
        { icon: 'gear', label: 'Akun', onclick: openProfile }
      ]),
      searchOpen ? el('div', { style: { marginTop: '14px' } }, searchInput) : null,
      judulList,
      gridBox);
    setView(view);
    nav('home');
    renderGrid();
    if (searchOpen) searchInput.focus();
  }

  function renderRetry() {
    setView(el('div', null,
      el('div', { class: 'hero', text: 'Gagal memuat.' }),
      btn('primary block', 'refresh', 'Coba lagi', function () { homeView(); })));
  }



  function folderCard(k, i) {
    var baru = !k.mulai && UI.isBaru(k.dibuat);
    var tag = k.selesai ? ['SELESAI', 'hijau'] : (baru ? ['NEW', ''] : (k.mulai ? ['BERJALAN', 'kuning'] : null));
    var tot = k.platform.length || 1;
    return UI.catCard({
      title: k.judul, i: i, done: k.selesai, thumb: k.selesai ? '' : UI.coverUrl(k),
      left: k.done.length + '/' + k.platform.length + ' platform', pct: Math.round(k.done.length * 100 / tot),
      tag: tag && tag[0], tagCls: tag && tag[1], onclick: function () { go('#/k/' + k.id); }
    });
  }

  function openProfile() {
    var body = el('div', { class: 'stack' },
      el('div', { class: 'row' }, el('div', { class: 'avatar', text: UI.initial(session.nama) }),
        el('div', { class: 'grow' }, el('div', { style: { fontWeight: '900', fontSize: '18px' }, text: session.nama || '-' }), el('div', { class: 'muted', text: '+' + session.nomor }))),
      el('p', { class: 'muted small', text: 'Tips: pilih "Tambahkan ke layar utama" di menu browser agar aplikasi ini terbuka seperti aplikasi biasa.' }));
    var s;
    body.appendChild(btn('pink block', 'logout', 'Keluar dari HP ini', function () {
      UI.confirmBox('Keluar dari akun ini di HP ini?', 'Keluar', true).then(function (y) { if (y) { s.close(); logout(); } });
    }));
    s = UI.sheet('Profil', body);
  }

  /* ---------------- riwayat ---------------- */
  function historyView() {
    curRoute = 'riwayat';
    nav('riwayat');
    var list = el('div', null, UI.spinner());
    setView(el('div', null,
      el('div', { class: 'topbar' }, btn('small', 'back', 'Kembali', function () { go('#/'); })),
      el('div', { class: 'hero', text: 'Riwayat saya' }), list));
    API.call('history', { nomor: session.nomor, kode: session.kode }).then(function (r) {
      while (list.firstChild) list.removeChild(list.firstChild);
      if (!r.ok) { if (r.logout) return logout(true); list.appendChild(el('div', { class: 'empty', text: r.error || 'Gagal memuat' })); return; }
      if (!r.riwayat.length) { list.appendChild(el('div', { class: 'empty', text: 'Belum ada sebaran tercatat.' })); return; }
      var lastDate = '', card = null;
      r.riwayat.forEach(function (x) {
        if (x.tanggal !== lastDate) {
          lastDate = x.tanggal;
          list.appendChild(el('div', { class: 'section-title', text: UI.fmtTanggal(x.tanggal) }));
          card = el('div', { class: 'card' }); list.appendChild(card);
        }
        var meta = UI.PLAT[x.platform] || { label: x.platform };
        card.appendChild(el('div', { class: 'item' },
          el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: x.kampanye }), el('div', { class: 'muted', text: meta.label })),
          el('span', { class: 'pill', text: x.jam })));
      });
    });
  }

  /* ---------------- detail kampanye ---------------- */
  function linksOf(k) { return (k.links && k.links.length) ? k.links : (k.link_post ? [k.link_post] : []); }
  function shareText(k) {
    var l = linksOf(k).join('\n');
    return (k.caption ? k.caption + (l ? '\n\n' : '') : '') + l;
  }

  function detailView(id) {
    curRoute = 'detail';
    nav(false);
    if (!feed) {
      setView(el('div', null, UI.spinner()));
      loadFeed().then(function (ok) { if (ok) detailView(id); else if (session) go('#/'); });
      return;
    }
    var k = feed.filter(function (x) { return x.id === id; })[0];
    if (!k) { UI.toast('Kampanye tidak ditemukan atau sudah ditutup', true); go('#/'); return; }

    var total = k.platform.length, pct = Math.round(k.done.length / total * 100);
    var view = el('div', null,
      el('div', { class: 'topbar' }, btn('small', 'back', 'Kembali', function () { go('#/'); }),
        k.selesai ? el('span', { class: 'badge hijau', text: 'SELESAI' }) : null),
      el('div', { class: 'hero', style: { fontSize: '30px' }, text: k.judul }),
      el('div', { class: 'card' },
        el('div', { class: 'big', style: { fontWeight: '900' }, text: k.done.length + ' dari ' + total + ' platform sudah disebar' }),
        el('div', { class: 'bar' }, el('i', { class: pct ? '' : 'zero', style: { width: pct + '%' } }))));

    var cv = UI.coverUrl(k);
    if (cv) {
      var cimg = el('img', { class: 'cover', src: cv, alt: '' });
      cimg.addEventListener('error', function () { cimg.remove(); });
      view.insertBefore(cimg, view.children[2]);
    }
    var links = linksOf(k);
    if (links.length) {
      var lc = el('div', { class: 'card' }, el('h3', { text: links.length > 1 ? 'Link postingan (' + links.length + ')' : 'Link postingan' }));
      links.forEach(function (u, i) {
        var inf = UI.linkInfo(u), pv = UI.previewBox(u);
        lc.appendChild(el('div', { style: { marginBottom: i < links.length - 1 ? '16px' : '0', paddingBottom: i < links.length - 1 ? '14px' : '0', borderBottom: i < links.length - 1 ? '2px dashed #bbb' : '0' } },
          el('div', { class: 'muted small', style: { fontWeight: '800', marginBottom: '4px' }, text: (links.length > 1 ? (i + 1) + '. ' : '') + inf.nama }),
          el('div', { class: 'linkbox', text: u }),
          el('div', { class: 'row wrap', style: { marginTop: '8px' } },
            el('a', { class: 'btn small', href: u, target: '_blank', rel: 'noopener' }, el('span', { html: icons.link, style: { display: 'inline-flex' } }), 'Buka'),
            btn('small', 'copy', 'Salin', function () { UI.copyText(u).then(function (ok) { UI.toast(ok ? 'Link disalin' : 'Gagal menyalin', !ok); }); }),
            pv ? pv.button : null),
          pv ? pv.area : null));
      });
      view.appendChild(lc);
    }
    if (k.caption) {
      view.appendChild(el('div', { class: 'card' },
        el('h3', { text: 'Caption' }),
        el('div', { class: 'caption-box', text: k.caption }),
        el('div', { style: { marginTop: '10px' } },
          btn('small primary', 'copy', 'Salin caption', function () { UI.copyText(k.caption).then(function (ok) { UI.toast(ok ? 'Caption disalin' : 'Gagal menyalin', !ok); }); }))));
    }

    view.appendChild(el('div', { class: 'section-title', text: 'Sebar ke' }));
    UI.PLAT_ORDER.forEach(function (p) {
      if (k.platform.indexOf(p) < 0) return;
      view.appendChild(p === 'whatsapp' && k.punya_video ? whatsappVideoCard(k) : platformRow(k, p));
    });
    if (k.selesai) view.appendChild(el('div', { class: 'card hijau-muda' }, el('b', { text: 'Semua platform sudah disebar. Terima kasih!' })));
    setView(view);
  }

  function confirmButton(k, p, ts) {
    var b = btn('hijau block tall', 'check', 'Sudah saya sebar', function () { confirmShare(k, p, b); });
    var label = b.querySelector('.label'), iv = null;
    function upd() {
      var left = Math.ceil(MIN_TUNGGU - (Date.now() - ts) / 1000);
      if (left > 0) { b.disabled = true; label.textContent = 'Tunggu ' + left + ' dtk'; }
      else { b.disabled = false; label.textContent = 'Sudah saya sebar'; if (iv) clearInterval(iv); }
    }
    upd();
    if (b.disabled) iv = setInterval(upd, 500);
    return b;
  }

  function platformRow(k, p) {
    var meta = UI.PLAT[p], done = k.done.indexOf(p) >= 0, ts = pend[pendKey(k, p)];
    if (done) {
      return el('div', { class: 'plat done' },
        el('div', null, el('div', { class: 'nm' }, UI.platIcon(p, true), meta.label), el('div', { class: 'muted', style: { marginTop: '4px' }, text: 'Sudah disebar' + (k.doneAt && k.doneAt[p] ? ' jam ' + k.doneAt[p] : '') })),
        el('span', { class: 'iconbtn', style: { background: 'var(--hijau)', boxShadow: 'none', cursor: 'default' }, html: icons.check }));
    }
    if (ts) {
      return el('div', { class: 'card' },
        el('div', { class: 'nm', style: { fontWeight: '900', fontSize: '18px', marginBottom: '6px' } }, UI.platIcon(p, true), meta.label),
        el('p', { class: 'muted', text: 'Setelah selesai membagikan, tekan tombol di bawah supaya tercatat.' }),
        confirmButton(k, p, ts),
        el('div', { style: { marginTop: '10px' } }, btn('small', 'share', 'Buka ' + meta.label + ' lagi', function () { doShare(k, p, true); })));
    }
    return el('div', { class: 'plat' },
      el('div', { class: 'nm' }, UI.platIcon(p, true), meta.label),
      el('button', { class: 'btn', style: { background: meta.color, color: meta.text }, onclick: function () { doShare(k, p); } },
        UI.platIcon(p), 'Sebar'));
  }

  function doShare(k, p, reopen) {
    var text = shareText(k), links = linksOf(k), url = links[0], target = '';
    if (p === 'facebook') {
      UI.copyText(text);
      target = url ? 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url) : 'https://www.facebook.com/';
      UI.toast(links.length > 1 ? 'Caption dan semua link disalin. Facebook hanya menerima satu link, tempel sisanya.' : 'Caption disalin. Tempel di Facebook bila kolomnya kosong.');
    } else if (p === 'whatsapp') {
      target = UI.waPilihChat(text);
    } else if (p === 'tiktok') {
      UI.copyText(text);
      target = 'https://www.tiktok.com/';
      UI.toast('Link & caption disalin. Tempel di TikTok.');
    } else if (p === 'threads') {
      UI.copyText(text);
      target = 'https://www.threads.net/intent/post?text=' + enc(text);
    } else if (p === 'youtube') {
      UI.copyText(text);
      target = 'https://www.youtube.com/';
      UI.toast('Caption dan link disalin. Di YouTube pilih Buat > Buat postingan, lalu tempel.');
    } else if (p === 'twitter') {
      target = 'https://x.com/intent/post?text=' + enc((k.caption || '') + (links.length > 1 ? '\n' + links.slice(1).join('\n') : '')) + (url ? '&url=' + enc(url) : '');
    }
    if (target) window.open(target, '_blank', 'noopener');
    if (!reopen) markPending(k, p);
  }

  function markPending(k, p) {
    pend[pendKey(k, p)] = Date.now(); savePend();
    API.call('start', { nomor: session.nomor, kode: session.kode, kampanye_id: k.id }).then(function (r) {
      if (r.logout) logout(true); else if (r.ok) k.mulai = true;
    });
    if (curRoute === 'detail') detailView(k.id);
  }

  function confirmShare(k, p, b) {
    b.disabled = true;
    API.call('report', { nomor: session.nomor, kode: session.kode, kampanye_id: k.id, platform: p }).then(function (r) {
      if (r.ok) {
        delete pend[pendKey(k, p)]; savePend();
        k.done = r.done || k.done; k.doneAt = k.doneAt || {}; k.doneAt[p] = nowHM(); k.mulai = true;
        if (r.selesai) k.selesai = true;
        UI.toast(r.selesai ? 'Kampanye selesai. Terima kasih!' : 'Tercatat. Terima kasih!');
        if (curRoute === 'detail') detailView(k.id);
      } else {
        b.disabled = false;
        if (r.logout) logout(true); else UI.toast(r.error || 'Gagal mencatat', true);
      }
    });
  }

  /* ---------------- WhatsApp + video ---------------- */
  function b64ToBytes(s) {
    var bin = atob(s), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function fetchVideo(kid, onProgress) {
    return API.call('video', { nomor: session.nomor, kode: session.kode, kampanye_id: kid, i: 0 }, 120000).then(function (r0) {
      if (!r0.ok) throw new Error(r0.error || 'Gagal mengunduh video');
      var out = new Uint8Array(r0.size), step = r0.chunk_bytes || 3 * 1024 * 1024, got = 0;
      function put(r) { var u = b64ToBytes(r.chunk); out.set(u, r.i * step); got++; onProgress(Math.round(got / r0.total * 100)); }
      put(r0);
      var next = 1, failed = null;
      function worker() {
        if (failed || next >= r0.total) return Promise.resolve();
        var i = next++;
        return API.call('video', { nomor: session.nomor, kode: session.kode, kampanye_id: kid, i: i }, 120000).then(function (r) {
          if (!r.ok) { failed = new Error(r.error || 'Gagal mengunduh video'); return; }
          put(r);
        }).then(worker);
      }
      return Promise.all([worker(), worker()]).then(function () {
        if (failed) throw failed;
        return { bytes: out, mime: r0.mime || 'video/mp4', nama: r0.nama || '' };
      });
    });
  }
  function safeName(s) { return String(s || 'video').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40) || 'video'; }
  function fmtDur(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function fmtMB(n) { return (n / 1048576).toFixed(1) + ' MB'; }

  function prepareVideo(k, rerender) {
    vstate[k.id] = { status: 'loading', pct: 0 }; rerender();
    fetchVideo(k.id, function (p) { vstate[k.id].pct = p; rerender(); }).then(function (res) {
      var base = safeName(k.judul), parts = [], note = '', ab = res.bytes.buffer;
      var canSplit = /mp4|quicktime|m4v/i.test(res.mime);
      try {
        if (!canSplit) throw new Error('format ' + res.mime);
        var sp = window.Mp4Split.split(ab, CFG.PART_SECONDS || 60);
        parts = sp.map(function (x, i) {
          return { file: new File([x.data], sp.length > 1 ? base + '_bagian' + (i + 1) + '.mp4' : base + '.mp4', { type: 'video/mp4' }), dur: x.duration };
        });
      } catch (e) {
        parts = [{ file: new File([res.bytes], base + '.mp4', { type: res.mime || 'video/mp4' }), dur: 0 }];
        note = 'Video tidak bisa dipotong otomatis (' + e.message + '), jadi dibagikan utuh.';
      }
      vparts[k.id] = { parts: parts, note: note };
      vstate[k.id] = { status: 'ready' }; rerender();
    }).catch(function (e) {
      vstate[k.id] = { status: 'error', error: e.message || 'Gagal menyiapkan video' }; rerender();
    });
  }

  function downloadFile(file) {
    var url = URL.createObjectURL(file), a = el('a', { href: url, download: file.name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }

  function sharePart(k, file) {
    var data = { files: [file], text: shareText(k) };
    if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      navigator.share(data).then(function () { markPending(k, 'whatsapp'); }).catch(function (e) {
        if (e && e.name === 'AbortError') return;
        UI.toast('Menu bagikan gagal dibuka. Pakai tombol Unduh lalu kirim dari galeri.', true);
      });
    } else {
      downloadFile(file);
      UI.toast('HP ini belum mendukung bagikan langsung. Video diunduh, kirim dari galeri WhatsApp.');
      markPending(k, 'whatsapp');
    }
  }

  function whatsappVideoCard(k) {
    var done = k.done.indexOf('whatsapp') >= 0, ts = pend[pendKey(k, 'whatsapp')];
    var card = el('div', { class: 'card' + (done ? ' hijau-muda' : '') });
    if (done) {
      card.appendChild(el('div', { class: 'row between' },
        el('div', null, el('div', { class: 'nm', style: { fontWeight: '900', fontSize: '18px' } }, UI.platIcon('whatsapp', true), 'WhatsApp'),
          el('div', { class: 'muted', style: { marginTop: '4px' }, text: 'Sudah disebar' + (k.doneAt && k.doneAt.whatsapp ? ' jam ' + k.doneAt.whatsapp : '') })),
        el('span', { class: 'iconbtn', style: { background: 'var(--hijau)', boxShadow: 'none', cursor: 'default' }, html: icons.check })));
      return card;
    }
    card.appendChild(el('div', { class: 'nm', style: { fontWeight: '900', fontSize: '18px', marginBottom: '6px' } }, UI.platIcon('whatsapp', true), 'WhatsApp (video)'));
    var area = el('div', { class: 'stack' });
    card.appendChild(area);

    function render() {
      while (area.firstChild) area.removeChild(area.firstChild);
      var st = vstate[k.id] || { status: 'idle' };
      if (st.status === 'idle') {
        area.appendChild(el('p', { class: 'muted', text: 'Video diunduh dulu, lalu dipotong otomatis menjadi bagian-bagian berdurasi maksimal ' + (CFG.PART_SECONDS || 60) + ' detik.' }));
        area.appendChild(btn('primary block tall', 'video', 'Siapkan video', function () { prepareVideo(k, render); }));
      } else if (st.status === 'loading') {
        area.appendChild(el('p', { class: 'muted', text: 'Mengunduh video… ' + st.pct + '% (jangan tutup halaman ini)' }));
        area.appendChild(el('div', { class: 'bar' }, el('i', { class: st.pct ? '' : 'zero', style: { width: st.pct + '%' } })));
      } else if (st.status === 'error') {
        area.appendChild(el('div', { class: 'err-text', text: st.error }));
        area.appendChild(btn('primary block', 'refresh', 'Coba lagi', function () { prepareVideo(k, render); }));
      } else {
        var vp = vparts[k.id];
        area.appendChild(el('p', { class: 'muted', text: vp.parts.length > 1 ? 'Video terbagi menjadi ' + vp.parts.length + ' bagian. Bagikan satu per satu ke WhatsApp:' : 'Video siap dibagikan:' }));
        vp.parts.forEach(function (x, i) {
          var vbox = el('div');
          var playBtn = el('button', { class: 'iconbtn', style: { width: '40px', height: '40px', boxShadow: '2px 3px 0 var(--ink)', background: 'var(--kuning)' }, 'aria-label': 'Putar bagian ' + (i + 1), html: icons.play });
          playBtn.addEventListener('click', function () {
            if (vbox.firstChild) { URL.revokeObjectURL(vbox.firstChild.src); vbox.removeChild(vbox.firstChild); return; }
            var v = el('video', { class: 'pv', controls: true, playsinline: true, preload: 'metadata' });
            v.src = URL.createObjectURL(x.file);
            vbox.appendChild(v);
            var pr = v.play(); if (pr && pr.catch) pr.catch(function () { /* user menekan putar sendiri */ });
          });
          area.appendChild(el('div', { style: { borderBottom: '2px dashed #bbb', paddingBottom: '10px' } },
            el('div', { class: 'row' },
              el('div', { class: 'grow' },
                el('div', { style: { fontWeight: '800' }, text: vp.parts.length > 1 ? 'Bagian ' + (i + 1) : 'Video' }),
                el('div', { class: 'muted small', text: (x.dur ? fmtDur(x.dur) + ' · ' : '') + fmtMB(x.file.size) })),
              playBtn,
              btn('small ungu', 'share', 'Bagikan', function () { sharePart(k, x.file); }),
              el('button', { class: 'iconbtn', style: { width: '40px', height: '40px', boxShadow: '2px 3px 0 var(--ink)' }, 'aria-label': 'Unduh bagian ' + (i + 1), html: icons.download, onclick: function () { downloadFile(x.file); } })),
            vbox));
        });
        if (vp.note) area.appendChild(el('p', { class: 'muted small', text: vp.note }));
      }
      if (k.caption) area.appendChild(btn('small', 'copy', 'Salin caption', function () { UI.copyText(k.caption).then(function (ok) { UI.toast(ok ? 'Caption disalin' : 'Gagal menyalin', !ok); }); }));
      if (ts) {
        area.appendChild(el('p', { class: 'muted', text: 'Setelah semua bagian terkirim, tekan tombol di bawah supaya tercatat.' }));
        area.appendChild(confirmButton(k, 'whatsapp', ts));
      }
      area.appendChild(btn('small', 'send', 'Kirim teks saja (tanpa video)', function () { doShare(k, 'whatsapp', !!ts); }));
    }
    render();
    return card;
  }

  /* ---------------- router ---------------- */
  function route() {
    if (!API.terkonfigurasi()) return setupView();
    if (!session) return loginView();
    var h = location.hash || '#/', m;
    if (h === '#/riwayat') return historyView();
    if ((m = /^#\/k\/(.+)$/.exec(h))) return detailView(decodeURIComponent(m[1]));
    return homeView();
  }
  window.addEventListener('hashchange', route);

  function autoRefresh() {
    if (!session || document.hidden || curRoute !== 'home') return;
    loadFeed(true).then(function (ok) { if (ok && curRoute === 'home' && !searchOpen) homeView(); });
  }
  setInterval(autoRefresh, 120000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) autoRefresh(); });

  UI.registerSW();
  route();
})();
