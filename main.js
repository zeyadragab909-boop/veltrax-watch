gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });   // address-bar show/hide on phones no longer re-triggers layout
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // pinned sections break on restored scroll
window.scrollTo(0, 0);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer  = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* =========================================================
   SMOOTH SCROLL (Lenis)
========================================================= */
let lenis;
if (!reduceMotion) {
  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => 1 - Math.pow(1 - t, 3),
    smoothWheel: true,
    touchMultiplier: 1.1,
  });
  lenis.stop();                                   // locked while the preloader is visible
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* =========================================================
   PRELOADER  (guarded so the intro can only ever run once)
========================================================= */
let introStarted = false;
function finishPreloader() {
  if (introStarted) return;
  introStarted = true;
  document.getElementById('preloader').classList.add('done');
  document.body.classList.add('loaded');
  lenis?.start();
  runHeroIntro();
  ScrollTrigger.refresh();
}
window.addEventListener('load', () => {
  gsap.to('#preloader-fill', { width: '100%', duration: 1.1, ease: 'power2.inOut', onComplete: finishPreloader });
});
setTimeout(finishPreloader, 3200);                // fallback if "load" is delayed
// Web-fonts change text height → recalculate every pin / trigger position once they're in
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());

/* =========================================================
   CUSTOM CURSOR (real mouse only)
========================================================= */
const cursor = document.getElementById('cursor');
const cursorLabel = document.getElementById('cursor-label');
if (finePointer) {
  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let cx = mx, cy = my;
  window.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; });
  gsap.ticker.add(() => {
    cx += (mx - cx) * 0.18;
    cy += (my - cy) * 0.18;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
  });

  document.querySelectorAll('[data-hover]').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });
  document.querySelectorAll('[data-piece]').forEach(el => {
    el.addEventListener('mouseenter', () => { cursor.classList.add('is-product'); cursorLabel.textContent = 'EXPLORE'; });
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-product'));
  });

  document.querySelectorAll('[data-magnetic]').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const relX = e.clientX - r.left - r.width / 2;
      const relY = e.clientY - r.top - r.height / 2;
      gsap.to(btn, { x: relX * 0.3, y: relY * 0.5, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
    });
    btn.addEventListener('mouseleave', () => gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,0.4)' }));
  });
}

/* =========================================================
   NAV: mobile menu + anchor links that understand pinned sections
========================================================= */
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobile-menu');

function setMenu(open) {
  mobileMenu.classList.toggle('open', open);
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) lenis?.stop(); else if (introStarted) lenis?.start();
}
burger?.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

function scrollToTarget(el) {
  // a pinned section must be targeted by its ScrollTrigger start, not by its (fixed) on-screen position
  const st = ScrollTrigger.getAll().find(s => s.trigger === el && s.pin);
  const y = st ? st.start : el.getBoundingClientRect().top + window.scrollY;
  if (lenis) lenis.scrollTo(y, { duration: 1.6 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    scrollToTarget(target);
  });
});

/* =========================================================
   HERO INTRO SEQUENCE
========================================================= */
function runHeroIntro() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.to('.hero__video', { opacity: 1, duration: 1.6 }, 0)
    .to('.nav__logo img', { opacity: 1, duration: 1 }, 0.5)       // filter is handled by CSS (differs on mobile)
    .to('.nav__links a', { opacity: 1, duration: 0.8, stagger: 0.08 }, 0.6)
    .fromTo('.hero__title .line', { yPercent: 120 }, { yPercent: 0, duration: 1.1, stagger: 0.12 }, 0.7)
    .to('.hero__sub', { opacity: 1, y: 0, duration: 1 }, 1.3)
    .to('.hero__content .btn', { opacity: 1, y: 0, duration: 1 }, 1.5)
    .to('.hero__glow', { opacity: 1, duration: 1.8 }, 1.4)
    .to('.hero__scroll', { opacity: 1, duration: 1 }, 1.8);
}

