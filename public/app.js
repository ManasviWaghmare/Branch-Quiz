/**
 * Swara's Branch Quiz - Frontend App
 * ----------------------------------
 * - Loads quiz data from backend (/api/quiz)
 * - Collects answers and submits to backend (/api/submit)
 * - Supports share links (/result/:id) via /api/result/:id
 *
 * Main editable content lives in server.js (QUESTIONS / RESULTS).
 */

(() => {
  'use strict';

  const state = {
    meta: null,
    questions: [],
    current: 0,
    // answersByQuestionId: { [questionId]: optionId }
    answersByQuestionId: {},
    submitting: false,
    result: null,
    resultId: null,
    shareText: '',
    loaded: false
  };

  // DOM refs
  const introScreen = document.getElementById('intro-screen');
  const quizScreen = document.getElementById('quiz-screen');
  const resultScreen = document.getElementById('result-screen');
  const startBtn = document.getElementById('start-btn');
  const backBtn = document.getElementById('back-btn');
  const retakeBtn = document.getElementById('retake-btn');
  const copyBtn = document.getElementById('copy-btn');
  const copyBtnText = document.getElementById('copy-btn-text');
  const questionCard = document.getElementById('question-card');
  const qNumber = document.getElementById('q-number');
  const qText = document.getElementById('q-text');
  const optionsEl = document.getElementById('options');
  const progressBar = document.getElementById('progress-bar');
  const progressStep = document.getElementById('progress-step');
  const progressPercent = document.getElementById('progress-percent');
  const progressTotal = document.getElementById('progress-total');
  const progressTrack = document.querySelector('.progress-track');
  const navHint = document.getElementById('nav-hint');
  const apiStatus = document.getElementById('api-status');
  const apiStatusText = document.getElementById('api-status-text');
  const headerPill = document.getElementById('header-pill');

  const resultBadgeText = document.getElementById('result-badge-text');
  const resultName = document.getElementById('result-name');
  const resultTagline = document.getElementById('result-tagline');
  const resultDescription = document.getElementById('result-description');
  const resultTraits = document.getElementById('result-traits');

  const shareWhatsAppBtn = document.getElementById('share-whatsapp');
  const shareXBtn = document.getElementById('share-x');
  const shareLinkBtn = document.getElementById('share-link');
  const shareLinkText = document.getElementById('share-link-text');

  let advanceTimer = null;
  let advanceToken = 0;

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  }

  function setStatus(message, type) {
    apiStatusText.textContent = message;
    apiStatus.classList.remove('ready', 'error');
    if (type) apiStatus.classList.add(type);
  }

  function setHint(message, isError) {
    navHint.textContent = message;
    navHint.classList.toggle('error', !!isError);
  }

  function scrollToQuiz() {
    const top = document.querySelector('.quiz-section').offsetTop - 20;
    window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function getTotal() {
    return state.questions.length || 10;
  }

  function updateProgress() {
    const total = getTotal();
    const num = Math.min(state.current + 1, total);
    const pct = Math.round((num / total) * 100);
    progressBar.style.width = pct + '%';
    progressStep.textContent = pad(num);
    progressTotal.textContent = String(total);
    progressPercent.textContent = pct + '% complete';
    progressTrack.setAttribute('aria-valuenow', String(num));
    progressTrack.setAttribute('aria-valuemax', String(total));
  }

  function getCurrentQuestion() {
    return state.questions[state.current];
  }

  function getSelectedOptionId(questionId) {
    return state.answersByQuestionId[questionId] || null;
  }

  function renderQuestion(direction) {
    const q = getCurrentQuestion();
    if (!q) return;

    const total = getTotal();
    const num = state.current + 1;
    const selected = getSelectedOptionId(q.id);

    updateProgress();

    qNumber.textContent = 'Question ' + pad(num);
    qText.textContent = q.text;

    optionsEl.innerHTML = '';
    q.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option' + (selected === opt.id ? ' selected' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', selected === opt.id ? 'true' : 'false');
      btn.dataset.optionId = opt.id;
      btn.disabled = state.submitting;
      btn.innerHTML = `
        <span class="option-indicator" aria-hidden="true"></span>
        <span class="option-text">${escapeHtml(opt.text)}</span>
      `;
      btn.addEventListener('click', () => onSelectOption(q.id, opt.id));
      optionsEl.appendChild(btn);
    });

    backBtn.disabled = state.current === 0 || state.submitting;

    if (state.submitting) {
      setHint('Calculating your result on the server...', false);
    } else if (selected) {
      setHint(state.current === total - 1 ? 'Answer selected. Submitting your result...' : 'Nice choice. Next question coming up...', false);
    } else {
      setHint('Pick an option to continue.', false);
    }

    // Restart animation
    questionCard.classList.remove('enter', 'enter-back');
    void questionCard.offsetWidth; // reflow
    questionCard.classList.add(direction === 'back' ? 'enter-back' : 'enter');
  }

  function onSelectOption(questionId, optionId) {
    if (state.submitting) return;
    state.answersByQuestionId[questionId] = optionId;
    advanceToken += 1;
    const token = advanceToken;

    // Update selected UI
    optionsEl.querySelectorAll('.option').forEach((btn) => {
      const isSelected = btn.dataset.optionId === optionId;
      btn.classList.toggle('selected', isSelected);
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    });

    const isLast = state.current === getTotal() - 1;
    setHint(isLast ? 'Calculating your result...' : 'Nice choice. Next question coming up...', false);

    if (advanceTimer) clearTimeout(advanceTimer);
    const delay = prefersReducedMotion() ? 120 : 420;
    advanceTimer = setTimeout(() => {
      if (token !== advanceToken) return;
      if (state.current < getTotal() - 1) {
        state.current += 1;
        renderQuestion('forward');
      } else {
        submitQuiz();
      }
    }, delay);
  }

  function goBack() {
    if (state.current === 0 || state.submitting) return;
    if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
    advanceToken += 1;
    state.current -= 1;
    renderQuestion('back');
  }

  function buildAnswersPayload() {
    return state.questions.map((q) => ({
      questionId: q.id,
      optionId: state.answersByQuestionId[q.id]
    }));
  }

  async function submitQuiz() {
    if (state.submitting) return;
    state.submitting = true;
    backBtn.disabled = true;
    optionsEl.querySelectorAll('.option').forEach(btn => { btn.disabled = true; });
    setHint('Calculating your result on the server...', false);

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: buildAnswersPayload() })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not calculate your result. Please try again.');
      }

      state.result = data.result;
      state.resultId = data.resultId;
      state.shareText = data.shareText || buildShareText(data.result);

      // Update URL to shareable result link
      const shareUrl = new URL(window.location.href);
      shareUrl.pathname = '/result/' + encodeURIComponent(data.resultId);
      shareUrl.search = '';
      window.history.replaceState({ resultId: data.resultId }, '', shareUrl.toString());

      showResult(data.result, { sharedView: false });
    } catch (err) {
      state.submitting = false;
      optionsEl.querySelectorAll('.option').forEach(btn => { btn.disabled = false; });
      backBtn.disabled = state.current === 0;
      setHint(err.message || 'Something went wrong. Please tap an option to try again.', true);
    }
  }

  function buildShareText(result) {
    if (!result) return "I took Swara's 'Which Branch Suits You?' quiz!";
    return `I got ${result.name} on Swara's "Which Branch Suits You?" quiz! ${result.tagline}`;
  }

  function getShareUrl() {
    return window.location.href;
  }

  function showResult(result, opts = {}) {
    const sharedView = !!opts.sharedView;
    state.submitting = false;

    // Theme accents for result
    document.documentElement.style.setProperty('--result-color', result.color || '#7CFF6B');
    document.documentElement.style.setProperty('--result-glow', result.glow || 'rgba(124, 255, 107, 0.22)');

    resultBadgeText.textContent = sharedView ? 'Shared result' : 'Your result';
    resultName.textContent = result.name || 'Your branch';
    resultTagline.textContent = result.tagline || '';
    resultDescription.textContent = result.description || '';

    resultTraits.innerHTML = '';
    (result.traits || []).forEach((trait) => {
      const span = document.createElement('span');
      span.className = 'trait';
      span.textContent = trait;
      resultTraits.appendChild(span);
    });

    // Switch screens
    introScreen.classList.add('hidden');
    quizScreen.classList.remove('active');
    resultScreen.classList.add('active');

    // Reveal animation
    const card = document.getElementById('result-card');
    card.classList.remove('visible');
    requestAnimationFrame(() => {
      card.classList.add('visible');
    });

    scrollToQuiz();
  }

  async function copyTextToClipboard(text, successLabel, buttonTextEl, buttonEl) {
    try {
      await navigator.clipboard.writeText(text);
      buttonEl.classList.add('copied');
      const original = buttonTextEl.textContent;
      buttonTextEl.textContent = successLabel;
      setTimeout(() => {
        buttonEl.classList.remove('copied');
        buttonTextEl.textContent = original;
      }, 1800);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        buttonEl.classList.add('copied');
        const original = buttonTextEl.textContent;
        buttonTextEl.textContent = successLabel;
        setTimeout(() => {
          buttonEl.classList.remove('copied');
          buttonTextEl.textContent = original;
        }, 1800);
      } catch (_) {
        const original = buttonTextEl.textContent;
        buttonTextEl.textContent = 'Copy failed';
        setTimeout(() => { buttonTextEl.textContent = original; }, 1800);
      }
      document.body.removeChild(ta);
    }
  }

  function shareWhatsApp() {
    const text = encodeURIComponent((state.shareText || buildShareText(state.result)) + '\n' + getShareUrl());
    window.open('https://wa.me/?text=' + text, '_blank', 'noopener,noreferrer');
  }

  function shareX() {
    const text = encodeURIComponent(state.shareText || buildShareText(state.result));
    const url = encodeURIComponent(getShareUrl());
    window.open('https://twitter.com/intent/tweet?text=' + text + '&url=' + url, '_blank', 'noopener,noreferrer');
  }

  async function copyResult() {
    const text = (state.shareText || buildShareText(state.result)) + '\n' + getShareUrl();
    await copyTextToClipboard(text, 'Copied!', copyBtnText, copyBtn);
  }

  async function copyShareLink() {
    await copyTextToClipboard(getShareUrl(), 'Link copied!', shareLinkText, shareLinkBtn);
  }

  function resetQuizState() {
    state.current = 0;
    state.answersByQuestionId = {};
    state.submitting = false;
    state.result = null;
    // keep loaded questions/meta
  }

  function startQuiz() {
    if (!state.loaded || !state.questions.length) {
      setStatus('Quiz is still loading. Please try again in a moment.', 'error');
      return;
    }
    resetQuizState();
    introScreen.classList.add('hidden');
    resultScreen.classList.remove('active');
    quizScreen.classList.add('active');

    // Reset to a clean quiz URL (remove /result/:id share link when starting fresh)
    const url = new URL(window.location.href);
    if (url.pathname.startsWith('/result/')) {
      url.pathname = '/';
      window.history.replaceState({}, '', url.toString());
    }

    renderQuestion('forward');
    scrollToQuiz();
  }

  function retakeQuiz() {
    resetQuizState();
    resultScreen.classList.remove('active');
    quizScreen.classList.remove('active');
    introScreen.classList.remove('hidden');

    const url = new URL(window.location.href);
    if (url.pathname.startsWith('/result/')) {
      url.pathname = '/';
      window.history.replaceState({}, '', url.toString());
    }

    document.documentElement.style.setProperty('--result-color', '#7CFF6B');
    document.documentElement.style.setProperty('--result-glow', 'rgba(124, 255, 107, 0.22)');
    scrollToTop();
  }

  async function loadQuiz() {
    setStatus('Connecting to quiz server...', null);
    startBtn.disabled = true;
    startBtn.classList.add('loading-pulse');

    try {
      const res = await fetch('/api/quiz', { headers: { 'Accept': 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.meta || !Array.isArray(data.questions)) {
        throw new Error(data.error || 'Could not load quiz data.');
      }
      state.meta = data.meta;
      state.questions = data.questions;
      state.loaded = true;

      const total = data.meta.totalQuestions || data.questions.length;
      headerPill.textContent = `${total} Questions`;
      progressTotal.textContent = String(total);
      progressTrack.setAttribute('aria-valuemax', String(total));

      setStatus('Quiz ready. Your result is calculated on the server.', 'ready');
      startBtn.disabled = false;
      startBtn.classList.remove('loading-pulse');
    } catch (err) {
      console.error(err);
      setStatus('Could not connect to the quiz server. Make sure the backend is running.', 'error');
      startBtn.disabled = false;
      startBtn.classList.remove('loading-pulse');
      startBtn.addEventListener('click', retryLoadOnce, { once: true });
    }
  }

  function retryLoadOnce() {
    loadQuiz().then(() => {
      // no-op, button is already wired normally
    });
  }

  async function loadSharedResultFromPath() {
    const match = window.location.pathname.match(/^\/result\/([^/?#]+)/);
    if (!match) return false;
    const id = decodeURIComponent(match[1]);

    try {
      setStatus('Loading shared result...', null);
      const res = await fetch('/api/result/' + encodeURIComponent(id), { headers: { 'Accept': 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.result) {
        throw new Error(data.error || 'Shared result not found.');
      }
      state.result = data.result;
      state.resultId = data.resultId;
      state.shareText = data.shareText || buildShareText(data.result);
      showResult(data.result, { sharedView: true });
      setStatus('Shared result loaded. You can take the quiz too.', 'ready');
      return true;
    } catch (err) {
      console.error(err);
      setStatus('Shared result could not be loaded. You can still take the quiz.', 'error');
      return false;
    }
  }

  /* ==========================================================
     SCROLL REVEAL (IntersectionObserver)
     ========================================================== */
  function initReveal() {
    const revealEls = document.querySelectorAll('.reveal');
    if (prefersReducedMotion()) {
      revealEls.forEach(el => el.classList.add('visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(el => observer.observe(el));
  }

  // Reveal result card when it becomes active
  const resultObserver = new MutationObserver(() => {
    if (resultScreen.classList.contains('active')) {
      const card = document.getElementById('result-card');
      if (card && !card.classList.contains('visible')) {
        setTimeout(() => card.classList.add('visible'), 60);
      }
    }
  });
  resultObserver.observe(resultScreen, { attributes: true, attributeFilter: ['class'] });

  /* ==========================================================
     EVENT LISTENERS
     ========================================================== */
  startBtn.addEventListener('click', startQuiz);
  backBtn.addEventListener('click', goBack);
  retakeBtn.addEventListener('click', retakeQuiz);
  copyBtn.addEventListener('click', copyResult);
  shareWhatsAppBtn.addEventListener('click', shareWhatsApp);
  shareXBtn.addEventListener('click', shareX);
  shareLinkBtn.addEventListener('click', copyShareLink);

  /* ==========================================================
     INIT
     ========================================================== */
  document.addEventListener('DOMContentLoaded', async () => {
    initReveal();
    await loadQuiz();
    await loadSharedResultFromPath();
  });
})();
