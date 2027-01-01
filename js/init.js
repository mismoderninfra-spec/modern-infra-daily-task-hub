    // Admin (All) dropdown: MD 1 / MD 2 / Personal / All-Employee Tasks
    (function () {
      if (SHOW_OVERVIEW_PAGE) {
        const o = document.createElement('option'); o.value = 'cover'; o.textContent = 'Complete Task Overview';
        document.getElementById('adminPageSelect').prepend(o);
        document.getElementById('adminListSelect').prepend(o.cloneNode(true));
        const b = document.createElement('button'); b.type = 'button'; b.dataset.adminMenu = 'cover'; b.textContent = 'Complete Task Overview';
        b.className = 'block w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100';
        document.getElementById('adminMenu').prepend(b);
      }
      const btn = document.getElementById('roleAdminBtn');
      const menu = document.getElementById('adminMenu');
      // Admin still needs the password (existing handler); the menu opens only once logged in as Admin
      btn.addEventListener('click', () => { if (state.role === 'admin') menu.classList.toggle('hidden'); else menu.classList.add('hidden'); });
      menu.addEventListener('click', (e) => {
        const it = e.target.closest('[data-admin-menu]');
        if (!it) return;
        if (state.role !== 'admin') { menu.classList.add('hidden'); return; }
        if (state.mode !== 'dashboard') setMode('dashboard');
        const tab = document.querySelector('[data-admin-page="' + it.dataset.adminMenu + '"]');
        if (tab) tab.click();
        menu.classList.add('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!menu.classList.contains('hidden') && !e.target.closest('#adminMenu') && !e.target.closest('#roleAdminBtn')) menu.classList.add('hidden');
      });
    })();

    document.addEventListener('click', e => {
      const ed = e.target.closest('[data-exec-edit]');
      const pe = e.target.closest('[data-pmd2-edit]');
      if (ed) openExecEdit(ed.dataset.execEdit);
      else if (pe) openPmdEdit(pe.dataset.pmd2Edit);
    });

    // Pending Approval icons (admin): approve / reject / reopen
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-ap-ok],[data-ap-no],[data-ap-undo]');
      if (!b || state.role !== 'admin') return;
      const id = b.dataset.apOk || b.dataset.apNo || b.dataset.apUndo;
      const t = execData.deptTasks.find(x => String(x.id) === String(id));
      if (!t) return;
      if (b.dataset.apOk) {
        t.approvalState = 'Approved';
        if (t.status === 'Awaiting Approval') { t.status = 'Completed'; t.progress = 100; }
        showToast('Approved');
      } else if (b.dataset.apNo) {
        t.approvalState = 'Rejected';
        showToast('Rejected');
      } else {
        t.approvalState = 'Pending';
        showToast('Reopened for approval');
      }
      saveExecData();
      renderAll();
    });

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
    }

    let pageTag = '';
    async function checkForUpdate() {
      if (!/^https?:$/.test(location.protocol)) return;
      try {
        const res = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
        const tag = res.ok && res.headers.get('etag');
        if (!tag) return;
        if (!pageTag) { pageTag = tag; return; }
        if (tag === pageTag) return;
        // never reload over something the user is typing or a dialog that is open
        const typing = [...document.querySelectorAll('textarea')].some(t => t.value.trim() && t.offsetParent);
        const dialog = EDIT_MODAL_IDS.some(id => { const m = document.getElementById(id); return m && !m.classList.contains('hidden'); });
        if (!typing && !dialog) location.reload();
      } catch (err) {}
    }
    checkForUpdate();
    setInterval(checkForUpdate, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); });

    // Init
    populateDropdowns();
    (async function initApp() {
      try {
        const ap = new URLSearchParams(window.location.search).get('api');
        if (!FORCE_DEFAULT_API && ap && ap.startsWith('https://script.google.com/')) { sheetApiUrl = ap; savePref(API_URL_KEY, ap); }
      } catch (e) {}
      if (sheetApiUrl) {
        const firstVisit = !loadPref('mip_last_sync', '');
        const p = fetchFromSheet(false);
        if (firstVisit) await Promise.race([p, new Promise(r => setTimeout(r, 2500))]);
      } else {
        updateSyncBadge(false);
      }
      if (authSession && authSession.id !== 'ADMIN') state.loggedInEmployeeId = authSession.id;
      // A remembered admin view without an admin login starts as the employee view.
      if (state.role === 'admin' && !hasSession('ADMIN')) state.role = 'employee';
      applyUrlParams();
      applyRoleUI();
      modeSelfFillBtn.style.order = '-1';   // Employee Self-Fill is the first button
      setMode('selfFill');                  // default first screen
      startAutoSync();
      if (!authSession && !pendingAuth) promptAuth('employee', state.loggedInEmployeeId, true, () => { applyRoleUI(); renderAll(); });
    })();
