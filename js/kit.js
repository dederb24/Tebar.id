/* kit.js — komponen tampilan bersama (header, kartu progres, menu, navigasi bawah, tambah penyebar, kode akses) */
(function (w) {
  'use strict';
  var UI = w.UI, el = UI.el, icons = UI.icons;
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  icons.arrow = svg('<path d="M5 12h14M13 6l6 6-6 6"/>');
  icons.home = svg('<path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z"/>');
  icons.key = svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>');
  icons.contact = svg('<circle cx="12" cy="9" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>');
  icons.list = svg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>');
  icons.user = icons.user || icons.contact;

  var GRADS = [
    'linear-gradient(135deg,#1B3868,#11264B)', 'linear-gradient(135deg,#2F7BF5,#1E56C4)', 'linear-gradient(135deg,#6C5CE7,#3B2FA8)',
    'linear-gradient(135deg,#0E9AA7,#0B5F74)', 'linear-gradient(135deg,#E8590C,#A33A05)', 'linear-gradient(135deg,#D6336C,#8F1D49)'
  ];
  var TILE_G = ['linear-gradient(135deg,#2F7BF5,#58A3FF)', 'linear-gradient(135deg,#22C55E,#16A34A)', 'linear-gradient(135deg,#7C6CF2,#5B4BD6)', 'linear-gradient(135deg,#F59E0B,#D97706)', 'linear-gradient(135deg,#EF4D6A,#C81E48)', 'linear-gradient(135deg,#0EA5E9,#0369A1)'];

  function ring(pct) {
    var c = 2 * Math.PI * 34, wrap = el('div', { class: 'ring' });
    wrap.innerHTML = '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="9"/>' +
      '<circle cx="40" cy="40" r="34" fill="none" stroke="#22C55E" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (c * pct / 100).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg>';
    wrap.appendChild(el('b', { text: pct + '%' }));
    return wrap;
  }
  /* header gradasi: {nama, sub, right:[node], title, slim} */
  function header(o) {
    var h = el('div', { class: 'hdr' + (o.slim ? ' slim' : '') });
    h.appendChild(el('div', { class: 'hdr-row' },
      el('div', { class: 'hav', text: UI.initial(o.nama || '?') }),
      el('div', { class: 'hi' }, el('b', { text: o.title || ('Halo ' + (o.nama || '') + ',') }), el('span', { text: o.sub || '' })),
      el('div', { class: 'right' }, o.right || [])));
    return h;
  }
  /* kartu progres: {pct, small, strong:[node], goLabel, onGo, goDisabled} */
  function progressCard(o) {
    var pct = Math.max(0, Math.min(100, o.pct || 0));
    var c = el('div', { class: 'pcard' },
      el('div', { class: 'prow' }, ring(pct),
        el('div', { class: 'pt' }, el('small', { text: o.small }), el('strong', null, o.strong || []),
          el('div', { class: 'bar' }, el('i', { class: pct ? '' : 'zero', style: { width: pct + '%' } })))));
    if (o.onGo) {
      var g = el('button', { class: 'pgo', onclick: o.onGo }, el('span', { text: o.goLabel }), el('i', { html: icons.arrow }));
      if (o.goDisabled) g.disabled = true;
      c.appendChild(g);
    }
    return c;
  }
  /* menu ikon 4 kolom: [{icon,label,onclick,badge,badgeCls,on}] */
  function menu(items) {
    var g = el('div', { class: 'menu' });
    items.forEach(function (it, i) {
      var t = el('button', { class: 'tile' + (it.on ? ' on' : ''), onclick: it.onclick },
        el('span', { class: 'ti', style: { '--g': TILE_G[i % TILE_G.length] }, html: icons[it.icon] }), it.label);
      if (it.badge) t.appendChild(el('span', { class: 'nb ' + (it.badgeCls || ''), text: String(it.badge) }));
      g.appendChild(t);
    });
    return g;
  }
  /* kartu kampanye gradasi: {title, left, pct, tag, tagCls, thumb, onclick, i, done, snap} */
  function catCard(o) {
    var c = el('button', { class: 'cat' + (o.done ? ' done' : '') + (o.snap ? ' snap' : ''), style: o.done ? {} : { '--cg': GRADS[(o.i || 0) % GRADS.length] }, onclick: o.onclick });
    if (o.thumb) { var im = el('img', { class: 'thumbc', src: o.thumb, alt: '', loading: 'lazy' }); im.addEventListener('error', function () { im.remove(); }); c.appendChild(im); }
    c.appendChild(el('div', { class: 'ct', text: o.title, style: o.thumb ? { paddingRight: '56px' } : {} }));
    c.appendChild(el('div', { class: 'cm' }, el('span', { text: o.left || '' }), o.tag ? el('span', { class: 'tag ' + (o.tagCls || ''), text: o.tag }) : null));
    c.appendChild(el('div', { class: 'bar' }, el('i', { class: o.pct ? '' : 'zero', style: { width: (o.pct || 0) + '%' } })));
    return c;
  }
  /* navigasi bawah: 4 item + tombol tengah */
  function bottomNav(host, items, fab) {
    while (host.firstChild) host.removeChild(host.firstChild);
    if (!items) return;
    var inn = el('div', { class: 'in' });
    function nv(it) {
      var b = el('button', { class: 'nv' + (it.on ? ' on' : ''), onclick: it.onclick, 'aria-label': it.label }, el('span', { html: icons[it.icon], style: { display: 'inline-flex' } }), it.label);
      if (it.badge) b.appendChild(el('span', { class: 'nvb', text: String(it.badge) }));
      return b;
    }
    inn.appendChild(nv(items[0])); inn.appendChild(nv(items[1]));
    inn.appendChild(el('span'));
    inn.appendChild(nv(items[2])); inn.appendChild(nv(items[3]));
    inn.appendChild(el('button', { class: 'fab', 'aria-label': fab.label, title: fab.label, onclick: fab.onclick, html: icons[fab.icon] }));
    host.appendChild(inn);
  }

  /* ---------- kontak & daftar ---------- */
  var kontakOK = !!(navigator.contacts && w.ContactsManager);
  function pilihKontak(multiple) {
    return navigator.contacts.select(['name', 'tel'], { multiple: !!multiple }).then(function (list) {
      return list.map(function (c) { return { nama: ((c.name && c.name[0]) || '').replace(/[|\n]/g, ' ').trim(), nomor: (c.tel && c.tel[0]) || '' }; })
        .filter(function (x) { return x.nomor; });
    });
  }
  function parseLines(text) {
    var list = [], bad = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var m = line.match(/(\+?\d[\d\s\-().]{7,}\d)/);
      if (!m) { bad.push(line); return; }
      var nama = line.replace(m[1], ' ').replace(/[|,;\t:]+/g, ' ').replace(/\s+/g, ' ').trim();
      list.push({ nama: nama, nomor: m[1] });
    });
    return { list: list, bad: bad };
  }

  /* ---------- kode akses ---------- */
  function pesanAkses(nama, nomor, kode, link) {
    return 'Halo ' + nama + ', ini akses Tebar Link kamu:\n' + link + '\nNomor: ' + nomor + '\nKode akses: ' + kode + '\n\nMasuk dengan nomor dan kode ini. Jangan dibagikan ke orang lain.';
  }
  function waBtn(nomor, text, label) {
    return el('a', { class: 'btn small primary', href: UI.waLink(nomor, text), target: '_blank', rel: 'noopener' }, el('span', { html: icons.send, style: { display: 'inline-flex' } }), label || 'Kirim WA');
  }
  /* hasil penambahan: daftar yang berhasil + tombol kirim kode per orang */
  function hasilTambah(r, link, badExtra) {
    var bad = (r.tidak_valid || []).concat(badExtra || []);
    var box = el('div', { class: 'stack' },
      el('div', { class: 'ok-text', text: 'Ditambahkan: ' + r.ditambah.length }),
      r.duplikat.length ? el('div', { class: 'muted', text: 'Sudah terdaftar (dilewati ' + r.duplikat.length + '): ' + r.duplikat.join('; ') }) : null,
      bad.length ? el('div', { class: 'err-text', text: 'Nomor tidak valid (' + bad.length + '): ' + bad.join('; ') }) : null);
    var s;
    if (r.akses && r.akses.length) {
      box.appendChild(el('p', { class: 'muted small', text: 'Setiap penyebar punya kode akses. Kirim lewat WhatsApp supaya mereka bisa masuk dengan nomor + kode.' }));
      var card = el('div', { class: 'card', style: { boxShadow: 'none', marginBottom: 0 } });
      r.akses.forEach(function (a) {
        card.appendChild(el('div', { class: 'item' },
          el('div', { class: 'grow' }, el('div', { style: { fontWeight: '800' }, text: a.nama }), el('div', { class: 'muted small mono', text: '+' + a.nomor + ' · kode ' + a.kode })),
          waBtn(a.nomor, pesanAkses(a.nama, a.nomor, a.kode, link))));
      });
      box.appendChild(card);
      var semua = r.akses.map(function (a) { return a.nama + ' | +' + a.nomor + ' | ' + a.kode; }).join('\n');
      box.appendChild(el('button', { class: 'btn block', onclick: function () { UI.copyText(semua).then(function (ok) { UI.toast(ok ? 'Daftar kode disalin' : 'Gagal menyalin', !ok); }); } },
        el('span', { html: icons.copy, style: { display: 'inline-flex' } }), 'Salin semua nomor + kode'));
    }
    box.appendChild(el('button', { class: 'btn primary block', onclick: function () { s.close(); } }, 'Oke'));
    s = UI.sheet('Hasil penambahan', box);
  }
  /* kartu "tambah penyebar": o = {kirim(list)->Promise, link, extra(node), onSelesai, judul} */
  function formTambah(o) {
    var ta = el('textarea', { class: 'input', placeholder: 'Satu orang per baris:\nBudi | 08123456789\nSiti | 0823-4567-890' });
    var b = el('button', { class: 'btn primary block' }, el('span', { html: icons.plus, style: { display: 'inline-flex' } }), 'Tambahkan penyebar');
    var card = el('div', { class: 'card' }, el('h3', { text: o.judul || 'Tambah penyebar' }));
    if (kontakOK) {
      card.appendChild(el('div', { style: { marginBottom: '12px' } }, el('button', { class: 'btn block ungu', onclick: function () {
        pilihKontak(true).then(function (list) {
          if (!list.length) return UI.toast('Tidak ada kontak bernomor yang dipilih', true);
          ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + list.map(function (x) { return x.nama + ' | ' + x.nomor; }).join('\n');
          UI.toast(list.length + ' kontak dimasukkan. Periksa lalu tekan Tambahkan.');
        }).catch(function () { /* dibatalkan */ });
      } }, el('span', { html: icons.contact, style: { display: 'inline-flex' } }), 'Ambil dari kontak HP')));
    } else {
      card.appendChild(el('p', { class: 'muted small', text: 'Ambil dari kontak hanya tersedia di Chrome Android. Gunakan tempel daftar di bawah.' }));
    }
    if (o.extra) card.appendChild(o.extra);
    card.appendChild(el('div', { class: 'field' }, el('label', { text: 'Tempel daftar (nama + nomor WhatsApp)' }), ta));
    card.appendChild(b);
    b.addEventListener('click', function () {
      var p = parseLines(ta.value);
      if (!p.list.length && !p.bad.length) return UI.toast('Daftar masih kosong', true);
      b.disabled = true;
      o.kirim(p.list).then(function (r) {
        b.disabled = false;
        if (!r || !r.ok) { if (r && r.auth !== false) UI.toast((r && r.error) || 'Gagal menambah', true); return; }
        ta.value = '';
        hasilTambah(r, o.link, p.bad);
        if (o.onSelesai) o.onSelesai(r);
      });
    });
    return card;
  }
  /* sheet kode akses seorang penyebar: o = {nama, nomor, kode, link, baru()->Promise<kode|null>, onUbah} */
  function kodeSheet(o) {
    var s, kd = el('div', { class: 'kode', text: o.kode || '—' }), area = el('div'), cur = o.kode;
    function wa() {
      while (area.firstChild) area.removeChild(area.firstChild);
      if (cur) area.appendChild(el('div', { class: 'row wrap' }, waBtn(o.nomor, pesanAkses(o.nama, o.nomor, cur, o.link), 'Kirim lewat WhatsApp'),
        el('button', { class: 'btn small', onclick: function () { UI.copyText(cur).then(function (ok) { UI.toast(ok ? 'Kode disalin' : 'Gagal menyalin', !ok); }); } }, 'Salin kode')));
    }
    wa();
    var body = el('div', { class: 'stack' },
      el('div', { class: 'muted', text: o.nama + ' · +' + o.nomor }),
      el('div', { class: 'card', style: { boxShadow: 'none', textAlign: 'center', marginBottom: 0 } }, el('div', { class: 'muted small', text: 'Kode akses' }), kd), area);
    if (o.baru) {
      body.appendChild(el('button', { class: 'btn pink block', onclick: function () {
        UI.confirmBox('Buat kode baru untuk ' + o.nama + '? Kode lama langsung tidak berlaku.', 'Buat kode baru', true).then(function (y) {
          if (!y) return;
          o.baru().then(function (k) { if (k) { cur = k; kd.textContent = k; wa(); UI.toast('Kode baru dibuat'); if (o.onUbah) o.onUbah(k); } });
        });
      } }, el('span', { html: icons.refresh, style: { display: 'inline-flex' } }), 'Buat kode baru'));
    }
    s = UI.sheet('Kode akses', body);
  }

  UI.kit = true;
  UI.GRADS = GRADS;
  UI.ring = ring; UI.header = header; UI.progressCard = progressCard; UI.menu = menu; UI.catCard = catCard; UI.bottomNav = bottomNav;
  UI.kontakOK = kontakOK; UI.pilihKontak = pilihKontak; UI.parseLines = parseLines;
  UI.pesanAkses = pesanAkses; UI.hasilTambah = hasilTambah; UI.formTambah = formTambah; UI.kodeSheet = kodeSheet; UI.waBtn = waBtn;
})(window);