/* =========================================================
   SCROLL ANIMATIONS
   Built inside matchMedia, in page order (required for pin spacing),
   and rebuilt cleanly if the window crosses the mobile breakpoint.
========================================================= */
const mm = gsap.matchMedia();
mm.add({ desktop: '(min-width: 861px)', mobile: '(max-width: 860px)' }, (context) => {
  const mobile = context.conditions.mobile;
  const cleanups = [];

  /* ---- 01 HERO ---- */
  if (!mobile) {
    gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=100%', scrub: 1, pin: true }
    })
    .to('.hero__video', { scale: 1.28, ease: 'none' }, 0)
    .to('.hero__content', { opacity: 0, y: -80, ease: 'none' }, 0)
    .to('.hero__scroll', { opacity: 0, ease: 'none' }, 0);
  } else {
    gsap.to('.hero__video', {
      scale: 1.15, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 }
    });
  }

  /* ---- 02 BRAND STATEMENT (no letter-spacing tween: it re-wrapped the text while scrolling) ---- */
  gsap.utils.toArray('[data-line]').forEach((line) => {
    gsap.fromTo(line,
      { opacity: 0.15, color: 'rgba(244,243,239,0.35)' },
      { opacity: 1, color: '#f4f3ef', ease: 'none',
        scrollTrigger: { trigger: line, start: 'top 80%', end: 'top 35%', scrub: true } });
  });

  /* ---- 03 WATCH REVEAL ---- */
  gsap.set('[data-tag] .tag__line', { scaleX: 0, transformOrigin: 'left center' });
  gsap.set('.tag--02 .tag__line, .tag--04 .tag__line', { transformOrigin: 'right center' });
  gsap.timeline({
    scrollTrigger: { trigger: '.reveal', start: 'top top', end: '+=120%', scrub: 1, pin: true }
  })
  .fromTo('#reveal-watch', { scale: 0.72, rotate: -6 }, { scale: 1.08, rotate: 0, ease: 'none', duration: 1 }, 0)
  .to('.reveal__bg', { opacity: 0.5, ease: 'none', duration: 1 }, 0)
  .to('[data-tag]', { opacity: 1, stagger: 0.15, duration: 0.4 }, 0.15)
  .to('[data-tag] .tag__line', { scaleX: 1, stagger: 0.15, duration: 0.4 }, 0.2);

  /* ---- 04 MATERIALS: horizontal track ---- */
  const materialsTrack = document.getElementById('materials-track');
  if (materialsTrack) {
    const amount = () => Math.max(0, materialsTrack.scrollWidth - window.innerWidth);
    const materialsTween = gsap.to(materialsTrack, {
      x: () => -amount(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.materials', start: 'top top',
        end: () => `+=${amount()}`,
        scrub: 1, pin: true, invalidateOnRefresh: true,
      }
    });
    gsap.utils.toArray('.materials__img').forEach(img => {
      gsap.to(img, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: img, containerAnimation: materialsTween, start: 'left 90%', end: 'left 20%', scrub: true }
      });
    });
  }

  /* ---- 05 MOVEMENT ---- */
  gsap.timeline({
    scrollTrigger: { trigger: '.movement', start: 'top 70%', end: 'bottom bottom', scrub: 1 }
  })
  .to('#movement-img', { scale: 1.05, ease: 'none' }, 0)
  .to('#movement-lines', { opacity: 1, ease: 'none' }, 0);

  gsap.to('.movement__list li', {
    opacity: 1, x: 0, stagger: 0.15, duration: 0.7, ease: 'power2.out',
    scrollTrigger: { trigger: '.movement__list', start: 'top 85%' }
  });

  /* ---- 06 SEE EVERY ANGLE ---- */
  const angleStage = document.getElementById('angle-stage');
  const angleImg = document.getElementById('angle-img');
  const angleGlow = document.getElementById('angle-glow');
  if (angleStage && !mobile && finePointer) {
    const onMove = (e) => {
      const r = angleStage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(angleImg, { rotateY: px * 22, rotateX: -py * 16, duration: 0.6, ease: 'power2.out', transformPerspective: 800, overwrite: 'auto' });
      gsap.to(angleGlow, { x: px * 60, y: py * 60, duration: 0.8, ease: 'power2.out', overwrite: 'auto' });
    };
    const onLeave = () => {
      gsap.to(angleImg, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
      gsap.to(angleGlow, { x: 0, y: 0, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
    };
    angleStage.addEventListener('mousemove', onMove);
    angleStage.addEventListener('mouseleave', onLeave);
    cleanups.push(() => {
      angleStage.removeEventListener('mousemove', onMove);
      angleStage.removeEventListener('mouseleave', onLeave);
    });
  }
  gsap.timeline({
    scrollTrigger: { trigger: '.angle', start: 'top 60%', end: 'bottom top', scrub: 1 }
  }).fromTo('.angle__stage', { scale: 0.85 }, { scale: 1.1, ease: 'none' });

  /* ---- 07 COLLECTION: pinned horizontal rail on desktop, native swipe rail on mobile ---- */
  const collectionTrack = document.getElementById('collection-track');
  if (collectionTrack && !mobile) {
    const amt = () => Math.max(0, collectionTrack.scrollWidth - window.innerWidth);
    gsap.to(collectionTrack, {
      x: () => -amt(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.collection', start: 'top top',
        end: () => `+=${amt()}`,
        scrub: 1, pin: true, invalidateOnRefresh: true
      }
    });
  }

  /* ---- 08 SPECIFICATIONS ---- */
  gsap.to('[data-spec]', {
    opacity: 1, y: 0, stagger: 0.12, duration: 0.8, ease: 'power2.out',
    scrollTrigger: { trigger: '.specs__grid', start: 'top 85%' }
  });

  /* ---- 09 LIFESTYLE ---- */
  gsap.to('#lifestyle-img', {
    yPercent: 15, ease: 'none',
    scrollTrigger: { trigger: '.lifestyle', start: 'top bottom', end: 'bottom top', scrub: 1 }
  });
  gsap.to('.lifestyle__content', {
    yPercent: -25, ease: 'none',
    scrollTrigger: { trigger: '.lifestyle', start: 'top bottom', end: 'bottom top', scrub: 1 }
  });

  /* ---- 10 FINAL REVEAL (single tween per property — the old version had two fighting over "rotate") ---- */
  const shadow = 'drop-shadow(0 40px 90px rgba(0,0,0,.6))';
  gsap.timeline({
    scrollTrigger: { trigger: '.finale', start: 'top 75%', end: 'top 20%', scrub: 1 }
  })
  .fromTo('#finale-img',
    { filter: `blur(18px) ${shadow}`, opacity: 0, scale: 0.85, rotate: -4 },
    { filter: `blur(0px) ${shadow}`,  opacity: 1, scale: 1,    rotate: 0, ease: 'none' }, 0);

  gsap.set('.finale .btn', { opacity: 0, y: 20 });
  gsap.timeline({
    scrollTrigger: { trigger: '.finale', start: 'top 55%', end: 'top 10%', scrub: 1 }
  })
  .fromTo('.finale__title .line', { yPercent: 100 }, { yPercent: 0, stagger: 0.12, ease: 'none' }, 0)
  .to('.finale__tagline', { opacity: 1, ease: 'none' }, 0.3)
  .to('.finale .btn', { opacity: 1, y: 0, ease: 'none' }, 0.5);

  /* ---- 11 FOOTER ---- */
  gsap.to('#footer-line', {
    scaleX: 1, duration: 1.2, ease: 'power2.out',
    scrollTrigger: { trigger: '.footer', start: 'top 95%' }
  });

  return () => cleanups.forEach(fn => fn());
});
