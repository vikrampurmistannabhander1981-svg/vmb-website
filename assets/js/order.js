// মিষ্টির পেজ: নাম খোঁজা, বিবরণের জানালা আর WhatsApp-এ অর্ডার। হোম পেজ: বড় অর্ডারের ফর্ম।
// অর্ডার কোথাও জমা হয় না; লেখাটা তৈরি হয়ে ক্রেতার নিজের WhatsApp-এ খোলে, পাঠান ক্রেতা নিজে।
(function () {
  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[d]; }); }
  function money(n) { return '৳ ' + bn(Math.round(n).toLocaleString('en-IN')); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function key(t) { return String(t || '').replace(/\s+/g, ''); }
  function openWa(text) { window.open('https://wa.me/' + window.VMB_WA + '?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
  function bnDate(v) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m ? bn(m[3] + '/' + m[2] + '/' + m[1]) : ''; }
  function todayISO() { return new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10); }

  // ---- নাম খোঁজা: বানানের ছোট তফাত (ি/ী, খির/ক্ষীর, ড়/র) আর ইংরেজি হরফ (rosmalai) দুটোই চলে ----
  function norm(s) {
    return String(s || '').normalize('NFC').toLowerCase().replace(/ক্ষ/g, 'খ').replace(/ী/g, 'ি').replace(/ূ/g, 'ু')
      .replace(/[শষ]/g, 'স').replace(/ণ/g, 'ন').replace(/[\u09a1\u09a2]\u09bc|[\u09dc\u09dd]/g, 'র').replace(/\u09af\u09bc|\u09df/g, '').replace(/য/g, 'জ').replace(/[ঁ়্\u200c\u200d\s.\-]/g, '');
  }
  var LAT = { ক: 'k', খ: 'k', গ: 'g', ঘ: 'g', ঙ: 'n', চ: 'c', ছ: 'c', জ: 'j', ঝ: 'j', ঞ: 'n', ট: 't', ঠ: 't', ড: 'd', ঢ: 'd', ণ: 'n', ত: 't', থ: 't', দ: 'd', ধ: 'd', ন: 'n', প: 'p', ফ: 'p', ব: 'p', ভ: 'p', ম: 'm', র: 'r', ল: 'l', স: 's', হ: 'h', 'ং': 'n' };
  function skel(s) { return norm(s).split('').map(function (c) { return LAT[c] || ''; }).join('').replace(/(.)\1+/g, '$1'); }
  function latSkel(s) {
    return s.toLowerCase().replace(/ksh|kh/g, 'k').replace(/chh|ch/g, 'c').replace(/sh/g, 's').replace(/gh/g, 'g').replace(/jh|z/g, 'j').replace(/th/g, 't')
      .replace(/dh/g, 'd').replace(/ph|f/g, 'p').replace(/bh|v|b/g, 'p').replace(/q/g, 'k').replace(/[^bcdghjklmnprst]/g, '').replace(/(.)\1+/g, '$1');
  }
  window.VMB_matches = function (title, q) {
    q = String(q || '').trim();
    if (!q) return true;
    if (/[a-z]/i.test(q)) {
      if (title.toLowerCase().indexOf(q.toLowerCase()) !== -1) return true;
      var l = latSkel(q);
      if (l.length < 2) return l.length === 1 && title.split(/\s+/).some(function (w) { return skel(w) === l; }); // doi
      return skel(title).indexOf(l) !== -1;
    }
    // কার-চিহ্ন আলাদা হলেও চলে (কাশ্মীরি / কাশ্মেরী)
    return norm(title).indexOf(norm(q)) !== -1 || (skel(q).length > 2 && skel(title).indexOf(skel(q)) !== -1);
  };

  function dialog(id) {
    var d = document.getElementById(id);
    if (!d) {
      d = document.createElement('dialog'); d.id = id; d.className = 'vmb'; document.body.appendChild(d);
      d.addEventListener('click', function (e) { if (e.target === d || (e.target.closest && e.target.closest('.dlg-x'))) d.close(); });
    }
    return d;
  }
  function head(title) { return '<div class="dlg-head"><h2>' + esc(title) + '</h2><button type="button" class="dlg-x" aria-label="বন্ধ করুন">×</button></div>'; }

  // ---- কার্ট (এই ব্রাউজারেই থাকে) ----
  var STORE = 'vmb_cart_v1', items = {}, cart = {}, form = { how: 'delivery' };
  try { cart = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { cart = {}; }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(cart)); } catch (e) {} }
  function unitOf(p) { return p.unit || 'কেজি'; }
  function stepOf(p) { return unitOf(p) === 'কেজি' ? 0.5 : 1; }
  function qtyText(p, q) { return bn(q) + ' ' + unitOf(p); }
  function lines() { return Object.keys(cart).filter(function (k) { return items[k] && cart[k] > 0; }).map(function (k) { return { k: k, p: items[k], q: cart[k] }; }); }
  function total() { return lines().reduce(function (s, l) { return s + l.p.price * l.q; }, 0); }

  function control(k) {
    var p = items[k]; if (!p) return '';
    var q = cart[k] || 0;
    if (!q) return '<button type="button" class="add-btn" data-act="add" data-k="' + esc(k) + '" aria-label="' + esc(p.title) + ' অর্ডারে যোগ করুন">+ অর্ডারে যোগ</button>';
    return '<span class="qty"><button type="button" data-act="dec" data-k="' + esc(k) + '" aria-label="' + esc(p.title) + ' কমান">−</button><b>' + esc(qtyText(p, q)) + '</b><button type="button" data-act="inc" data-k="' + esc(k) + '" aria-label="' + esc(p.title) + ' বাড়ান">+</button></span>';
  }
  function paint() {
    document.querySelectorAll('[data-ctl]').forEach(function (el) {
      el.innerHTML = control(el.getAttribute('data-ctl'));
      var b = el.querySelector('.add-btn'); if (b && el.closest('.price-group')) b.textContent = '+';
    });
    var bar = document.getElementById('cartBar'); if (!bar) return;
    var n = lines().length;
    bar.classList.toggle('on', n > 0); document.body.classList.toggle('has-cart', n > 0);
    bar.innerHTML = '<span><b>' + bn(n) + 'টা আইটেম · ' + money(total()) + '</b><small>আনুমানিক দাম</small></span><em>অর্ডার দেখুন</em>';
  }
  function change(k, act) {
    var p = items[k]; if (!p) return;
    var q = cart[k] || 0;
    if (act === 'add') q = 1;
    if (act === 'inc') q = Math.min(500, q + stepOf(p));
    if (act === 'dec') q = q - stepOf(p);
    if (q > 0) cart[k] = q; else delete cart[k];
    save(); paint();
    var d = document.getElementById('cartDlg');
    if (d && d.open) { readForm(); if (lines().length) drawCart(); else d.close(); }
  }

  // sweets.html তালিকা আঁকার পরে এটা ডাকে
  window.VMB_setItems = function (list) {
    items = {};
    list.forEach(function (p) { if (Number(p.price) > 0) items[key(p.title)] = { title: p.title, price: Number(p.price), unit: p.unit }; });
    paint();
  };
  window.VMB_orderCtl = function (p) { return Number(p.price) > 0 ? '<div class="add-row" data-ctl="' + esc(key(p.title)) + '"></div>' : ''; };

  window.VMB_openInfo = function (p, img) {
    var info = (window.VMB_SWEET_INFO || {})[p.title] || [], d = dialog('infoDlg');
    d.innerHTML = '<img class="info-img" src="' + esc(img) + '" alt="' + esc(p.title) + '"><div class="dlg-in">' + head(p.title) +
      (Number(p.price) > 0 ? '<div class="info-price">' + money(p.price) + ' <span>/ ' + esc(unitOf(p)) + '</span></div>' : '') +
      (info[0] || p.description ? '<p style="margin-top:10px">' + esc(info[0] || p.description) + '</p>' : '') +
      (info[1] ? '<h4>উপাদান</h4><p>' + esc(info[1]) + '</p>' : '') +
      (info[2] ? '<h4>কত দিন ভালো থাকে</h4><p>' + esc(info[2]) + '</p>' : '') +
      window.VMB_orderCtl(p) + '<p class="hint">কোনো খাবারে অ্যালার্জি থাকলে অর্ডারের আগে কল করে জেনে নিন।</p></div>';
    paint(); d.showModal(); d.scrollTop = 0;
  };

  function readForm() {
    var f = document.getElementById('cartForm'); if (!f) return;
    ['name', 'how', 'addr', 'branch', 'date', 'note'].forEach(function (n) { if (f.elements[n]) form[n] = f.elements[n].value; });
  }
  function drawCart() {
    var d = dialog('cartDlg'), pick = form.how === 'pickup', br = window.VMB_BRANCHES || [];
    d.innerHTML = '<div class="dlg-in">' + head('আপনার অর্ডার') +
      lines().map(function (l) { return '<div class="cart-line"><div class="n">' + esc(l.p.title) + '<small>' + money(l.p.price) + ' / ' + esc(unitOf(l.p)) + ' · ' + money(l.p.price * l.q) + '</small></div><span data-ctl="' + esc(l.k) + '"></span></div>'; }).join('') +
      '<div class="cart-total"><span>আনুমানিক মোট</span><span>' + money(total()) + '</span></div>' +
      '<p class="hint" style="margin:0">ব্রাঞ্চভেদে দাম আলাদা হতে পারে। ডেলিভারি খরচ ধরা নেই।</p>' +
      '<form id="cartForm" novalidate>' +
      '<label class="of-field">আপনার নাম<input name="name" autocomplete="name" maxlength="60" value="' + esc(form.name) + '"></label>' +
      '<label class="of-field">কীভাবে নেবেন<select name="how"><option value="delivery">ডেলিভারি</option><option value="pickup"' + (pick ? ' selected' : '') + '>ব্রাঞ্চ থেকে নিজে নেব</option></select></label>' +
      (pick ? '<label class="of-field">কোন ব্রাঞ্চ<select name="branch"><option value="">বেছে নিন</option>' + br.map(function (b) { return '<option' + (form.branch === b.name ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select></label>'
            : '<label class="of-field">ঠিকানা<input name="addr" autocomplete="street-address" maxlength="200" value="' + esc(form.addr) + '"></label>') +
      '<label class="of-field">কবে লাগবে<input type="date" name="date" min="' + todayISO() + '" value="' + esc(form.date) + '"></label>' +
      '<label class="of-field">আর কিছু বলার থাকলে<input name="note" maxlength="200" value="' + esc(form.note) + '"></label>' +
      '<p class="of-err" role="alert"></p><button class="wa-send">WhatsApp-এ অর্ডার পাঠান</button></form>' +
      '<p class="hint">WhatsApp খুললে "Send" চাপুন। দাম আর সময় আমরা ওখানেই নিশ্চিত করব।</p><button type="button" class="clear-btn" data-act="clear">অর্ডার খালি করুন</button></div>';
    paint();
    var f = document.getElementById('cartForm');
    f.elements.how.addEventListener('change', function () { readForm(); drawCart(); document.getElementById('cartForm').elements.how.focus(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); readForm();
      var where = form.how === 'pickup' ? form.branch : (form.addr || '').trim();
      var err = !(form.name || '').trim() ? 'আপনার নাম লিখুন।' : !where ? (form.how === 'pickup' ? 'ব্রাঞ্চ বেছে নিন।' : 'ঠিকানা লিখুন।') : '';
      f.querySelector('.of-err').textContent = err; if (err) return;
      openWa(['*ওয়েবসাইট থেকে অর্ডার*', ''].concat(lines().map(function (l, i) { return bn(i + 1) + '. ' + l.p.title + ': ' + qtyText(l.p, l.q) + ' = ' + money(l.p.price * l.q); }),
        ['', 'আনুমানিক মোট: ' + money(total()), '', 'নাম: ' + form.name.trim(), form.how === 'pickup' ? 'ব্রাঞ্চ থেকে নেব: ' + where : 'ডেলিভারি ঠিকানা: ' + where],
        form.date ? ['কবে লাগবে: ' + bnDate(form.date)] : [], (form.note || '').trim() ? ['নোট: ' + form.note.trim()] : []).join('\n'));
    });
  }

  if (document.getElementById('sweetGrid')) {
    var bar = document.createElement('button'); bar.type = 'button'; bar.id = 'cartBar'; bar.className = 'cart-bar'; document.body.appendChild(bar);
    bar.addEventListener('click', function () { drawCart(); dialog('cartDlg').showModal(); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'clear') { cart = {}; save(); paint(); dialog('cartDlg').close(); } else change(b.getAttribute('data-k'), act);
    });
  }

  // ---- বড় অর্ডারের ফর্ম (হোম) ----
  var bf = document.getElementById('bulkForm');
  if (bf) {
    // অন্য পেজ থেকে /#gifting বা /#bulk-order লিংকে এলে সোজা সেখানে নামে (লোডের সময় smooth scroll মাঝপথে থেমে যায়)
    var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target) {
      var jump = function () { target.scrollIntoView({ behavior: 'instant', block: 'start' }); };
      if (document.readyState === 'complete') jump(); else window.addEventListener('load', function () { setTimeout(jump, 0); });
    }
    bf.elements.date.min = todayISO();
    bf.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {}; ['name', 'phone', 'event', 'date', 'guests', 'items', 'place'].forEach(function (n) { v[n] = bf.elements[n].value.trim(); });
      var digits = v.phone.replace(/[০-৯]/g, function (c) { return BN.indexOf(c); }).replace(/\D/g, '');
      var err = !v.name ? 'আপনার নাম লিখুন।' : !/^(88)?01[3-9]\d{8}$/.test(digits) ? 'সঠিক মোবাইল নম্বর লিখুন।' : !v.date ? 'অনুষ্ঠানের তারিখ দিন।' : !v.items ? 'কী কী মিষ্টি আর কত লাগবে লিখুন।' : '';
      bf.querySelector('.of-err').textContent = err; if (err) return;
      openWa(['*বড় অর্ডার (ওয়েবসাইট থেকে)*', '', 'নাম: ' + v.name, 'মোবাইল: ' + v.phone, 'উপলক্ষ: ' + v.event, 'তারিখ: ' + bnDate(v.date)]
        .concat(v.guests ? ['অতিথি: ' + bn(v.guests) + ' জন'] : [], v.place ? ['ঠিকানা: ' + v.place] : [], ['', 'যা লাগবে:', v.items]).join('\n'));
    });
  }
})();
