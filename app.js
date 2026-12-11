(() => {
  const { birthday } = window;
  const screens = ['home', 'letter', 'wish', 'gallery'];
  const app = document.querySelector('.app');
  const envelope = document.querySelector('#envelope');
  const envelopeHint = document.querySelector('#envelope-hint');
  const envelopeAction = document.querySelector('#envelope-action');
  const envelopeActionLabel = document.querySelector('#envelope-action-label');
  const candles = [...document.querySelectorAll('.candle')];
  const wishInstructions = document.querySelector('#wish-instructions');
  const wishResult = document.querySelector('#wish-result');
  const blowButton = document.querySelector('#blow');
  const gift = document.querySelector('#gift');
  const giftLabel = document.querySelector('#gift-label');
  const galleryPhotos = document.querySelector('#gallery-photos');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let telegram;
  let currentScreen = 'home';
  let letterTimer;
  let ignoreEnvelopeClick = false;
  let wishReturnScreen = 'home';
  let wishPhase;
  let wishTimers = [];
  let swipeStart = null;

  function showScreen(next) {
    if (next === currentScreen) return;
    const previous = currentScreen;
    const returningToGift = previous === 'gallery' && next === 'wish';
    if (currentScreen === 'wish') clearWishTimers();
    if (next === 'wish' && !returningToGift) wishReturnScreen = currentScreen;

    currentScreen = next;
    swipeStart = null;
    app.classList.toggle('wish-active', next === 'wish');
    for (const screen of screens) {
      document.getElementById(screen).hidden = screen !== next;
    }
    if (previous === 'home') {
      window.clearTimeout(letterTimer);
      resetEnvelopePull();
      setEnvelopeStage('closed');
    }
    if (returningToGift) resetGift();
    else if (next === 'wish') lightCandles();
    if (next === 'gallery' && !galleryPhotos.childElementCount) fillGallery();

    window.scrollTo(0, 0);
    if (returningToGift) {
      gift.focus({ preventScroll: true });
      gift.scrollIntoView({ block: 'center' });
    } else {
      document.getElementById(`${next}-title`).focus({ preventScroll: true });
    }

    updateTelegramNavigation();
  }

  function fillGallery() {
    for (const photo of birthday.gallery) {
      const frame = document.createElement('figure');
      frame.className = 'gallery-frame';
      const image = new Image(photo.width, photo.height);
      image.alt = photo.alt;
      image.decoding = 'async';
      image.loading = galleryPhotos.childElementCount ? 'lazy' : 'eager';
      image.src = `./assets/gallery/${photo.file}`;
      const caption = document.createElement('figcaption');
      caption.textContent = photo.caption;
      frame.append(image, caption);
      galleryPhotos.append(frame);
    }
  }

  function fillLetter() {
    const body = document.querySelector('#letter-body');
    for (const text of birthday.letter) {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      body.append(paragraph);
    }

    document.querySelector('#signature').textContent = birthday.signature;
    document.querySelector('.envelope-note-greeting').textContent = birthday.letter[0];
    if (birthday.photo) {
      const frame = document.querySelector('#letter-photo');
      const image = new Image();
      image.alt = birthday.photo.alt;
      image.src = birthday.photo.src;
      frame.append(image);
      if (birthday.photo.caption) {
        const caption = document.createElement('figcaption');
        caption.textContent = birthday.photo.caption;
        frame.append(caption);
      }
      frame.hidden = false;
    }
  }

  function setEnvelopeStage(stage) {
    envelope.dataset.stage = stage;
    const closed = stage === 'closed';
    const label = closed ? 'Открыть конверт' : 'Достать письмо';
    const hint = closed ? 'Проведи вверх по конверту' : 'Потяни листок вверх';
    if (envelopeHint.textContent !== hint) envelopeHint.textContent = hint;
    envelope.setAttribute('aria-label', label);
    envelopeActionLabel.textContent = label;
    envelope.setAttribute('aria-disabled', String(stage === 'extracting'));
    envelopeAction.setAttribute('aria-disabled', String(stage === 'extracting'));
  }

  function advanceEnvelope() {
    if (currentScreen !== 'home') return;
    if (envelope.dataset.stage === 'closed') {
      setEnvelopeStage('open');
    } else if (envelope.dataset.stage === 'open') {
      setEnvelopeStage('extracting');
      if (reducedMotion.matches) showScreen('letter');
      else letterTimer = window.setTimeout(() => showScreen('letter'), 740);
    }
  }

  function resetEnvelopePull() {
    envelope.classList.remove('envelope-pulling');
    envelope.style.removeProperty('--pull');
  }

  function clearWishTimers() {
    wishTimers.forEach(timer => window.clearTimeout(timer));
    wishTimers = [];
  }

  function scheduleWish(callback, delay) {
    wishTimers.push(window.setTimeout(callback, reducedMotion.matches ? 0 : delay));
  }

  function lightCandles() {
    clearWishTimers();
    gift.hidden = true;
    resetGift();
    wishPhase = 'lighting';
    blowButton.textContent = 'Задуть свечи';
    blowButton.setAttribute('aria-disabled', 'true');
    wishInstructions.hidden = false;
    wishResult.replaceChildren();

    candles.forEach((candle, index) => {
      delete candle.dataset.flame;
      scheduleWish(() => {
        candle.dataset.flame = 'lit';
      }, 110 * (index + 1));
    });
    scheduleWish(() => {
      wishPhase = 'ready';
      blowButton.removeAttribute('aria-disabled');
    }, 110 * (candles.length + 1));
  }

  function blowCandles(direction = 1) {
    if (wishPhase !== 'ready') return;
    wishPhase = 'blowing';
    blowButton.setAttribute('aria-disabled', 'true');

    const order = direction < 0 ? [...candles].reverse() : candles;
    order.forEach((candle, index) => {
      scheduleWish(() => {
        candle.dataset.flame = 'out';
      }, 75 * index);
    });
    scheduleWish(() => {
      const title = document.createElement('strong');
      title.textContent = 'Пусть сбудется!';
      const message = document.createElement('p');
      message.textContent = birthday.wishMessage;
      wishResult.append(title, message);
      wishInstructions.hidden = true;
      wishPhase = 'done';
      blowButton.textContent = 'Зажечь снова';
      blowButton.removeAttribute('aria-disabled');
      gift.hidden = false;
      gift.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      telegram?.HapticFeedback?.notificationOccurred?.('success');
    }, 75 * (candles.length - 1) + 360);
  }

  function resetGift() {
    gift.dataset.stage = 'closed';
    giftLabel.textContent = 'Нажми на подарок';
    gift.removeAttribute('aria-disabled');
  }

  function advanceGift() {
    if (currentScreen !== 'wish' || wishPhase !== 'done') return;
    if (gift.dataset.stage === 'closed') {
      gift.dataset.stage = 'shaken';
      giftLabel.textContent = 'Нажми ещё раз';
      telegram?.HapticFeedback?.impactOccurred?.('light');
    } else if (gift.dataset.stage === 'shaken') {
      gift.dataset.stage = 'opening';
      giftLabel.textContent = 'Подарок открывается…';
      gift.setAttribute('aria-disabled', 'true');
      scheduleWish(() => showScreen('gallery'), 780);
    }
  }

  fillLetter();
  document.querySelectorAll('[data-screen]').forEach((button) => {
    button.addEventListener('click', () => showScreen(button.dataset.screen));
  });
  envelopeAction.addEventListener('click', advanceEnvelope);
  gift.addEventListener('click', advanceGift);
  envelope.addEventListener('click', (event) => {
    if (ignoreEnvelopeClick && event.detail > 0) return;
    advanceEnvelope();
  });
  blowButton.addEventListener('click', () => {
    if (wishPhase === 'done') lightCandles();
    else blowCandles();
  });
  app.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (currentScreen === 'home' && envelope.contains(event.target)) {
      ignoreEnvelopeClick = false;
      if (envelope.dataset.stage === 'extracting') return;
      envelope.setPointerCapture(event.pointerId);
    } else if (currentScreen !== 'wish' || wishPhase !== 'ready' || event.target.closest('button')) {
      return;
    }
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  app.addEventListener('pointermove', (event) => {
    if (swipeStart?.id !== event.pointerId || currentScreen !== 'home'
        || envelope.dataset.stage !== 'open' || reducedMotion.matches) return;
    const pull = Math.min(64, Math.max(0, swipeStart.y - event.clientY));
    if (pull < 8 && !envelope.classList.contains('envelope-pulling')) return;
    envelope.classList.add('envelope-pulling');
    envelope.style.setProperty('--pull', `${-pull}px`);
  });
  app.addEventListener('pointerup', (event) => {
    if (swipeStart?.id !== event.pointerId) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (currentScreen === 'home') {
      ignoreEnvelopeClick = Math.hypot(dx, dy) >= 12;
      if (-dy >= 35 && -dy > Math.abs(dx) * 1.2) advanceEnvelope();
      resetEnvelopePull();
    } else if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      blowCandles(Math.sign(dx));
    }
  });
  app.addEventListener('pointercancel', (event) => {
    if (swipeStart?.id !== event.pointerId) return;
    swipeStart = null;
    if (currentScreen === 'home') resetEnvelopePull();
  });

  function updateTelegramNavigation() {
    if (currentScreen === 'home') {
      telegram?.BackButton?.hide();
      telegram?.disableVerticalSwipes?.();
    } else {
      telegram?.BackButton?.show();
      telegram?.enableVerticalSwipes?.();
    }
  }

  function connectTelegram() {
    if (telegram || !window.Telegram?.WebApp) return;
    telegram = window.Telegram.WebApp;
    telegram.BackButton?.onClick(() => {
      if (currentScreen === 'gallery') showScreen('wish');
      else showScreen(currentScreen === 'wish' ? wishReturnScreen : 'home');
    });
    updateTelegramNavigation();
    telegram.setHeaderColor?.('#faf2e7');
    telegram.setBackgroundColor?.('#faf2e7');
    telegram.expand?.();
    telegram.ready?.();
  }

  document.querySelector('#telegram-sdk').addEventListener('load', connectTelegram, { once: true });
  connectTelegram();
})();
