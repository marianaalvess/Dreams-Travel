document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Menu - Improved interaction
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const navMenu = document.querySelector('.nav-menu');
  const navLinksItems = document.querySelectorAll('.nav-links li');
  const navLinks = document.querySelectorAll('.nav-links a');
  const BREAKPOINT = 992;
  let overlayEl = null;

  // ensure ARIA initial state (defensive if markup missing)
  if (menuBtn) {
    if (!menuBtn.hasAttribute('aria-expanded')) menuBtn.setAttribute('aria-expanded', 'false');
    if (!menuBtn.hasAttribute('type')) menuBtn.setAttribute('type', 'button');
    if (navMenu && !navMenu.id) navMenu.id = 'main-nav';
  }
  if (navMenu && !navMenu.hasAttribute('aria-hidden')) navMenu.setAttribute('aria-hidden', 'true');

  const createOverlay = () => {
    if (overlayEl) return overlayEl;
    overlayEl = document.createElement('div');
    overlayEl.className = 'nav-overlay';
    overlayEl.addEventListener('click', closeMenu);
    document.body.appendChild(overlayEl);
    // force reflow for transition
    window.getComputedStyle(overlayEl).opacity;
    overlayEl.classList.add('active');
    return overlayEl;
  };

  const removeOverlay = () => {
    if (!overlayEl) return;
    overlayEl.classList.remove('active');
    overlayEl.addEventListener('transitionend', () => {
      if (overlayEl && overlayEl.parentNode) overlayEl.parentNode.removeChild(overlayEl);
      overlayEl = null;
    }, { once: true });
  };

  const openMenu = () => {
    if (!menuBtn) return;
    const hasMenu = !!navMenu;
    if (hasMenu) {
      navMenu.classList.add('active');
      navMenu.setAttribute('aria-hidden', 'false');
    } else {
      menuBtn.classList.add('active');
    }
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Fechar menu');
    menuBtn.classList.add('open'); // show close icon via CSS
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden'; // evita scroll/drag no root (iOS fix)
    document.documentElement.style.touchAction = 'pan-y'; // reforça só scroll vertical
    if (hasMenu) createOverlay();
    // animate button briefly
    menuBtn.style.transform = 'scale(0.9) rotate(6deg)';
    setTimeout(() => menuBtn.style.transform = '', 200);
    // stagger items using transitionDelay (keep transition declared in CSS)
    navLinksItems.forEach((li, i) => {
      li.style.transitionDelay = `${0.08 * i + 0.12}s`;
    });
    // focus first element
    if (navMenu) {
      const first = navMenu.querySelector('a, button');
      if (first) first.focus();
    }
  };

  const closeMenu = () => {
    if (!menuBtn) return;
    const hasMenu = !!navMenu;
    if (hasMenu) {
      navMenu.classList.remove('active');
      navMenu.setAttribute('aria-hidden', 'true');
    } else {
      menuBtn.classList.remove('active');
    }
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Abrir menu');
    menuBtn.classList.remove('open'); // revert icon via CSS
    document.body.style.overflow = '';
    document.documentElement.style.overflow = ''; // restaura o root
    document.documentElement.style.touchAction = '';
    // remove overlay
    removeOverlay();
    // clear stagger delays
    navLinksItems.forEach(li => li.style.transitionDelay = '');
    menuBtn.focus();
  };

  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const isOpen = navMenu ? navMenu.classList.contains('active') : menuBtn.classList.contains('active');
      if (isOpen) closeMenu();
      else openMenu();
    });

    // handle nav link clicks: smooth scroll to internal anchors;
    // if menu is open, close it first and then scroll (so body overflow is unlocked)
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href') || '';
        if (!href.startsWith('#')) return; // external or normal link
        const target = document.querySelector(href);
        if (!target) {
          if (navMenu && navMenu.classList.contains('active')) closeMenu();
          return;
        }
        e.preventDefault();
        const doScroll = () => {
          const headerEl = document.querySelector('.header');
          const headerHeight = headerEl ? headerEl.offsetHeight : 0;
          const targetPos = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 20;
          window.scrollTo({ top: targetPos, behavior: 'smooth' });
        };
        if (navMenu && navMenu.classList.contains('active')) {
          closeMenu();
          setTimeout(doScroll, 350);
        } else {
          doScroll();
        }
      });
    });

    // Close menu with Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (navMenu ? navMenu.classList.contains('active') : menuBtn.classList.contains('active'))) {
        closeMenu();
      }
    });

    // Close menu when resizing larger than breakpoint
    window.addEventListener('resize', () => {
      if (window.innerWidth > BREAKPOINT && (navMenu ? navMenu.classList.contains('active') : menuBtn.classList.contains('active'))) {
        closeMenu();
      }
    }, { passive: true });
  }

  // 2. FAQ Accordion Logic
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    if (!question || !answer) return;

    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');

      // Fecha outros
      faqItems.forEach(i => {
        i.classList.remove('active');
        const a = i.querySelector('.faq-answer');
        if (a) a.style.maxHeight = null;
      });

      if (!isOpen) {
        item.classList.add('active');
        answer.style.maxHeight = answer.scrollHeight + "px";
      } else {
        answer.style.maxHeight = null;
      }
    });
  });

  // Recalcula alturas quando redimensiona
  window.addEventListener('resize', () => {
    document.querySelectorAll('.faq-item.active .faq-answer').forEach(a => {
      a.style.maxHeight = a.scrollHeight + 'px';
    });
  });

  // 3. Dynamic Price Update
  const checkboxes = document.querySelectorAll('.hotel-option input');
  checkboxes.forEach(checkbox => {
    checkbox.addEventListener('change', function() {
      const card = this.closest('.card');
      if (!card) return;
      const priceSpan = card.querySelector('.price span');
      if (!priceSpan) return;

      // Ensure base price is stored
      if (!card.dataset.basePrice) {
        const raw = priceSpan.textContent || '0';
        const parsed = parseInt(raw.replace(/[^0-9-]/g, ''), 10) || 0;
        card.dataset.basePrice = String(parsed);
      }
      const base = parseInt(card.dataset.basePrice, 10) || 0;
      const surcharge = parseInt(this.dataset.surcharge || '350', 10);

      // Animation flash via class
      priceSpan.classList.add('price-anim');
      setTimeout(() => {
        const newPrice = this.checked ? base + surcharge : base;
        priceSpan.textContent = newPrice + '€';
        priceSpan.style.color = this.checked ? '#10b981' : '#2563eb';
        priceSpan.classList.remove('price-anim');
      }, 150);
    });
  });

  // 4. Reveal Observer
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active-reveal');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal, .reveal-up').forEach(el => revealObserver.observe(el));

  // 5. Ripple Effect
  document.querySelectorAll('.ripple').forEach(btn => {
    // Ensure positioned element for absolute ripple
    const st = window.getComputedStyle(btn);
    if (st.position === 'static') btn.style.position = 'relative';

    btn.addEventListener('click', function(e) {
      const rect = this.getBoundingClientRect();
      let x = e.clientX - rect.left;
      let y = e.clientY - rect.top;
      let ripple = document.createElement('span');
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      ripple.classList.add('ripple-span');
      this.appendChild(ripple);
      setTimeout(() => ripple.remove(), 1000);
    });
  });

  // 6. Smooth Scroll for Hero Button
  const reserveBtn = document.querySelector('.btn-reserve-animation');
  if(reserveBtn) {
    reserveBtn.addEventListener('click', () => {
      const target = document.querySelector('#procurar');
      if (!target) return;
      const headerEl = document.querySelector('.header');
      const headerHeight = headerEl ? headerEl.offsetHeight : 0;
      const targetPos = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 40;
      window.scrollTo({ top: targetPos, behavior: 'smooth' });
    });
  }

  // 7. Header Scroll (optimized)
  const header = document.querySelector('.header');
  const onScroll = () => {
    if (!header) return;
    const scrolled = window.scrollY > 100;
    header.classList.toggle('scrolled', scrolled);
    // fallback inline styles if CSS not present
    header.style.height = scrolled ? '80px' : '95px';
    header.style.boxShadow = scrolled ? '0 15px 40px rgba(0,0,0,0.08)' : '0 4px 30px rgba(0,0,0,0.04)';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  // init
  onScroll();
});
