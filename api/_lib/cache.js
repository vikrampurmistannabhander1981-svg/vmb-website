// পাবলিক তথ্য Vercel-এর CDN-এ ১ ঘণ্টা থাকে, যাতে প্রতি ভিজিটে ডাটাবেজ জাগাতে না হয় (Neon-এর ফ্রি কোটা বাঁচে)।
// ডাটাবেজ বন্ধ থাকলে CDN ৭ দিন পর্যন্ত শেষ ভালো কপিটা দেখায় (stale-if-error)।
const PUBLIC_CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800';
// অ্যাডমিনের উত্তর কোথাও জমা থাকবে না — সবসময় তাজা।
const NO_STORE = 'private, no-store';

module.exports = { PUBLIC_CACHE, NO_STORE };
