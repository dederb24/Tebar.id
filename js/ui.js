/* ui.js — pembantu tampilan bersama (halaman user dan admin) */
(function (w) {
  'use strict';

  function el(tag, props) {
    var n = document.createElement(tag);
    if (props) {
      for (var k in props) {
        var v = props[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k === 'html') n.innerHTML = v; // hanya untuk SVG ikon statis
        else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
        else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), v);
        else if (k === 'value') n.value = v;
        else n.setAttribute(k, v === true ? '' : v);
      }
    }
    var kids = Array.prototype.slice.call(arguments, 2);
    (function add(list) {
      for (var j = 0; j < list.length; j++) {
        var c = list[j];
        if (c === null || c === undefined || c === false) continue;
        if (Array.isArray(c)) add(c);
        else n.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      }
    })(kids);
    return n;
  }

  function svg(path, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + path + (extra || '') + '</svg>';
  }
  var icons = {
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    search: svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'),
    back: svg('<path d="M15 5l-7 7 7 7"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    refresh: svg('<path d="M20 11a8 8 0 10-2.3 6"/><path d="M20 5v6h-6"/>'),
    trash: svg('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>'),
    share: svg('<path d="M4 12v7h16v-7M12 3v12M8 7l4-4 4 4"/>'),
    bell: svg('<path d="M6 16v-5a6 6 0 1112 0v5l2 2H4z"/><path d="M10 21a2 2 0 004 0"/>'),
    logout: svg('<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>'),
    gear: svg('<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
    edit: svg('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>'),
    folder: svg('<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>'),
    users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0114 0"/><path d="M17 5a3.5 3.5 0 010 6M18 20a7 7 0 00-3-5.7"/>'),
    link: svg('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
    video: svg('<rect x="3" y="6" width="14" height="12" rx="2"/><path d="M17 10l4-2v8l-4-2"/>'),
    download: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
    chart: svg('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'),
    book: svg('<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>'),
    bolt: svg('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'),
    plane: svg('<path d="M3 13l18-9-6 17-3-7z"/>'),
    heart: svg('<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z"/>'),
    cup: svg('<path d="M5 9h11v5a5 5 0 01-5 5H10a5 5 0 01-5-5zM16 10h2a2 2 0 010 4h-2M7 4v2M11 4v2"/>'),
    star: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    bell2: svg('<path d="M6 16v-5a6 6 0 1112 0v5l2 2H4z"/>'),
    send: svg('<path d="M21 3L3 11l7 3 3 7z"/><path d="M10 14l11-11"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    play: svg('<path d="M7 4l13 8-13 8z"/>'),
    eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    paste: svg('<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>')
  };

  var PLAT = {
    facebook: { label: 'Facebook', color: '#1877F2', text: '#ffffff' },
    whatsapp: { label: 'WhatsApp', color: '#25D366', text: '#111111' },
    tiktok: { label: 'TikTok', color: '#FE2C55', text: '#ffffff' },
    twitter: { label: 'Twitter / X', color: '#111111', text: '#ffffff' },
    threads: { label: 'Threads', color: '#8167F7', text: '#ffffff' },
    youtube: { label: 'YouTube Post', color: '#E00000', text: '#ffffff' }
  };
  var PLAT_ORDER = ['facebook', 'whatsapp', 'tiktok', 'twitter', 'threads', 'youtube'];

  var PALETTE = [
    { tab: '#9A9A9A', bg: '#9A9A9A', icon: 'folder' },
    { tab: '#3CC63C', bg: '#3CC63C', icon: 'bolt' },
    { tab: '#FFE29A', bg: '#FFE29A', icon: 'book' },
    { tab: '#A6D820', bg: '#A6D820', icon: 'cup' },
    { tab: '#FF4D7D', bg: '#FF4D7D', icon: 'plane' },
    { tab: '#8167F7', bg: '#8167F7', icon: 'heart' }
  ];

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg, err) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var t = el('div', { class: 'toast' + (err ? ' err' : ''), text: msg });
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.remove(); }, err ? 4200 : 2400);
  }

  /* ---------- sheet (modal dari bawah) ---------- */
  function sheet(title, content, opts) {
    opts = opts || {};
    var closed = false;
    var overlay = el('div', { class: 'overlay' });
    var box = el('div', { class: 'sheet' });
    function close() {
      if (closed) return; closed = true; overlay.remove();
      document.body.style.overflow = '';
      if (opts.onClose) opts.onClose();
    }
    var head = el('div', { class: 'head' },
      el('h2', { text: title }),
      el('button', { class: 'iconbtn', 'aria-label': 'Tutup', onclick: close, html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' }));
    box.appendChild(head);
    box.appendChild(content);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    return { close: close, box: box, body: content };
  }

  function confirmBox(message, okLabel, danger) {
    return new Promise(function (resolve) {
      var s, done = false;
      function fin(v) { if (done) return; done = true; s.close(); resolve(v); }
      var body = el('div', { class: 'stack' },
        el('p', { text: message, style: { margin: '0', fontWeight: '700' } }),
        el('div', { class: 'row' },
          el('button', { class: 'btn grow', text: 'Batal', onclick: function () { fin(false); } }),
          el('button', { class: 'btn grow ' + (danger ? 'pink' : 'primary'), text: okLabel || 'Ya', onclick: function () { fin(true); } })));
      s = sheet('Konfirmasi', body, { onClose: function () { if (!done) { done = true; resolve(false); } } });
    });
  }

  /* ---------- util ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = el('textarea', { style: { position: 'fixed', left: '-9999px', top: '0' } });
      ta.value = text; document.body.appendChild(ta); ta.focus(); ta.select();
      var ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function fmtTanggal(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) return String(s || '');
    return parseInt(m[3], 10) + ' ' + BULAN[parseInt(m[2], 10) - 1] + ' ' + m[1];
  }
  function isBaru(iso) {
    var t = Date.parse(iso);
    return !isNaN(t) && (Date.now() - t) < 24 * 3600 * 1000;
  }
  function waLink(nomor, text) {
    return 'https://wa.me/' + (nomor ? encodeURIComponent(nomor) : '') + '?text=' + encodeURIComponent(text || '');
  }
  function waPilihChat(text) { // WhatsApp membuka daftar chat/grup untuk dipilih
    return 'https://wa.me/?text=' + encodeURIComponent(text || '');
  }
  function appUrl(file) {
    var u = new URL(file, location.href);
    u.hash = ''; u.search = '';
    return u.href;
  }
  function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem(key)); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }
  function unstore(key) { try { localStorage.removeItem(key); } catch (e) { /* abaikan */ } }
  function spinner() { return el('div', { class: 'spinner' }); }
  function initial(nama) { return String(nama || '?').trim().charAt(0).toUpperCase() || '?'; }


  /* ---------- ikon platform (generik, warna merek; bukan logo resmi) ---------- */
  var PICON = {
    facebook: svg('<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7a2 2 0 012 2v4h5a2 2 0 012 2l-1 6a2 2 0 01-2 2H7"/>'),
    whatsapp: svg('<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
    tiktok: svg('<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
    twitter: svg('<path d="M3 11v3h3l8 4V7L6 11z"/><path d="M18 9a4 4 0 010 6"/>'),
    threads: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'),
    youtube: svg('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 10h8M8 14h5"/>')
  };
  function platIcon(p, badge) {
    var meta = PLAT[p] || { color: '#ddd', text: '#111' };
    var glyph = PICON[p] || icons.link;
    var CFG = w.TEBAR_CONFIG || {};
    var n = el('span', { class: 'picon' + (badge ? ' badge' : ''), html: glyph });
    if (badge) { n.style.background = meta.color; n.style.color = meta.text; }
    if (CFG.PLATFORM_LOGOS) { // opsional: logo resmi yang Anda taruh sendiri di icons/platform/<nama>.png
      var img = el('img', { src: 'icons/platform/' + p + '.png', alt: '' });
      img.addEventListener('error', function () { n.innerHTML = glyph; });
      n.innerHTML = ''; n.appendChild(img);
    }
    return n;
  }

  /* ---------- pengenal link untuk preview ---------- */
  function linkInfo(url) {
    var u, m;
    try { u = new URL(url); } catch (e) { return { nama: 'Link', embed: null }; }
    var h = u.hostname.replace(/^(www|m|mobile)\./, ''), p = u.pathname;
    if (h === 'youtube.com' || h === 'youtu.be' || h === 'music.youtube.com') {
      var id = null;
      if (h === 'youtu.be') id = p.slice(1).split('/')[0];
      else if ((m = /^\/(shorts|embed|live)\/([\w-]{6,})/.exec(p))) id = m[2];
      else id = u.searchParams.get('v');
      if (id && /^[\w-]{6,}$/.test(id)) {
        return { nama: 'YouTube', embed: 'https://www.youtube.com/embed/' + id, ratio: /\/shorts\//.test(p) ? '9 / 16' : '16 / 9', thumb: 'https://img.youtube.com/vi/' + id + '/hqdefault.jpg' };
      }
      return { nama: 'YouTube', embed: null };
    }
    if (h === 'instagram.com') {
      if ((m = /^\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/.exec(p))) {
        return { nama: 'Instagram', embed: 'https://www.instagram.com/' + (m[1] === 'reels' ? 'reel' : m[1]) + '/' + m[2] + '/embed', height: 640 };
      }
      return { nama: 'Instagram', embed: null };
    }
    if (h === 'tiktok.com') {
      if ((m = /\/video\/(\d+)/.exec(p))) return { nama: 'TikTok', embed: 'https://www.tiktok.com/embed/v2/' + m[1], height: 600 };
      return { nama: 'TikTok', embed: null };
    }
    if (h === 'facebook.com' || h === 'fb.watch' || h === 'fb.com') {
      var isVideo = h === 'fb.watch' || /\/(reel|watch|videos?)\b/.test(p);
      return {
        nama: 'Facebook',
        embed: (isVideo ? 'https://www.facebook.com/plugins/video.php?show_text=false&href=' : 'https://www.facebook.com/plugins/post.php?show_text=true&href=') + encodeURIComponent(url),
        ratio: isVideo ? '16 / 9' : null, height: isVideo ? null : 520
      };
    }
    if (h === 'twitter.com' || h === 'x.com') {
      if ((m = /\/status\/(\d+)/.exec(p))) return { nama: 'Twitter / X', embed: 'https://platform.twitter.com/embed/Tweet.html?id=' + m[1], height: 520 };
      return { nama: 'Twitter / X', embed: null };
    }
    return { nama: h || 'Link', embed: null };
  }

  function imgUrl(u) { // ubah link Google Drive biasa menjadi gambar yang bisa ditampilkan
    u = String(u || '').trim();
    var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/.exec(u);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w800' : u;
  }
  function coverUrl(k) {
    if (k.sampul) return imgUrl(k.sampul);
    var links = k.links || [];
    for (var i = 0; i < links.length; i++) { var inf = linkInfo(links[i]); if (inf.thumb) return inf.thumb; }
    return '';
  }

  /* kotak preview: tombol "Lihat preview" yang memuat iframe hanya saat ditekan */
  function previewBox(url) {
    var inf = linkInfo(url), box = el('div');
    if (!inf.embed) return null;
    var frameHost = el('div', { class: 'preview hidden' });
    var shown = false;
    var b = el('button', { class: 'btn small', onclick: function () {
      shown = !shown;
      if (shown && !frameHost.firstChild) {
        var f = el('iframe', {
          src: inf.embed, loading: 'lazy', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin',
          allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', title: 'Preview ' + inf.nama
        });
        if (inf.ratio) f.style.aspectRatio = inf.ratio; else f.style.height = (inf.height || 560) + 'px';
        frameHost.appendChild(f);
        frameHost.appendChild(el('div', { class: 'muted small', style: { marginTop: '6px' }, text: 'Jika preview kosong atau minta login, tekan tombol Buka.' }));
      }
      frameHost.classList.toggle('hidden', !shown);
      b.querySelector('.label').textContent = shown ? 'Tutup preview' : 'Lihat preview';
    } }, el('span', { html: icons.eye, style: { display: 'inline-flex' } }), el('span', { class: 'label', text: 'Lihat preview' }));
    box.appendChild(b); box.appendChild(frameHost);
    box.firstChild.style.marginRight = '8px';
    return { button: b, area: frameHost };
  }

  function registerSW() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(function () { /* abaikan */ });
    }
  }

  w.UI = {
    el: el, icons: icons, PLAT: PLAT, PLAT_ORDER: PLAT_ORDER, PALETTE: PALETTE, toast: toast, sheet: sheet, confirmBox: confirmBox,
    copyText: copyText, fmtTanggal: fmtTanggal, isBaru: isBaru, waLink: waLink, waPilihChat: waPilihChat, appUrl: appUrl,
    store: store, unstore: unstore, spinner: spinner, initial: initial, registerSW: registerSW,
    platIcon: platIcon, linkInfo: linkInfo, imgUrl: imgUrl, coverUrl: coverUrl, previewBox: previewBox
  };
})(window);
