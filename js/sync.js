    // Google Sheet Sync Logic
    const DEFAULT_SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbwdH8TThtYgEJBOa5TkJ1v26ikOHic-6BIu4VQJKD_bkxcnUfBCy_GsIajuWr5N4aEsqA/exec';
    const SHOW_OVERVIEW_PAGE = true;   // true = add "Complete Task Overview" back to the Admin dropdowns (it holds the unified table, approval icons and quick-add row)
    const FORCE_DEFAULT_API = true;   // true = every device uses DEFAULT_SHEET_API_URL (no per-device mismatch)
    let sheetApiUrl = FORCE_DEFAULT_API ? DEFAULT_SHEET_API_URL : (loadPref(API_URL_KEY, '') || DEFAULT_SHEET_API_URL);
    const syncModal = document.getElementById('syncModal');
    const sheetApiUrlInput = document.getElementById('sheetApiUrlInput');
    const syncStatusMsg = document.getElementById('syncStatusMsg');
    const syncDot = document.getElementById('syncDot');
    const syncBtnLabel = document.getElementById('syncBtnLabel');
    document.getElementById('appsScriptPreview').textContent = 'Code.gs is kept in the repository: apps-script/Code.gs';

    function updateSyncBadge(connected, msg) {
      if (connected) {
        syncDot.className = 'w-2 h-2 rounded-full bg-emerald-500';
        syncBtnLabel.textContent = 'Sheet Connected';
        syncStatusMsg.textContent = msg || 'Connected to Google Sheet. Changes sync automatically.';
      } else {
        syncDot.className = 'w-2 h-2 rounded-full bg-slate-400';
        syncBtnLabel.textContent = 'Google Sheet Sync';
        syncStatusMsg.textContent = msg || 'Currently using local browser storage (Demo Mode).';
      }
    }

    let lastSyncHash = '';
    let lastSyncV = null;
    let syncMode = '';
    let syncBusy = false;
    function apiId() {
      const m = (sheetApiUrl || '').match(/\/s\/([^/]+)/);
      return m ? m[1].slice(0, 8) : '-';
    }
    async function fetchFromSheet(silent) {
      if (!sheetApiUrl) { updateSyncBadge(false); return; }
      if (syncBusy) return;
      syncBusy = true;
      try {
        if (!silent) syncBtnLabel.textContent = 'Syncing...';
        const stamp = new Date().toLocaleTimeString();
        if (!authSession) { updateSyncBadge(false, 'Login to sync.'); return; }
        if (silent && lastSyncHash) {
          const p = await api({ action: 'ping', token: authSession.token });
          if (p && p.ok && p.v === lastSyncV) { updateSyncBadge(true, 'Live - checked ' + stamp); return; }
        }
        const json = await api({ action: 'data', token: authSession.token });
        if (!(json && json.ok && Array.isArray(json.tasks))) {
          updateSyncBadge(false, 'Sheet returned unexpected format; using local cache.');
          return;
        }
        if (json.v !== undefined) lastSyncV = json.v;
        const hash = JSON.stringify([json.tasks, json.employees, json.taskCategories, json.execData]);
        if (silent && hash === lastSyncHash) {
          updateSyncBadge(true, 'Live - checked ' + stamp + ' [' + apiId() + (syncMode ? ' - ' + syncMode : '') + ']');
          return;
        }
        lastSyncHash = hash;
        const cleanTime = (v) => {
          const m = String(v || '').match(/(?:1899|1900).*?(\d{2}):(\d{2}):\d{2}/);
          if (!m) return v;
          const h = Number(m[1]), ap = h >= 12 ? 'PM' : 'AM';
          return String(h % 12 || 12).padStart(2, '0') + ':' + m[2] + ' ' + ap;
        };
        if (json.execData && json.execData.deptTasks) {
          json.execData.deptTasks.forEach(t => { t.due = cleanTime(t.due); });
          (json.execData.personalMd2Tasks || []).forEach(p => { p.time = cleanTime(p.time); });
          execData = json.execData;
          try { localStorage.setItem(MD_EXEC_KEY, JSON.stringify(execData)); } catch (e) {}
        }
        if (Array.isArray(json.employees) && json.employees.length > 0) {
          employees = json.employees;
          saveEmployeesLocal();
          populateEmployeeDropdowns();
        }
        if (Array.isArray(json.taskCategories) && json.taskCategories.length > 0) {
          const deptRows = json.taskCategories.filter(r => /^\d+$/.test(String(r.id).trim()));
          if (deptRows.length > 0) {
            DEPT_TASK_CATEGORIES = deptRows.map(r => ({
              id: String(r.id).padStart(2, '0'),
              dept: r.dept,
              md: r.md === 'MD 2' ? 'MD 2' : 'MD 1',
              categories: Array.isArray(r.categories) && r.categories.length ? r.categories : ['Other']
            }));
          }
          json.taskCategories.forEach(r => {
            const target = MAIN_CATEGORY_OVERVIEW.find(m => m.name === r.dept || m.id === r.id);
            if (target && Array.isArray(r.categories) && r.categories.length) {
              target.categories = r.categories;
            }
          });
          if (typeof renderSelfFillCategoryChips === 'function') renderSelfFillCategoryChips();
        }
        tasks = json.tasks;
        saveTasks();
        savePref('mip_last_sync', String(Date.now()));
        renderAll();
        updateSyncBadge(true, 'Synced ' + tasks.length + ' tasks - ' + stamp + ' [' + apiId() + (syncMode ? ' - ' + syncMode : '') + ']');
      } catch (err) {
        updateSyncBadge(false, !navigator.onLine ? 'Offline; using local cache.' : (err && err.message === 'NOT_JSON' ? 'Script ne JSON nahi diya: Apps Script > Deploy > Manage deployments > Who has access = Anyone, phir New version deploy karein.' : 'Could not reach Script URL: Access = Anyone aur /exec URL check karein; using local cache.'));
      } finally {
        syncBusy = false;
      }
    }

    // ===== Auto-fetch (web + mobile) =====
    const AUTO_SYNC_MS = 20000;   // 20 seconds (cheap ping when the script supports it)
    let autoSyncTimer = null;
    let lastTypedAt = 0;
    document.addEventListener('input', (e) => {
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) lastTypedAt = Date.now();
    }, true);
    const EDIT_MODAL_IDS = ['addTaskModal', 'editTaskModal', 'manageEmpModal', 'mdTaskModal', 'kpiEditModal', 'authOverlay'];
    function userIsBusy() {
      if (Date.now() - lastTypedAt < 15000) return true;
      return EDIT_MODAL_IDS.some(id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); });
    }
    function autoSyncTick(force) {
      if (!sheetApiUrl || document.hidden) return;
      if (!force && userIsBusy()) return;
      fetchFromSheet(true);
    }
    function startAutoSync() {
      if (!autoSyncTimer) autoSyncTimer = setInterval(() => autoSyncTick(false), AUTO_SYNC_MS);
    }
    function stopAutoSync() { clearInterval(autoSyncTimer); autoSyncTimer = null; }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAutoSync(); else { startAutoSync(); autoSyncTick(false); }
    });
    window.addEventListener('focus', () => autoSyncTick(false));
    window.addEventListener('online', () => autoSyncTick(true));
    window.addEventListener('pageshow', () => autoSyncTick(false));

    async function pushToSheet(payload) {
      if (!sheetApiUrl) return false;
      if (!authSession) {
        promptAuth('employee', state.loggedInEmployeeId, true, () => pushToSheet(payload));
        return false;
      }
      try {
        const res = await api({ ...payload, token: authSession.token });
        if (!res.ok) showToast('Not saved: ' + String(res.error).replace(/_/g, ' '));
        lastSyncHash = '';
        setTimeout(() => fetchFromSheet(true), 1500);
        return !!res.ok;
      } catch (err) {
        showToast('Not saved to Sheet (offline). Please try again.');
        return false;
      }
    }

    function openSyncModal() {
      sheetApiUrlInput.value = sheetApiUrl;
      syncModal.classList.remove('hidden');
      syncModal.classList.add('flex');
    }

    function closeSyncModal() {
      syncModal.classList.add('hidden');
      syncModal.classList.remove('flex');
    }

    const helpDropdownWrap = document.getElementById('helpDropdownWrap');
    const helpDropdownBtn = document.getElementById('helpDropdownBtn');
    const helpDropdownMenu = document.getElementById('helpDropdownMenu');
    const helpDropdownChevron = document.getElementById('helpDropdownChevron');
    function closeHelpDropdown() {
      if (!helpDropdownMenu) return;
      helpDropdownMenu.classList.add('hidden');
      if (helpDropdownBtn) helpDropdownBtn.setAttribute('aria-expanded', 'false');
      if (helpDropdownChevron) helpDropdownChevron.classList.remove('rotate-180');
    }
    if (helpDropdownBtn && helpDropdownMenu) {
      helpDropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = helpDropdownMenu.classList.toggle('hidden');
        helpDropdownBtn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
        if (helpDropdownChevron) helpDropdownChevron.classList.toggle('rotate-180', !isHidden);
      });
      helpDropdownMenu.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => closeHelpDropdown());
      });
      document.addEventListener('click', (e) => {
        if (helpDropdownWrap && !helpDropdownWrap.contains(e.target)) {
          closeHelpDropdown();
        }
      });
    }

    document.getElementById('openSyncModalBtn').addEventListener('click', openSyncModal);

    document.getElementById('closeSyncModalBtn').addEventListener('click', closeSyncModal);
    document.getElementById('doneSyncModalBtn').addEventListener('click', closeSyncModal);
    document.getElementById('copyAppsScriptBtn').classList.add('hidden');
    document.getElementById('downloadHtmlBtn').addEventListener('click', async () => {
      let src = '';
      try {
        const r = await fetch(window.location.href.split('#')[0].split('?')[0], { cache: 'no-store' });
        src = await r.text();
      } catch (e) {}
      if (!/<title>/i.test(src) || !/DEFAULT_SHEET_API_URL/.test(src)) src = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
      const blob = new Blob([src], { type: 'text/html;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'MIP_Daily_Task_SelfFill_App.html';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('App downloaded - opens directly on Self-Fill Task Work');
    });

    document.getElementById('saveSyncUrlBtn').addEventListener('click', async () => {
      const val = sheetApiUrlInput.value.trim();
      if (!val.startsWith('https://script.google.com/')) {
        showToast('Enter a valid https://script.google.com/... URL');
        return;
      }
      sheetApiUrl = val;
      savePref(API_URL_KEY, val);
      await fetchFromSheet();
      showToast('Google Sheet connected & synced!');
    });

    document.getElementById('disconnectSheetBtn').addEventListener('click', () => {
      sheetApiUrl = '';
      savePref(API_URL_KEY, '');
      sheetApiUrlInput.value = '';
      updateSyncBadge(false);
      showToast('Disconnected from Google Sheet');
    });
