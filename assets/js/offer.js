// উৎসবের ব্যানার: তারিখ এলে নিজে থেকে দেখায়, শেষ হলে নিজে চলে যায় (ঢাকার সময়)।
// প্রতি বছর একই তারিখ হলে 'MM-DD', না হলে 'YYYY-MM-DD'। ঈদ ও পূজার তারিখ প্রতি বছর নতুন করে দিতে হবে।
// ছাড় দিলে text-এ লিখে দিন। [শুরু, শেষ, লেখা, লিংক]
(function () {
  var OFFERS = [
    ['12-25', '01-02', 'নতুন বছরের শুভেচ্ছা! আপনজনের জন্য মিষ্টি বেছে নিন।', '/sweets'],
    ['2027-03-01', '2027-03-12', 'ঈদ মোবারক! ঈদের মিষ্টি আগেই অর্ডার করে রাখুন।', '/sweets'],
    ['04-07', '04-14', 'শুভ নববর্ষ! হালখাতা আর বৈশাখের মিষ্টির অর্ডার নিচ্ছি।', '/#bulk-order'],
    ['2027-05-08', '2027-05-19', 'ঈদ মোবারক! ঈদের মিষ্টি আগেই অর্ডার করে রাখুন।', '/sweets'],
    ['2027-10-01', '2027-10-09', 'শারদীয় শুভেচ্ছা! পূজার মিষ্টির অর্ডার নিচ্ছি।', '/sweets']
  ];
  var today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  function active(o) {
    if (o[0].length === 10) return today >= o[0] && today <= o[1];
    var md = today.slice(5);
    return o[0] <= o[1] ? (md >= o[0] && md <= o[1]) : (md >= o[0] || md <= o[1]);
  }
  var o = OFFERS.filter(active)[0], top = document.querySelector('.topbar');
  if (!o || !top) return;
  try { if (sessionStorage.getItem('vmb_offer_closed') === o[0]) return; } catch (e) {}
  var el = document.createElement('div');
  el.style.cssText = 'background:#F3D48A;color:#4A0D18;display:flex;align-items:center;justify-content:center;gap:12px;padding:8px 48px 8px 16px;position:relative;font-size:15px;font-weight:600;text-align:center;flex-wrap:wrap;';
  el.innerHTML = '<span></span><a style="background:#6E1423;color:#fff;border-radius:999px;padding:5px 16px;font-size:13.5px;white-space:nowrap;">অর্ডার করুন</a><button type="button" aria-label="বন্ধ করুন" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:0;background:none;color:inherit;font-size:22px;cursor:pointer;">×</button>';
  el.firstChild.textContent = o[2]; el.querySelector('a').href = o[3];
  el.querySelector('button').onclick = function () { el.remove(); try { sessionStorage.setItem('vmb_offer_closed', o[0]); } catch (e) {} };
  top.parentNode.insertBefore(el, top);
})();
