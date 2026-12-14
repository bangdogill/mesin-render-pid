// Overlay header + subtitle bersama lima mesin.
// Setting font/layout terkunci Hendra ada di overlay.css (jangan diubah
// tanpa ACC): badge Bitter 500 28px oranye atas kanan, kicker Bitter 30px
// kuning rata kiri, judul Roboto Slab 35px rata kiri, subtitle Josefin
// Slab 56px center kata aktif kuning, kredit Josefin Slab 15px kanan bawah.
//
// Pakai (Three.js / GSAP / HyperFrames):
//   <link rel="stylesheet" href=".../overlay.css">
//   <script src=".../overlay.js"></script>
//   __overlay({kicker, title, badge, credit, words});
//   di __seek(t): __subtitle(t);
// words = format words.json faster-whisper: [{word, start, end}, ...]
// Subtitle tampil 3 kata per kelompok, kata aktif kena class .on (kuning).
(function () {
  var groups = [], spans = [];
  window.__overlay = function (cfg) {
    cfg = cfg || {};
    var header = document.createElement('div'); header.id = 'header';
    header.innerHTML =
      '<div id="kicker"></div><div id="title"></div><div id="badge"></div>';
    header.querySelector('#kicker').textContent = cfg.kicker || '';
    header.querySelector('#title').textContent = cfg.title || '';
    header.querySelector('#badge').textContent = cfg.badge || '';
    var footer = document.createElement('div'); footer.id = 'footer';
    footer.innerHTML = '<div id="subtitle"></div>';
    var credit = document.createElement('div'); credit.id = 'credit';
    credit.textContent = cfg.credit || '';
    (cfg.parent||document.body).append(header, footer, credit);
    var words = cfg.words || [];
    groups = [];
    for (var i = 0; i < words.length; i += 3) groups.push(words.slice(i, i + 3));
    spans = groups.map(function (g) {
      return g.map(function (w) {
        var s = document.createElement('span');
        s.textContent = w.word; s.dataset.start = w.start; s.dataset.end = w.end;
        return s;
      });
    });
    window.__subtitleEl = footer.querySelector('#subtitle');
    window.__subtitle(0);
  };
  var current = -1;
  window.__subtitle = function (t) {
    var el = window.__subtitleEl; if (!el) return;
    var gi = groups.findIndex(function (g) {
      return t >= g[0].start && t < g[g.length - 1].end + 0.15;
    });
    if (gi !== current) {
      current = gi; el.innerHTML = '';
      if (gi >= 0) spans[gi].forEach(function (s, i) {
        if (i) el.appendChild(document.createTextNode(' '));
        el.appendChild(s);
      });
    }
    if (gi >= 0) spans[gi].forEach(function (s) {
      s.classList.toggle('on', t >= +s.dataset.start && t < +s.dataset.end);
    });
  };
  // Contoh words.json 3 detik buat bukti render tiap mesin.
  window.__wordsContoh = [
    { word: 'Header', start: 0.0, end: 0.35 },
    { word: 'dan', start: 0.35, end: 0.55 },
    { word: 'subtitle', start: 0.55, end: 1.0 },
    { word: 'sekarang', start: 1.0, end: 1.45 },
    { word: 'masuk', start: 1.45, end: 1.8 },
    { word: 'semua', start: 1.8, end: 2.2 },
    { word: 'mesin', start: 2.2, end: 2.6 },
    { word: 'render', start: 2.6, end: 3.0 }
  ];
})();
