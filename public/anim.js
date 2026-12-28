/* Анимации darsa.kz: GSAP + ScrollTrigger + SplitText, плавный скролл Lenis.
   Библиотеки лежат в /vendor. Если что-то не загрузилось или в системе включено
   «уменьшить движение», страница остаётся обычной: весь текст виден сразу. */
(function () {
  var root = document.documentElement;
  var showHero = function () { root.classList.remove('anim'); };
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) { showHero(); return; }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  var all = gsap.utils.toArray;
  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var alive = true;
    var cleanups = [smoothScroll(), faq()];
    tagline();
    fields();
    rise('.steps li, .final p, .final .cta');
    // Шрифт меняет переносы строк, поэтому заголовки делим после его загрузки.
    var fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    var limit = new Promise(function (done) { setTimeout(done, 1200); });
    Promise.race([fonts, limit]).then(function () {
      if (!alive) return;
      mmContext.add(function () { hero(); headings(); });
      ScrollTrigger.refresh();
    });
    fonts.then(function () { if (alive) ScrollTrigger.refresh(); }); // шрифт пришёл позже лимита
    var mmContext = gsap.context(function () {});
    return function () {
      alive = false;
      mmContext.revert();
      cleanups.forEach(function (fn) { fn(); });
      showHero();
    };
  });

  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', magnet);

  function smoothScroll() {
    if (!window.Lenis) return function () {};
    var lenis = new Lenis({ anchors: true, stopInertiaOnNavigate: true });
    var tick = function (time) { lenis.raf(time * 1000); };
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return function () { gsap.ticker.remove(tick); lenis.destroy(); };
  }

  /* Первый экран: строки заголовка выезжают, орнамент прорисовывается. */
  function hero() {
    // Класс уже снят страховкой из <head>: человек видит экран, не прячем его снова.
    if (!root.classList.contains('anim')) return;
    var split = SplitText.create('.hero h1', { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.timeline({ defaults: { duration: 0.8, ease: 'power3.out' } })
      .from('.hero .eyebrow', { opacity: 0 })
      .from(split.lines, {
        yPercent: 115, duration: 1, stagger: 0.09,
        onComplete: function () { split.revert(); }
      }, 0.1)
      .from('.hero .sub, .hero .cta, .hero .proof', { y: 20, opacity: 0, stagger: 0.1 }, 0.5);

    // Пауза нужна, только если блок виден сразу; докрутили до него сами — не ждём.
    var wait = function (sel, sec) {
      return document.querySelector(sel).getBoundingClientRect().top < innerHeight * 0.98 ? sec : 0;
    };
    gsap.from('.band div', {
      yPercent: 101, duration: 0.9, ease: 'power3.out', stagger: 0.09, delay: wait('.band', 0.7),
      scrollTrigger: { trigger: '.band', start: 'top 98%', once: true }
    });

    var strokes = all('#oyu-l path');
    strokes.forEach(function (p) {
      var len = Math.ceil(p.getTotalLength()) + 1;
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set('.hero .oyu', { opacity: 0 });
    gsap.timeline({ delay: wait('.hero .oyu', 0.9), scrollTrigger: { trigger: '.hero .oyu', start: 'top 98%', once: true } })
      .to('.hero .oyu', { opacity: 1, duration: 0.3 })
      .to(strokes, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, 0);
    showHero();
  }

  /* Фраза под первым экраном проявляется по словам вместе со скроллом. */
  function tagline() {
    gsap.fromTo('.reveal .w', { opacity: 0.22 }, {
      opacity: 1, ease: 'none', stagger: 0.4,
      scrollTrigger: { trigger: '.reveal p', start: 'top 82%', end: 'bottom 48%', scrub: 0.4 }
    });
  }

  /* Цветные секции продуктов раскрываются до краёв, орнамент плывёт вбок. */
  function fields() {
    all('.field').forEach(function (el) {
      gsap.fromTo(el, { clipPath: 'inset(0% 4% 0% 4% round 32px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 35%', scrub: true }
      });
    });
    all('.orn').forEach(function (el, i) {
      gsap.fromTo(el, { x: i % 2 ? -120 : 0 }, {
        x: i % 2 ? 0 : -120, ease: 'none',
        scrollTrigger: { trigger: el.parentNode, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
      });
    });
    rise('.field .kk, .field .grid > div:last-child > :not(.facts), .facts li');
  }

  // Только opacity, без visibility: до ссылок можно дойти с клавиатуры.
  function rise(selector) {
    gsap.set(selector, { opacity: 0, y: 28 });
    ScrollTrigger.batch(selector, {
      start: 'top 90%', once: true,
      onEnter: function (els) {
        gsap.to(els, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07 });
      }
    });
  }

  function headings() {
    all('.field h2').forEach(function (el) { lift(el, 'chars', 0.035); });
    all('h2.sec, .final h2').forEach(function (el) { lift(el, 'lines', 0.1); });
  }

  function lift(el, type, stagger) {
    // Уже прокрученное (перезагрузка посреди страницы) не прячем.
    if (el.getBoundingClientRect().bottom < 0) return;
    var split = SplitText.create(el, {
      type: type === 'chars' ? 'words,chars' : 'lines', mask: type,
      linesClass: 'ln', charsClass: 'ch'
    });
    gsap.from(split[type], {
      yPercent: 115, duration: 0.8, ease: 'power3.out', stagger: stagger,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onComplete: function () { split.revert(); }
    });
  }

  function faq() {
    var items = all('details');
    var onToggle = function (ev) {
      if (ev.target.open) {
        gsap.fromTo(ev.target.querySelector('p'), { opacity: 0, y: -8 },
          { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' });
      }
      ScrollTrigger.refresh(); // высота страницы изменилась
    };
    items.forEach(function (d) { d.addEventListener('toggle', onToggle); });
    return function () {
      items.forEach(function (d) { d.removeEventListener('toggle', onToggle); });
    };
  }

  /* Кнопки слегка тянутся за курсором (по мотивам Magnet из React Bits). */
  function magnet() {
    var offs = all('.btn').map(function (btn) {
      var move = function (ev) {
        if (gsap.getProperty(btn, 'opacity') < 1) return; // ещё появляется
        var r = btn.getBoundingClientRect();
        var x = gsap.getProperty(btn, 'x'), y = gsap.getProperty(btn, 'y');
        gsap.to(btn, {
          x: (ev.clientX - (r.left - x) - r.width / 2) * 0.18,
          y: (ev.clientY - (r.top - y) - r.height / 2) * 0.28,
          duration: 0.4, ease: 'power3.out', overwrite: 'auto'
        });
      };
      var leave = function () {
        if (gsap.getProperty(btn, 'opacity') < 1) return;
        gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
      };
      btn.addEventListener('pointermove', move);
      btn.addEventListener('pointerleave', leave);
      return function () {
        btn.removeEventListener('pointermove', move);
        btn.removeEventListener('pointerleave', leave);
        gsap.set(btn, { clearProps: 'transform' });
      };
    });
    return function () { offs.forEach(function (fn) { fn(); }); };
  }
})();
