/* ═══════════════════════════════════════════════════════════════
   لوحة الإدارة — Admin JavaScript
   تسجيل الدخول، إدارة الرسائل، تعديل تفاصيل الحفل، تغيير كلمة المرور
   
   تم تعديله للعمل بدون Firebase (وضع محلي)
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── الحالة ───────────────────────────────────────────── */
  let isLoggedIn = false;
  
  // كلمة المرور الحالية (تُحفظ في localStorage)
  let currentPassword = localStorage.getItem('adminPassword') || DEFAULT_ADMIN_PASSWORD;

  /* ── عناصر DOM ────────────────────────────────────────── */
  const loginScreen = document.getElementById('loginScreen');
  const adminScreen = document.getElementById('adminScreen');
  const loginForm = document.getElementById('loginForm');
  const passwordInput = document.getElementById('passwordInput');
  const loginError = document.getElementById('loginError');
  const logoutBtn = document.getElementById('logoutBtn');

  /* ── دوال مساعدة ──────────────────────────────────────── */
  async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  const toArabicNum = (str) =>
    String(str).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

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
    const h = toArabicNum(date.getHours().toString().padStart(2, '0'));
    const m = toArabicNum(date.getMinutes().toString().padStart(2, '0'));
    return `${days[date.getDay()]} ${toArabicNum(date.getDate())} ${months[date.getMonth()]} - ${h}:${m}`;
  }

  function showStatus(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.className = 'status-msg ' + type;
    setTimeout(() => {
      el.className = 'status-msg';
      el.textContent = '';
    }, 5000);
  }

  /* ═══════════════════════════════════════════════════════
     تسجيل الدخول
     ═══════════════════════════════════════════════════════ */
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const entered = passwordInput.value;

    loginError.textContent = '';

    // التحقق من كلمة المرور المحلية
    if (entered === currentPassword) {
      loginSuccess();
    } else {
      loginError.textContent = 'كلمة المرور غير صحيحة';
    }
  });

  function loginSuccess() {
    isLoggedIn = true;
    loginScreen.style.display = 'none';
    adminScreen.classList.add('active');
    loadMessages();
    loadEventForm();
  }

  logoutBtn.addEventListener('click', () => {
    isLoggedIn = false;
    adminScreen.classList.remove('active');
    loginScreen.style.display = 'flex';
    passwordInput.value = '';
    loginError.textContent = '';
  });

  /* ═══════════════════════════════════════════════════════
     التبويبات
     ═══════════════════════════════════════════════════════ */
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    });
  });

  /* ═══════════════════════════════════════════════════════
     الرسائل — العرض والحذف
     ═══════════════════════════════════════════════════════ */
  const adminMessagesList = document.getElementById('adminMessagesList');
  const msgBadge = document.getElementById('msgBadge');

  function loadMessages() {
    // عرض التعليقات المزيفة من FAKE_MESSAGES
    renderAdminMessages(FAKE_MESSAGES);
  }

  function renderAdminMessages(messages) {
    adminMessagesList.innerHTML = '';

    if (!messages || messages.length === 0) {
      msgBadge.textContent = '٠';
      adminMessagesList.innerHTML = `
        <div class="admin-empty">
          <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-empty"></use></svg>
          <p>لا توجد رسائل بعد.</p>
        </div>`;
      return;
    }

    // ترتيب الرسائل: الأحدث أولاً
    const sortedMessages = [...messages].sort((a, b) => {
      const ta = (a.timestamp || 0);
      const tb = (b.timestamp || 0);
      return tb - ta;
    });

    msgBadge.textContent = toArabicNum(sortedMessages.length);

    const list = document.createElement('div');
    list.className = 'admin-messages-list';

    sortedMessages.forEach((msg, index) => {
      const card = document.createElement('div');
      card.className = 'admin-message-card';

      const body = document.createElement('div');
      body.className = 'admin-message-body';

      const head = document.createElement('div');
      head.className = 'admin-message-head';

      const nameEl = document.createElement('span');
      nameEl.className = 'admin-message-name';
      nameEl.textContent = msg.name || 'زائر';

      const timeEl = document.createElement('span');
      timeEl.className = 'admin-message-time';
      timeEl.textContent = msg.timestamp ? formatMessageTime(msg.timestamp) : '';

      head.appendChild(nameEl);
      head.appendChild(timeEl);

      const textEl = document.createElement('div');
      textEl.className = 'admin-message-text';
      textEl.textContent = msg.text || '';

      body.appendChild(head);
      body.appendChild(textEl);

      // زر الحذف
      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-danger';
      delBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-trash"></use></svg><span>حذف</span>';
      delBtn.addEventListener('click', () => deleteMessage(index, delBtn));

      card.appendChild(body);
      card.appendChild(delBtn);
      list.appendChild(card);
    });

    adminMessagesList.appendChild(list);
  }

  function deleteMessage(index, btn) {
    if (!confirm('هل أنت متأكد من حذف هذه الرسالة؟')) return;

    btn.disabled = true;
    btn.innerHTML = '<span>جاري الحذف...</span>';

    try {
      // حذف من المصفوفة المحلية
      FAKE_MESSAGES.splice(index, 1);
      loadMessages(); // إعادة تحميل القائمة
    } catch (err) {
      console.error('Delete error:', err);
      alert('حدث خطأ أثناء الحذف. حاول مرة أخرى.');
      btn.disabled = false;
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-trash"></use></svg><span>حذف</span>';
    }
  }

  /* ═══════════════════════════════════════════════════════
     تعديل تفاصيل الحفل
     ═══════════════════════════════════════════════════════ */
  const eventForm = document.getElementById('eventForm');
  const evtDate = document.getElementById('evtDate');
  const evtTime = document.getElementById('evtTime');
  const evtVenue = document.getElementById('evtVenue');
  const evtMaps = document.getElementById('evtMaps');

  function loadEventForm() {
    // تحميل القيم الافتراضية من DEFAULT_CONFIG
    evtDate.value = DEFAULT_CONFIG.date;
    evtTime.value = DEFAULT_CONFIG.time;
    evtVenue.value = DEFAULT_CONFIG.venue;
    evtMaps.value = DEFAULT_CONFIG.mapsUrl;
  }

  eventForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const config = {
      date: evtDate.value,
      time: evtTime.value,
      venue: evtVenue.value.trim(),
      mapsUrl: evtMaps.value.trim()
    };

    if (!config.date || !config.time || !config.venue || !config.mapsUrl) {
      showStatus('eventStatus', 'من فضلك املأ جميع الحقول.', 'error');
      return;
    }

    const submitBtn = eventForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>جاري الحفظ...</span>';

    try {
      // تحديث القيم الافتراضية
      DEFAULT_CONFIG.date = config.date;
      DEFAULT_CONFIG.time = config.time;
      DEFAULT_CONFIG.venue = config.venue;
      DEFAULT_CONFIG.mapsUrl = config.mapsUrl;
      
      showStatus('eventStatus', 'تم حفظ التغييرات بنجاح! ✅', 'success');
      
      // إعادة تطبيق التغييرات على الصفحة الرئيسية إذا كانت مفتوحة
      if (typeof applyEventConfig === 'function') {
        applyEventConfig();
      }
    } catch (err) {
      console.error('Save error:', err);
      showStatus('eventStatus', 'حدث خطأ أثناء الحفظ: ' + err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-save"></use></svg><span>حفظ التغييرات</span>';
    }
  });

  /* ═══════════════════════════════════════════════════════
     تغيير كلمة المرور
     ═══════════════════════════════════════════════════════ */
  const passwordForm = document.getElementById('passwordForm');
  const pwdCurrent = document.getElementById('pwdCurrent');
  const pwdNew = document.getElementById('pwdNew');
  const pwdConfirm = document.getElementById('pwdConfirm');

  passwordForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const current = pwdCurrent.value;
    const newPwd = pwdNew.value;
    const confirmPwd = pwdConfirm.value;

    if (newPwd !== confirmPwd) {
      showStatus('pwdStatus', 'كلمتا المرور الجديدتان غير متطابقتين.', 'error');
      return;
    }

    if (newPwd.length < 6) {
      showStatus('pwdStatus', 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.', 'error');
      return;
    }

    const submitBtn = passwordForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>جاري التحديث...</span>';

    try {
      // التحقق من كلمة المرور الحالية
      if (current !== currentPassword) {
        showStatus('pwdStatus', 'كلمة المرور الحالية غير صحيحة.', 'error');
        return;
      }

      // تحديث كلمة المرور المحلية
      currentPassword = newPwd;
      localStorage.setItem('adminPassword', newPwd);

      showStatus('pwdStatus', 'تم تحديث كلمة المرور بنجاح! ✅', 'success');
      passwordForm.reset();
    } catch (err) {
      console.error('Password change error:', err);
      showStatus('pwdStatus', 'حدث خطأ: ' + err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-save"></use></svg><span>تحديث كلمة المرور</span>';
    }
  });

  /* ── البدء ────────────────────────────────────────────── */
  // لا حاجة لتهيئة Firebase - الموقع يعمل محلياً

})();
