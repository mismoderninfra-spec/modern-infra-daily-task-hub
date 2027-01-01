    // Separate Links & URL Parameter Support
    const linksModal = document.getElementById('linksModal');
    const linksModalBody = document.getElementById('linksModalBody');
    const openLinksModalBtn = document.getElementById('openLinksModalBtn');
    const roleSwitcherBar = document.getElementById('roleSwitcherBar');

    function getBaseUrl() {
      try {
        const href = window.location.href.split('?')[0];
        if (!href || href.startsWith('file:') || href.startsWith('about:') || href.includes('googleusercontent.com') || href.includes('sites.google.com')) {
          return GOOGLE_SITE_EMBED_URL;
        }
        return href;
      } catch (e) {
        return GOOGLE_SITE_EMBED_URL;
      }
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast('Link copied!')).catch(() => fallbackCopy(text));
      } else {
        fallbackCopy(text);
      }
    }

    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast('Link copied!'); } catch (e) {}
      document.body.removeChild(ta);
    }

    const CUSTOM_BASE_URL_KEY = 'hr_custom_base_url_v1';
    let adminLinkPage = 'cover';
    function renderLinksModal() {
      const savedBase = loadPref(CUSTOM_BASE_URL_KEY, '');
      const base = (savedBase || getBaseUrl()).split('?')[0];
      const apiSuffix = sheetApiUrl ? `&api=${encodeURIComponent(sheetApiUrl)}` : '';
      const adminUrl = `${base}?role=admin&page=${adminLinkPage}${apiSuffix}`;
      let html = `
        <div class="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[11px] font-bold text-emerald-800 uppercase">Connected Google Apps Script Backend</div>
            <div class="text-xs font-mono text-emerald-700 truncate">${escH(sheetApiUrl)}</div>
          </div>
          <button type="button" data-copy-link="${escH(sheetApiUrl)}" class="px-3 py-1 rounded-lg bg-white border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 shrink-0">Copy Script URL</button>
        </div>
        <div class="p-3.5 rounded-xl border border-purple-200 bg-purple-50/70 space-y-2">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="text-xs font-bold text-purple-800 uppercase">Combined Admin Link (All Employees)</div>
              <div class="text-xs font-mono text-purple-700 truncate mt-0.5">${escH(adminUrl)}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" data-copy-link="${escH(adminUrl)}" class="px-3 py-1.5 rounded-lg bg-white border border-purple-200 text-xs font-semibold text-purple-700 hover:bg-purple-100">Copy</button>
              <button type="button" id="previewAdminBtn" class="px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700">Preview Admin</button>
            </div>
          </div>
          <div class="flex items-center gap-2 pt-1">
            <label for="editAdminPassInput" class="text-xs font-semibold text-purple-900">Admin Password:</label>
            <input id="editAdminPassInput" type="text" value="" placeholder="New password (10+)" autocomplete="off" class="rounded-lg border border-purple-300 bg-white px-2.5 py-1 text-xs font-mono w-36" />
          </div>
          <div class="flex items-center gap-2 pt-1">
            <label for="adminLinkPage" class="text-xs font-semibold text-purple-900 whitespace-nowrap">Admin Panel page:</label>
            <select id="adminLinkPage" class="flex-1 min-w-0 rounded-lg border border-purple-300 bg-white px-2.5 py-1.5 text-xs font-medium">
              ${[['cover', 'Complete Task Overview'], ['md1', 'MD 1 – Business & Growth'], ['md2', 'MD 2 – Operations & Execution'], ['personalMd2', 'Personal (MD-2)'], ['allEmployees', 'All-Employee Task']].map(p => `<option value="${p[0]}" ${p[0] === adminLinkPage ? 'selected' : ''}>${p[1]}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <label for="linksBaseUrlInput" class="block text-[11px] font-bold text-slate-600 uppercase">Live Site Base URL (Vercel / Hosted URL for User-Wise Links)</label>
          <div class="flex flex-col sm:flex-row gap-2">
            <input id="linksBaseUrlInput" type="url" value="${base}" placeholder="https://your-site.vercel.app" class="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono" />
            <button type="button" id="applyBaseUrlBtn" class="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shrink-0">Update Links</button>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span class="text-xs font-bold text-slate-500 uppercase">Separate Employee Links &amp; 6-digit PINs</span>
          <div class="flex items-center gap-2">
            <button type="button" id="copyAllEmpLinksBtn" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100">Copy All 17 Links</button>
            <button type="button" id="savePasswordsBtn" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">Save Passwords to Backend</button>
          </div>
        </div>
      `;

      employees.forEach(emp => {
        const empUrl = `${base}?emp=${emp.id}${apiSuffix}`;
        html += `
          <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-semibold text-slate-900">${escH(emp.name)}</span>
                <span class="text-xs text-slate-500">(${escH(emp.dept)})</span>
                <label class="text-xs font-semibold text-slate-600">Code:</label>
                <input type="text" maxlength="6" inputmode="numeric" data-pin-input="${escH(emp.id)}" value="${escH(emp.pin || '')}" placeholder="unchanged" class="w-24 rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-xs font-mono uppercase text-center" />
              </div>
              <div class="text-xs font-mono text-slate-500 truncate">${escH(empUrl)}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" data-copy-link="${escH(empUrl)}" class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100">Copy</button>
              <button type="button" data-preview-emp="${escH(emp.id)}" class="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700">Preview Self-Link</button>
            </div>
          </div>`;
      });

      linksModalBody.innerHTML = html;
      linksModalBody.querySelectorAll('[data-copy-link]').forEach(btn => {
        btn.addEventListener('click', () => copyText(btn.dataset.copyLink));
      });
      const applyBaseBtn = document.getElementById('applyBaseUrlBtn');
      if (applyBaseBtn) {
        applyBaseBtn.addEventListener('click', () => {
          const val = (document.getElementById('linksBaseUrlInput').value || '').trim().split('?')[0];
          savePref(CUSTOM_BASE_URL_KEY, val);
          renderLinksModal();
          showToast('Updated all user-wise links!');
        });
      }
      const copyAllBtn = document.getElementById('copyAllEmpLinksBtn');
      if (copyAllBtn) {
        copyAllBtn.addEventListener('click', () => {
          const lines = employees.map(emp => {
            const inp = linksModalBody.querySelector(`[data-pin-input="${emp.id}"]`);
            return `${emp.id} ${emp.name} ${inp && inp.value ? '(PIN: ' + inp.value + ')' : ''}: ${base}?emp=${emp.id}${apiSuffix}`;
          });
          copyText(lines.join('\n'));
        });
      }
      const genBtn = document.createElement('button');
      genBtn.type = 'button';
      genBtn.textContent = 'Generate new PINs for all';
      genBtn.className = 'px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold mr-2';
      document.getElementById('savePasswordsBtn').before(genBtn);
      genBtn.addEventListener('click', () => {
        linksModalBody.querySelectorAll('[data-pin-input]').forEach(inp => {
          const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
          inp.value = String(n).padStart(6, '0');
          const emp = employees.find(e => e.id === inp.dataset.pinInput);
          if (emp) emp.pin = inp.value;
        });
        showToast('New PINs filled. Copy the list, then press Save.');
      });
      document.getElementById('savePasswordsBtn').addEventListener('click', async () => {
        const adminPassword = document.getElementById('editAdminPassInput').value.trim();
        const pins = {};
        let bad = false;
        linksModalBody.querySelectorAll('[data-pin-input]').forEach(inp => {
          const v = inp.value.trim();
          if (!v) return;
          if (/^\d{6}$/.test(v)) pins[inp.dataset.pinInput] = v; else bad = true;
        });
        if (bad) { showToast('Every PIN must be 6 digits'); return; }
        if (adminPassword && adminPassword.length < 10) { showToast('Admin password: 10+ characters'); return; }
        if (await pushToSheet({ action: 'setSecrets', adminPassword, pins })) {
          showToast('Saved. Login again if you changed the admin password.');
          if (Object.keys(pins).length) {
            // The only time the new PINs can be kept: the server stores hashes.
            const cell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
            const rows = employees.filter(e => pins[e.id]).map(e => [cell(e.id), cell(e.name), `="${pins[e.id]}"`, cell(`${base}?emp=${e.id}${apiSuffix}`)].join(','));
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(['\ufeffID,Name,PIN,Link\r\n' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
            a.download = 'MIP-employee-PINs.csv';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(a.href);
            employees.forEach(e => { delete e.pin; });
            renderLinksModal();
            showToast('Saved. PIN list downloaded. Share each PIN privately, then delete the file.');
          }
        }
      });
      document.getElementById('adminLinkPage').addEventListener('change', e => { adminLinkPage = e.target.value; renderLinksModal(); });
      document.getElementById('previewAdminBtn').addEventListener('click', () => {
        closeLinksModal();
        promptAuth('admin', null, true, () => {
          roleSwitcherBar.classList.remove('hidden');
          setRole('admin');
          setMode('dashboard');
          showToast('Unlocked Combined Admin View');
        });
      });
      linksModalBody.querySelectorAll('[data-preview-emp]').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetEmpId = btn.dataset.previewEmp;
          closeLinksModal();
          promptAuth('employee', targetEmpId, true, () => {
            state.loggedInEmployeeId = targetEmpId;
            loggedInEmployee.value = targetEmpId;
            setRole('employee');
            setMode('selfFill');
            showToast(`Unlocked ${getEmployee(targetEmpId).name}'s self-only link`);
          });
        });
      });
    }

    function openLinksModal() {
      renderLinksModal();
      linksModal.classList.remove('hidden');
      linksModal.classList.add('flex');
    }

    function closeLinksModal() {
      linksModal.classList.add('hidden');
      linksModal.classList.remove('flex');
    }

    openLinksModalBtn.addEventListener('click', openLinksModal);
    document.getElementById('closeLinksModalBtn').addEventListener('click', closeLinksModal);
    document.getElementById('doneLinksModalBtn').addEventListener('click', closeLinksModal);

    const authOverlay = document.getElementById('authOverlay');
    const authTitle = document.getElementById('authTitle');
    const authSubtitle = document.getElementById('authSubtitle');
    const authPasswordInput = document.getElementById('authPasswordInput');
    const authErrorMsg = document.getElementById('authErrorMsg');
    const authCancelBtn = document.getElementById('authCancelBtn');
    const authForm = document.getElementById('authForm');
    let pendingAuth = null;

    function loadAuthSession() {
      try {
        const s = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null');
        if (s && s.token && s.exp > Date.now()) return s;
      } catch (e) {}
      return null;
    }

    let authSession = loadAuthSession();
    try { localStorage.removeItem(PASSWORDS_KEY); } catch (e) {}
    // Without a valid login nothing cached from earlier may be shown.
    if (!authSession) {
      try { [STORAGE_KEY, MD_EXEC_KEY, 'mip_last_sync'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
      tasks = [];
    }

    const hasSession = (id) => !!authSession && (authSession.id === 'ADMIN' || authSession.id === id);

    // Forget the token and every cached record, then start again.
    function endSession() {
      authSession = null;
      try { [AUTH_SESSION_KEY, STORAGE_KEY, MD_EXEC_KEY, EMPLOYEES_KEY, 'mip_last_sync'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
      location.reload();
    }

    async function api(body) {
      const r = await fetch(sheetApiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), cache: 'no-store' });
      const txt = await r.text();
      let json;
      try { json = JSON.parse(txt); } catch (e) { throw new Error('NOT_JSON'); }
      if (json.error === 'login_required' && authSession) endSession();
      return json;
    }

    document.getElementById('lockSessionBtn').addEventListener('click', () => {
      endSession();
    });

    function promptAuth(type, empId, allowCancel, onSuccess) {
      // One-time login: skip prompt if already unlocked in this browser session
      if (type === 'admin' && hasSession('ADMIN')) {
        if (onSuccess) onSuccess();
        return;
      }
      if (type === 'employee' && hasSession(empId)) {
        if (onSuccess) onSuccess();
        return;
      }
      pendingAuth = { type, empId, onSuccess };
      authErrorMsg.classList.add('hidden');
      authPasswordInput.value = '';
      document.getElementById('authUserInput').value = type === 'admin' ? 'ADMIN' : empId;
      const authPasswordLabel = document.getElementById('authPasswordLabel');
      if (type === 'admin') {
        authTitle.textContent = 'Admin Login Required';
        authSubtitle.textContent = 'Enter the Admin password to access all employees.';
        authPasswordLabel.textContent = 'Password';
        authPasswordInput.maxLength = 64;
        authPasswordInput.placeholder = 'Enter Admin password';
      } else {
        const emp = getEmployee(empId);
        authTitle.textContent = `${emp.name} — 6-digit PIN`;
        authSubtitle.textContent = 'Enter your 6-digit PIN.';
        authPasswordLabel.textContent = '6-digit PIN';
        authPasswordInput.maxLength = 6;
        authPasswordInput.placeholder = 'Enter 6-digit PIN';
      }
      authCancelBtn.classList.toggle('hidden', !allowCancel);
      authOverlay.classList.remove('hidden');
      authOverlay.classList.add('flex');
      setTimeout(() => authPasswordInput.focus(), 50);
    }

    authCancelBtn.addEventListener('click', () => {
      authOverlay.classList.add('hidden');
      authOverlay.classList.remove('flex');
      pendingAuth = null;
    });

    authForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!pendingAuth) return;
      const req = pendingAuth;
      let res;
      try {
        res = await api({ action: 'login', id: req.type === 'admin' ? 'ADMIN' : req.empId, secret: authPasswordInput.value.trim() });
      } catch (err) {
        res = { ok: false, error: 'offline' };
      }
      if (!res.ok || !res.token) {
        authErrorMsg.textContent = res.error === 'locked' ? `Too many wrong tries. Try again in ${res.minutes} min.`
          : res.error === 'offline' ? 'Cannot reach the server. Check your internet.' : 'Incorrect code. Please try again.';
        authErrorMsg.classList.remove('hidden');
        return;
      }
      if (authSession && authSession.id !== res.id) {
        try { [STORAGE_KEY, MD_EXEC_KEY, EMPLOYEES_KEY].forEach(k => localStorage.removeItem(k)); } catch (x) {}
        tasks = [];
      }
      // Offer to keep the code in the phone's or laptop's password manager.
      if (window.PasswordCredential) {
        try { navigator.credentials.store(new PasswordCredential({ id: res.id, password: authPasswordInput.value.trim() })).catch(() => {}); } catch (x) {}
      }
      authSession = { token: res.token, id: res.id, exp: res.exp };
      try { localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(authSession)); } catch (x) {}
      pendingAuth = null;
      authOverlay.classList.add('hidden');
      authOverlay.classList.remove('flex');
      lastSyncHash = '';
      await fetchFromSheet(false);
      if (req.onSuccess) req.onSuccess();
    });

    function applyUrlParams() {
      try {
        const params = new URLSearchParams(window.location.search);
        const empParam = params.get('emp');
        const roleParam = params.get('role');
        const apiParam = params.get('api');
        if (!FORCE_DEFAULT_API && apiParam && apiParam.startsWith('https://script.google.com/')) {
          sheetApiUrl = apiParam;
          savePref(API_URL_KEY, apiParam);
        }
        const wanted = (empParam || '').trim().toUpperCase();
        if (/^EMP\d{1,6}$/.test(wanted) && !employees.some(e => e.id === wanted)) {
          employees.push({ id: wanted, name: wanted, role: '', dept: '', manager: '', color: 'bg-slate-600' });
          populateEmployeeDropdowns();
        }
        const matchedEmp = wanted ? employees.find(e => e.id.toUpperCase() === wanted) : null;
        if (matchedEmp) {
          state.loggedInEmployeeId = matchedEmp.id;
          loggedInEmployee.value = matchedEmp.id;
          sfEmployee.value = matchedEmp.id;
          sfEmployee.disabled = true;
          loggedInEmployee.disabled = true;
          state.role = 'employee';
          roleSwitcherBar.classList.add('hidden');
          openLinksModalBtn.classList.add('hidden');
          setMode('selfFill');
          promptAuth('employee', matchedEmp.id, false, () => {
            applyRoleUI();
            renderAll();
            showToast(`Welcome, ${matchedEmp.name}!`);
          });
        } else if (roleParam === 'admin') {
          state.role = 'employee';
          promptAuth('admin', null, false, () => {
            setRole('admin');
            const pg = params.get('page');
            if (['cover', 'md1', 'md2', 'personalMd2', 'allEmployees'].includes(pg)) { state.adminPage = pg; setMode('dashboard'); }
            showToast('Admin dashboard unlocked!');
          });
        }
      } catch (e) {}
    }
