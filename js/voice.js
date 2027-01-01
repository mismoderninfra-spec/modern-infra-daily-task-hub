    // ===== Voice input (हिंदी + English) for every mic button =====
    (function () {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        const st = document.createElement('style');
        st.textContent = '[data-voice-for],[data-voice-lang]{display:none!important}';
        document.head.appendChild(st);
        return;
      }
      const LANGS = [['hi-IN', 'हि'], ['en-IN', 'EN']];
      // Android Chrome repeats words in continuous mode, so listen one sentence at a time and restart.
      const ANDROID = /Android/i.test(navigator.userAgent);
      let li = 0, cur = null;
      try { li = localStorage.getItem('mip_voice_lang') === '1' ? 1 : 0; } catch (e) {}
      const showLang = () => document.querySelectorAll('[data-voice-lang]').forEach(b => { b.textContent = LANGS[li][1]; });
      showLang();
      const join = (a, b) => (a + ' ' + b).replace(/\s+/g, ' ').trim();
      // Some phones send the same sentence again, longer each time: keep one copy
      function addFinal(list, t) {
        t = t.trim();
        if (!t) return;
        const last = list[list.length - 1];
        const a = (last || '').toLowerCase(), b = t.toLowerCase();
        if (last && (b === a || b.startsWith(a + ' '))) list[list.length - 1] = t;
        else list.push(t);
      }
      function hintFor(input, on) {
        const box = input.parentElement;
        let p = box.nextElementSibling;
        if (!p || !p.hasAttribute('data-voice-hint')) {
          p = document.createElement('p');
          p.setAttribute('data-voice-hint', '');
          p.setAttribute('role', 'status');
          p.className = 'text-xs font-medium text-red-600 mt-1';
          box.after(p);
        }
        p.textContent = on ? '● सुन रहा हूं… साफ़ बोलिए (रोकने के लिए mic दबाएं)' : '';
      }
      function ui(s, on) {
        s.btn.style.background = on ? '#dc2626' : '#fff';
        s.btn.style.color = on ? '#fff' : '#6b1426';
        s.btn.style.animation = on ? 'pulse 1.2s infinite' : '';
        s.btn.setAttribute('aria-pressed', String(on));
        hintFor(s.input, on);
      }
      function finish(s) {
        s.stopped = true;
        clearTimeout(s.timer);
        ui(s, false);
        if (cur === s) cur = null;
      }
      // stop: keep the words still on the way. abort: drop them (form closed or saved)
      function stop() { const s = cur; if (!s) return; finish(s); try { s.rec.stop(); } catch (e) {} }
      function abort() { const s = cur; if (!s) { return; } s.dead = true; finish(s); try { s.rec.abort(); } catch (e) {} }
      function listen(s) {
        const rec = new SR();
        s.rec = rec;
        rec.lang = LANGS[li][0];
        rec.interimResults = true;
        rec.continuous = !ANDROID;
        rec.maxAlternatives = 1;
        const base = s.input.value.trim();
        rec.onresult = (e) => {
          if (s.dead || s.rec !== rec) return;
          const finals = [];
          let interim = '';
          for (let i = 0; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) addFinal(finals, r[0].transcript); else interim += r[0].transcript;
          }
          let text = join(base, join(finals.join(' '), interim));
          if (s.input.maxLength > 0) text = text.slice(0, s.input.maxLength);
          s.input.value = text;
          s.silent = 0;
        };
        rec.onerror = (e) => {
          if (e.error === 'aborted' || e.error === 'no-speech') return;
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') showToast('Mic permission allow karein (browser settings)');
          else if (e.error === 'audio-capture') showToast('Mic nahi mila: doosra app mic use to nahi kar raha?');
          else if (e.error === 'network') showToast('Voice ke liye internet chahiye, network check karein');
          else showToast('Voice error: ' + e.error);
          finish(s);
        };
        rec.onend = () => {
          if (s.stopped || s.rec !== rec) return;
          if (++s.silent > 3) { finish(s); showToast('Awaaz nahi mili, mic dobara dabayein'); return; }
          s.timer = setTimeout(() => { if (!s.stopped) listen(s); }, 250);
        };
        try { rec.start(); } catch (e) { finish(s); showToast('Mic start nahi hua, dobara dabayein'); }
      }
      function start(btn) {
        const input = document.getElementById(btn.dataset.voiceFor);
        if (!input) return;
        cur = { btn, input, silent: 0, stopped: false, dead: false };
        ui(cur, true);
        listen(cur);
      }
      document.addEventListener('click', (e) => {
        const lang = e.target.closest('[data-voice-lang]');
        const mic = e.target.closest('[data-voice-for]');
        if (lang) {
          li = (li + 1) % LANGS.length;
          try { localStorage.setItem('mip_voice_lang', String(li)); } catch (err) {}
          showLang();
          showToast('Voice: ' + (li === 0 ? 'हिंदी + English' : 'English'));
          if (cur) { const b = cur.btn; abort(); start(b); }
        } else if (mic) {
          if (cur && cur.btn === mic) stop(); else { abort(); start(mic); }
        }
      });
      // Typing in the box, or leaving the app, ends listening
      document.addEventListener('input', (e) => { if (cur && e.isTrusted && e.target === cur.input) abort(); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) abort(); });
      sfForm.addEventListener('submit', abort);
      ['addTaskForm', 'editTaskForm'].forEach(id => document.getElementById(id).addEventListener('submit', abort));
      ['closeAddModalBtn', 'cancelAddModalBtn', 'closeEditModalBtn', 'cancelEditModalBtn'].forEach(id => document.getElementById(id).addEventListener('click', abort));
    })();

    document.getElementById('adminPageSelect').addEventListener('change', e => {
      const b = document.querySelector('[data-admin-page="' + e.target.value + '"]');
      if (b) b.click();
    });

    document.getElementById('adminListSelect').addEventListener('change', e => {
      if (state.role !== 'admin') return;
      const page = e.target.value;   // read first: switching mode re-syncs this dropdown
      if (state.mode !== 'dashboard') setMode('dashboard');
      const tab = document.querySelector('[data-admin-page="' + page + '"]');
      if (tab) tab.click();
    });
