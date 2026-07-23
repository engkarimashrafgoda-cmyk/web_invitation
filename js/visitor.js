/* ═══════════════════════════════════════════════════════════════
   صفحة الزوار — Visitor JavaScript
   منطق الصفحة الرئيسية: العد التنازلي، الموسيقى، الرسائل
   
   تم تعديله للعمل بدون Firebase
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── الحالة ───────────────────────────────────────────── */
  let eventConfig = { ...DEFAULT_CONFIG };

  /* ── عناصر DOM ────────────────────────────────────────── */
  const heroDateEl = document.getElementById('heroDate');
  const heroTimeEl = document.getElementById('heroTime');
  const dateValEl = document.getElementById('dateVal');
  const timeValEl = document.getElementById('timeVal');
  const venueValEl = document.getElementById('venueVal');
  const mapsBtn = document.getElementById('mapsBtn');
  const footDateEl = document.getElementById('footDate');

  const tilesEl = document.getElementById('tiles');
  const doneEl = document.getElementById('doneMsg');
  const num = {
    d: document.getElementById('cd-d'),
    h: document.getElementById('cd-h'),
    m: document.getElementById('cd-m'),
    s: document.getElementById('cd-s')
  };
  let timer = null;
  let countdownStart = null;

  /* ── دوال مساعدة ──────────────────────────────────────── */

  // تحويل الأرقام إلى الأرقام العربية
  const toArabicNum = (str) =>
    String(str).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

  const pad2 = (n) => String(n).padStart(2, '0');

  // تنسيق التاريخ بالعربية
  function formatArabicDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const dayName = days[date.getDay()];
    const dayNum = toArabicNum(date.getDate());
    const monthName = months[date.getMonth()];
    const year = toArabicNum(date.getFullYear());
    return `${dayName} ${dayNum} ${monthName} ${year}`;
  }

  // تنسيق الوقت بالعربية
  function formatArabicTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const period = hours >= 12 ? 'مساءً' : 'صباحاً';
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
    const hStr = toArabicNum(displayHours);
    const mStr = toArabicNum(pad2(minutes));
    return `${hStr}:${mStr} ${period}`;
  }

  // الوصف اللفظي للوقت (مثل "في تمام الثامنة مساءً")
  function formatArabicTimeVerbose(timeStr) {
    const [hours] = timeStr.split(':').map(Number);
    const period = hours >= 12 ? 'مساءً' : 'صباحاً';
    const hourWords = ['الثانية عشرة', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة',
                       'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة'];
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 0 : hours);
    return `في تمام ${hourWords[displayHours]} ${period}`;
  }

  // تنسيق تاريخ قصير للفوتر (٠٣ / ٠٨ / ٢٠٢٦)
  function formatShortDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    const day = toArabicNum(pad2(date.getDate()));
    const month = toArabicNum(pad2(date.getMonth() + 1));
    const year = toArabicNum(date.getFullYear());
    return `${day} / ${month} / ${year}`;
  }

  // تجزئة كلمة المرور باستخدام SHA-256
  async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // تنسيق الطابع الزمني للرسالة
  function formatMessageTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'الآن';
    if (diffMin < 60) return `منذ ${toArabicNum(diffMin)} دقيقة`;
    if (diffHour < 24) return `منذ ${toArabicNum(diffHour)} ساعة`;
    if (diffDay < 7) return `منذ ${toArabicNum(diffDay)} يوم`;

    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return `${days[date.getDay()]} ${toArabicNum(date.getDate())} ${months[date.getMonth()]}`;
  }

  /* ── تطبيق التفاصيل على الصفحة ────────────────────────── */
  function applyEventConfig() {
    // النصوص
    const dateText = formatArabicDate(eventConfig.date);
    const timeText = formatArabicTime(eventConfig.time);
    const timeVerbose = formatArabicTimeVerbose(eventConfig.time);
    const shortDate = formatShortDate(eventConfig.date);

    heroDateEl.textContent = dateText;
    heroTimeEl.textContent = timeVerbose;
    dateValEl.textContent = dateText;
    timeValEl.textContent = timeText;
    venueValEl.textContent = eventConfig.venue;
    footDateEl.textContent = shortDate;
    mapsBtn.href = eventConfig.mapsUrl;

    // العد التنازلي
    const isoDateTime = eventConfig.date + 'T' + eventConfig.time + ':00';
    // نضيف توقيت القاهرة (+03:00) لأن الحدث في مصر
    countdownStart = new Date(isoDateTime + '+03:00');
    startCountdown();
  }

  /* ── العد التنازلي ────────────────────────────────────── */
  function startCountdown() {
    if (timer) clearInterval(timer);
    tick();
    timer = setInterval(tick, 1000);
  }

  function tick() {
    if (!countdownStart) return;
    const diff = countdownStart.getTime() - Date.now();
    if (diff <= 0) {
      tilesEl.style.display = 'none';
      doneEl.style.display = 'block';
      if (timer) { clearInterval(timer); timer = null; }
      return;
    }
    tilesEl.style.display = '';
    doneEl.style.display = 'none';
    num.d.textContent = toArabicNum(Math.floor(diff / 864e5));
    num.h.textContent = toArabicNum(pad2(Math.floor(diff / 36e5) % 24));
    num.m.textContent = toArabicNum(pad2(Math.floor(diff / 6e4) % 60));
    num.s.textContent = toArabicNum(pad2(Math.floor(diff / 1e3) % 60));
  }

  /* ── الرسائل: الإرسال والعرض ──────────────────────────── */
  const messageForm = document.getElementById('messageForm');
  const msgNameInput = document.getElementById('msgName');
  const msgTextInput = document.getElementById('msgText');
  const formStatus = document.getElementById('formStatus');
  const messagesList = document.getElementById('messagesList');
  const messagesEmpty = document.getElementById('messagesEmpty');

  function showFormStatus(msg, type) {
    formStatus.textContent = msg;
    formStatus.className = 'form-status ' + type;
    if (type === 'success') {
      setTimeout(() => {
        formStatus.textContent = '';
        formStatus.className = 'form-status';
      }, 4000);
    }
  }

  // الإرسال - يتم حفظ الرسالة محلياً
  messageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = msgNameInput.value.trim();
    const text = msgTextInput.value.trim();

    if (!name || !text) {
      showFormStatus('من فضلك اكتب اسمك ورسالتك.', 'error');
      return;
    }

    const submitBtn = messageForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>جاري الإرسال...</span>';

    try {
      // إضافة الرسالة الجديدة للقائمة المحلية
      const newMessage = {
        name: name,
        text: text,
        timestamp: Date.now()
      };
      
      // إضافة للتعليقات المزيفة وعرضها
      FAKE_MESSAGES.unshift(newMessage);
      renderFakeMessages();
      
      showFormStatus('تم إرسال تهنئتك بنجاح! شكراً لك 🤍', 'success');
      messageForm.reset();
    } catch (err) {
      console.error('Send error:', err);
      showFormStatus('حدث خطأ أثناء الإرسال. حاول مرة أخرى.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:19px;height:19px"><use href="#i-send"></use></svg><span>إرسال التهنئة</span>';
    }
  });

  // عرض التعليقات المزيفة
  function renderFakeMessages() {
    renderMessages(FAKE_MESSAGES);
  }

  // عرض الرسائل
  function renderMessages(messages) {
    messagesList.innerHTML = '';

    if (!messages || messages.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'messages-empty';
      empty.textContent = 'لا توجد رسائل بعد — كن أول من يهنئهم!';
      messagesList.appendChild(empty);
      return;
    }

    // ترتيب الرسائل: الأحدث أولاً
    const sortedMessages = [...messages].sort((a, b) => {
      const ta = (a.timestamp || 0);
      const tb = (b.timestamp || 0);
      return tb - ta;
    });

    sortedMessages.forEach((msg) => {
      const card = document.createElement('div');
      card.className = 'message-card';

      const head = document.createElement('div');
      head.className = 'message-head';

      const nameEl = document.createElement('span');
      nameEl.className = 'message-name';
      nameEl.textContent = msg.name || 'زائر';

      const timeEl = document.createElement('span');
      timeEl.className = 'message-time';
      timeEl.textContent = msg.timestamp ? formatMessageTime(msg.timestamp) : '';

      head.appendChild(nameEl);
      head.appendChild(timeEl);

      const textEl = document.createElement('div');
      textEl.className = 'message-text';
      textEl.textContent = msg.text || '';

      card.appendChild(head);
      card.appendChild(textEl);
      messagesList.appendChild(card);
    });
    
    // تحديث عداد الرسائل في لوحة الإدارة إذا وجد
    const badge = document.getElementById('msgBadge');
    if (badge) {
      badge.textContent = toArabicNum(sortedMessages.length);
    }
  }

  /* ── الموسيقى ─────────────────────────────────────────── */
  const music = document.getElementById('bgMusic');
  const musicBtn = document.getElementById('musicBtn');
  let musicWanted = true;

  music.volume = 0.45;

  music.addEventListener('loadedmetadata', () => musicBtn.classList.add('ready'));
  music.addEventListener('error', () => console.warn('Music failed to load'));

  // تحميل ملف الموسيقى
  music.src = 'assets/music.mp3';
  music.load();

  music.addEventListener('play', () => {
    musicBtn.classList.add('playing');
    musicBtn.setAttribute('aria-pressed', 'true');
  });
  music.addEventListener('pause', () => {
    musicBtn.classList.remove('playing');
    musicBtn.setAttribute('aria-pressed', 'false');
  });

  function playMusic() {
    if (musicWanted && music.paused) {
      const p = music.play();
      if (p !== undefined) {
        p.catch(() => {
          console.log('Auto-play prevented, waiting for interaction.');
        });
      }
    }
  }

  musicBtn.addEventListener('click', () => {
    if (music.paused) { musicWanted = true; playMusic(); }
    else { musicWanted = false; music.pause(); }
  });

  /* ── شاشة الدخول ──────────────────────────────────────── */
  const enterEl = document.getElementById('enter');
  const heroEl = document.querySelector('.hero');
  document.getElementById('enterBtn').addEventListener('click', () => {
    enterEl.classList.add('hidden');
    heroEl.classList.add('in');
    playMusic();
    initReveals();
  });

  /* ── تأثيرات الظهور ───────────────────────────────────── */
  let revealsStarted = false;
  function initReveals() {
    if (revealsStarted) return;
    revealsStarted = true;
    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('in'));
    }
  }

  /* ── البدء ────────────────────────────────────────────── */
  applyEventConfig();        // تطبيق القيم الافتراضية فوراً
  renderFakeMessages();       // عرض التعليقات المزيفة

})();
