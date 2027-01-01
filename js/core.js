    // DOM refs
    const roleEmployeeBtn = document.getElementById('roleEmployeeBtn');
    const roleAdminBtn = document.getElementById('roleAdminBtn');
    const loggedInUserWrap = document.getElementById('loggedInUserWrap');
    const adminListWrap = document.getElementById('adminListWrap');
    const loggedInEmployee = document.getElementById('loggedInEmployee');
    const adminBadge = document.getElementById('adminBadge');
    const scopeBanner = document.getElementById('scopeBanner');
    const scopeBannerText = document.getElementById('scopeBannerText');
    const scopeBannerHint = document.getElementById('scopeBannerHint');

    const dashboardSection = document.getElementById('dashboardSection');
    const selfFillSection = document.getElementById('selfFillSection');
    const modeDashboardBtn = document.getElementById('modeDashboardBtn');
    const modeSelfFillBtn = document.getElementById('modeSelfFillBtn');
    const mobileDashBtn = document.getElementById('mobileDashBtn');
    const mobileSelfFillBtn = document.getElementById('mobileSelfFillBtn');

    const employeeFilter = document.getElementById('employeeFilter');
    const dateFilter = document.getElementById('dateFilter');
    const statusFilter = document.getElementById('statusFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const searchInput = document.getElementById('searchInput');
    const quickDateChips = document.getElementById('quickDateChips');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');
    const resetSampleBtn = document.getElementById('resetSampleBtn');
    const mainViewContainer = document.getElementById('mainViewContainer');
    const tabCards = document.getElementById('tabCards');
    const tabMatrix = document.getElementById('tabMatrix');
    const tabTable = document.getElementById('tabTable');
    const addTaskModal = document.getElementById('addTaskModal');
    const addTaskForm = document.getElementById('addTaskForm');
    const editTaskModal = document.getElementById('editTaskModal');
    const editTaskForm = document.getElementById('editTaskForm');

    const sfEmployee = document.getElementById('sfEmployee');
    const sfDate = document.getElementById('sfDate');
    const sfCategoryChips = document.getElementById('sfCategoryChips');
    const sfDesc = document.getElementById('sfDesc');
    const sfStatus = document.getElementById('sfStatus');
    const sfHours = document.getElementById('sfHours');
    const sfForm = document.getElementById('selfFillForm');
    const sfTaskList = document.getElementById('sfTaskList');

    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.textContent = msg;
      toast.classList.remove('hidden');
      setTimeout(() => toast.classList.add('hidden'), 2400);
    }

    function getEmployee(id) {
      return employees.find(e => e.id === id) || { name: id, role: '', dept: '', color: 'bg-slate-600' };
    }

    function getInitials(name) {
      return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    }

    const ICON_EDIT = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>';
    const ICON_DELETE = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>';

    const IC = (p) => `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const IC_OK = IC('<path d="m5 12.5 4.5 4.5L19 7.5"/>');
    const IC_NO = IC('<path d="M6 6l12 12M18 6 6 18"/>');
    function learningHtml(t) {
      return t.learning ? `<p class="text-xs text-emerald-700"><b>New Learning:</b> ${escH(t.learning)}</p>` : '';
    }
    const iconBtn = (attr, title, cls, svg) => `<button type="button" ${attr} title="${title}" aria-label="${title}" class="p-1.5 rounded-lg border ${cls}">${svg}</button>`;
    const progressOf = (st) => st === 'Completed' ? 100 : (st === 'In Progress' ? 50 : 0);

    function kpiChipsHTML(items) {
      const chip = (n, label, color) => `<div class="min-w-[88px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white shadow-sm" style="border-left:4px solid ${color}"><div class="text-base font-bold text-slate-900 leading-tight tabular-nums">${n}</div><div class="text-[10px] uppercase tracking-wide text-slate-500 whitespace-nowrap">${label}</div></div>`;
      const colors = ['#6b1426', '#6b6b6b', '#881b31', '#9a9a9a', '#530f1d', '#6b1426'];
      return `<div class="flex flex-wrap items-stretch gap-2">${items.map((it, i) => chip(it[1], it[0], colors[i])).join('')}</div>`;
    }
    function taskChips(list, approvals) {
      return kpiChipsHTML([
        ['Key Tasks', list.length],
        ['Completed', list.filter(t => t.status === 'Completed').length],
        ['In Progress', list.filter(t => t.status === 'In Progress').length],
        ['Pending / Delayed', list.filter(t => t.status === 'Delayed' || t.status === 'Pending').length],
        ['Pending Approvals', approvals],
        ['Open High Priority', list.filter(t => t.priority === 'High' && t.status !== 'Completed').length]
      ]);
    }

    // Long lists are shown page by page. A list goes back to page 1 when its contents change (filter, search).
    const PAGES = {};
    function paginate(key, rows, size) {
      const sig = rows.length + ':' + (rows.length ? rows[0].id + ':' + rows[rows.length - 1].id : '');
      if (!PAGES[key] || PAGES[key].sig !== sig) PAGES[key] = { sig, page: 1 };
      const total = Math.max(1, Math.ceil(rows.length / size));
      const page = Math.min(PAGES[key].page, total);
      const from = (page - 1) * size;
      const slice = rows.slice(from, from + size);
      return { slice, from, nav: total > 1 ? pagerHTML(key, page, total, from, slice.length, rows.length) : '' };
    }
    function pagerHTML(key, page, total, from, shown, count) {
      const btn = (to, label, on) => `<button type="button" data-pg-key="${escH(key)}" data-pg="${to}" ${to < 1 || to > total ? 'disabled' : ''} ${on ? 'aria-current="page"' : ''} class="min-w-[2.25rem] h-9 px-2 rounded-lg border text-xs font-semibold disabled:opacity-40 ${on ? 'bg-[#6b1426] text-white border-[#6b1426]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}">${label}</button>`;
      const nums = [...new Set([1, page - 1, page, page + 1, total])].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
      let prev = 0;
      const list = nums.map(n => { const gap = n - prev > 1 ? '<span class="px-1 text-slate-400">…</span>' : ''; prev = n; return gap + btn(n, n, n === page); }).join('');
      return `<nav class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5" aria-label="Pages"><span class="text-xs text-slate-500">${from + 1}–${from + shown} of ${count}</span><div class="flex flex-wrap items-center gap-1">${btn(page - 1, '‹ Prev')}${list}${btn(page + 1, 'Next ›')}</div></nav>`;
    }
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-pg-key]');
      if (!b || !PAGES[b.dataset.pgKey]) return;
      PAGES[b.dataset.pgKey].page = Number(b.dataset.pg);
      renderAll();
    });

    function pageTableHTML(rows) {
      const th = (t) => `<th class="px-3 py-2.5 text-left font-semibold uppercase">${t}</th>`;
      const body = rows.length ? rows.map(r => `<tr class="hover:bg-slate-50">
        <td class="px-3 py-2.5 font-bold text-slate-900 whitespace-nowrap">${escH(r.sr)}</td>
        <td class="px-3 py-2.5 text-slate-700 whitespace-nowrap">${escH(r.who)}</td>
        <td class="px-3 py-2.5 font-semibold text-slate-900 max-w-[260px]">${escH(r.task)}</td>
        <td class="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">${escH(r.due)}</td>
        <td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded font-semibold ${r.priority === 'High' ? 'bg-[#6b1426] text-white' : 'bg-rose-50 text-[#6b1426]'}">${escH(r.priority)}</span></td>
        <td class="px-3 py-2.5 whitespace-nowrap">${r.status}</td>
        <td class="px-3 py-2.5 whitespace-nowrap"><div class="flex items-center gap-1.5"><div class="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${r.progress >= 60 ? 'bg-[#6b1426]' : 'bg-slate-500'}" style="width:${escH(r.progress)}%"></div></div><span class="font-semibold">${escH(r.progress)}%</span></div></td>
        <td class="px-3 py-2.5 whitespace-nowrap"><div class="inline-flex items-center gap-1">${r.actions}</div></td>
      </tr>`).join('') : '<tr><td colspan="8" class="px-3 py-6 text-center text-slate-400">No tasks yet</td></tr>';
      return `<div class="overflow-x-auto border border-slate-200 rounded-xl"><table class="page-tbl min-w-full divide-y divide-slate-200 text-xs"><thead class="bg-slate-900 text-white"><tr>${th('Sr')}${th('Assigned To')}${th("Today's Key Task")}${th('Due')}${th('Priority')}${th('Status')}${th('Progress')}${th('Action')}</tr></thead><tbody class="divide-y divide-slate-100 bg-white">${body}</tbody></table></div>`;
    }

    function execRows(list) {
      const admin = state.role === 'admin';
      return list.map((t, i) => ({
        sr: String(i + 1).padStart(2, '0'), who: t.owner, task: t.task, due: t.due, priority: t.priority, progress: t.progress,
        status: `<button type="button" data-exec-cycle="${escH(t.id)}" class="px-2 py-0.5 rounded-full font-semibold border cursor-pointer ${statusBadgeClasses(t.status)}">${escH(t.status)}</button>`,
        actions: (admin && t.approvalState === 'Pending'
            ? iconBtn(`data-ap-ok="${escH(t.id)}"`, 'Approve', 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100', IC_OK) +
              iconBtn(`data-ap-no="${escH(t.id)}"`, 'Reject', 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100', IC_NO) : '') +
          iconBtn(`data-exec-edit="${escH(t.id)}"`, 'Edit task', 'border-slate-200 text-slate-600 hover:bg-slate-100', ICON_EDIT)
      }));
    }

    function statusBadgeClasses(status) {
      if (status === 'Completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100';
      if (status === 'In Progress') return 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100';
      return 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100';
    }

    function cycleStatus(taskId) {
      const order = ['Pending', 'In Progress', 'Completed'];
      const task = tasks.find(t => t.id === taskId);
      if (!task) return;
      const next = order[(order.indexOf(task.status) + 1) % order.length];
      task.status = next;
      saveTasks();
      pushToSheet({ action: 'update', task });
      renderAll();
      showToast(`Updated "${task.description}" to ${next}`);
    }

    function deleteTask(taskId) {
      tasks = tasks.filter(t => t.id !== taskId);
      saveTasks();
      pushToSheet({ action: 'delete', id: taskId });
      renderAll();
      showToast('Task removed');
    }

    let editMode = 'task', editInitialEmp = '';
    function prepEditModal(showEmployee, blankOption) {
      const sel = document.getElementById('editTaskEmployee');
      [...sel.options].filter(o => o.value === '').forEach(o => o.remove());
      if (blankOption) sel.insertBefore(new Option('Select Employee (optional)', ''), sel.firstChild);
      document.getElementById('editTaskEmployeeWrap').style.display = showEmployee ? '' : 'none';
      sel.disabled = false;
      document.getElementById('editTaskLearningWrap').style.display = 'none';
    }
    function showEditModal() {
      editTaskModal.classList.remove('hidden');
      editTaskModal.classList.add('flex');
    }
    function openEditModal(taskId) {
      const t = tasks.find(x => x.id === taskId);
      if (!t) return;
      editMode = 'task';
      prepEditModal(true, false);
      document.getElementById('editTaskId').value = t.id;
      const editEmpSelect = document.getElementById('editTaskEmployee');
      editEmpSelect.value = t.employeeId;
      editEmpSelect.disabled = true;
      document.getElementById('editTaskLearningWrap').style.display = '';
      document.getElementById('editTaskLearning').value = t.learning || '';
      document.getElementById('editTaskStatus').value = t.status;
      document.getElementById('editTaskDesc').value = t.description;
      showEditModal();
    }
    function openExecEdit(id) {
      const t = execData.deptTasks.find(x => String(x.id) === String(id));
      if (!t) return;
      editMode = 'exec';
      prepEditModal(true, true);
      document.getElementById('editTaskId').value = t.id;
      const match = employees.find(e => e.name === t.owner);
      editInitialEmp = match ? match.id : '';
      document.getElementById('editTaskEmployee').value = editInitialEmp;
      document.getElementById('editTaskStatus').value = ['Pending', 'In Progress', 'Completed'].includes(t.status) ? t.status : 'In Progress';
      document.getElementById('editTaskDesc').value = t.task;
      showEditModal();
    }
    function openPmdEdit(id) {
      const t = execData.personalMd2Tasks.find(x => String(x.id) === String(id));
      if (!t) return;
      editMode = 'pmd';
      prepEditModal(false, false);
      document.getElementById('editTaskId').value = t.id;
      document.getElementById('editTaskStatus').value = ['Pending', 'In Progress', 'Completed'].includes(t.status) ? t.status : 'Pending';
      document.getElementById('editTaskDesc').value = t.title;
      showEditModal();
    }

    function closeEditModal() {
      editTaskModal.classList.add('hidden');
      editTaskModal.classList.remove('flex');
    }

    function showOnlyLoggedInUser() {
      const emp = getEmployee(state.loggedInEmployeeId);
      if (!emp) return;
      const verified = hasSession(state.loggedInEmployeeId);
      if (!verified) { loggedInEmployee.disabled = false; return; }
      loggedInEmployee.innerHTML = '';
      loggedInEmployee.appendChild(new Option(emp.name, emp.id));
      loggedInEmployee.value = emp.id;
      loggedInEmployee.disabled = true;
    }

    function applyRoleUI() {
      if (state.role === 'employee') {
        roleEmployeeBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold transition mode-active whitespace-nowrap';
        roleAdminBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold transition mode-inactive whitespace-nowrap';
        loggedInUserWrap.classList.remove('hidden');
        adminListWrap.classList.add('hidden');
        showOnlyLoggedInUser();
        adminBadge.classList.add('hidden');
        document.getElementById('helpDropdownWrap').classList.add('hidden');
        const hMenu = document.getElementById('helpDropdownMenu');
        if (hMenu) hMenu.classList.add('hidden');
        document.getElementById('lockSessionBtn').classList.toggle('hidden', !authSession);
        document.getElementById('openSyncModalBtn').classList.add('hidden');
        document.getElementById('openManageEmpBtn').classList.add('hidden');
        document.getElementById('openLinksModalBtn').classList.add('hidden');
        document.getElementById('exportCsvBtn').classList.add('hidden');
        document.getElementById('resetSampleBtn').classList.add('hidden');
        document.getElementById('workloadChartSection').classList.add('hidden');
        document.getElementById('adminSubNav').classList.add('hidden');
        document.getElementById('adminExecView').classList.add('hidden');
        document.getElementById('employeeTasksView').classList.remove('hidden');

        // Lock dashboard & self-fill to logged-in employee
        state.employeeId = state.loggedInEmployeeId;
        employeeFilter.value = state.loggedInEmployeeId;
        employeeFilter.disabled = true;

        sfEmployee.value = state.loggedInEmployeeId;
        sfEmployee.disabled = true;

        const emp = getEmployee(state.loggedInEmployeeId);
        modeDashboardBtn.textContent = 'My Employee Dashboard';
        scopeBanner.className = 'px-3 py-1.5 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-2 bg-blue-50 border-blue-200 text-blue-800';
        scopeBannerText.textContent = `Self-Only Dashboard: ${emp.name} (${emp.dept})`;
        scopeBannerHint.textContent = 'Switch to Admin (All) above to view & modify all employees';
      } else {
        roleEmployeeBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold transition mode-inactive whitespace-nowrap';
        roleAdminBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold transition mode-active whitespace-nowrap';
        loggedInUserWrap.classList.add('hidden');
        adminListWrap.classList.remove('hidden');
        adminBadge.classList.remove('hidden');
        document.getElementById('helpDropdownWrap').classList.remove('hidden');
        document.getElementById('lockSessionBtn').classList.remove('hidden');
        document.getElementById('openSyncModalBtn').classList.remove('hidden');
        document.getElementById('openManageEmpBtn').classList.remove('hidden');
        document.getElementById('openLinksModalBtn').classList.remove('hidden');
        document.getElementById('exportCsvBtn').classList.remove('hidden');
        document.getElementById('resetSampleBtn').classList.remove('hidden');
        document.getElementById('workloadChartSection').classList.remove('hidden');
        document.getElementById('adminSubNav').classList.remove('hidden');
        updateAdminSubNav();

        employeeFilter.disabled = false;
        sfEmployee.disabled = false;

        modeDashboardBtn.textContent = 'All-Employee Dashboard';
        scopeBanner.classList.add('hidden');
        scopeBannerText.textContent = 'Admin Mode: Viewing All Employees';
        scopeBannerHint.textContent = 'Click Edit on any task to modify employee, date, category, or status';
      }
    }

    function setRole(newRole) {
      state.role = newRole;
      savePref(ROLE_PREF_KEY, newRole);
      if (newRole === 'admin') {
        state.employeeId = 'ALL';
        employeeFilter.value = 'ALL';
      }
      applyRoleUI();
      renderAll();
    }

    function setMode(newMode) {
      state.mode = newMode;
      if (newMode === 'dashboard') {
        dashboardSection.classList.remove('hidden');
        selfFillSection.classList.add('hidden');
        if (state.role === 'admin') document.getElementById('adminSubNav').classList.remove('hidden');
        modeDashboardBtn.className = 'px-3 py-1 rounded-md text-xs font-semibold transition mode-active whitespace-nowrap';
        modeSelfFillBtn.className = 'px-3 py-1 rounded-md text-xs font-semibold transition mode-inactive whitespace-nowrap';
        mobileDashBtn.className = 'flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50';
        mobileSelfFillBtn.className = 'flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-xs font-semibold text-slate-600';
      } else {
        dashboardSection.classList.add('hidden');
        selfFillSection.classList.remove('hidden');
        document.getElementById('adminSubNav').classList.add('hidden');
        modeDashboardBtn.className = 'px-3 py-1 rounded-md text-xs font-semibold transition mode-inactive whitespace-nowrap';
        modeSelfFillBtn.className = 'px-3 py-1 rounded-md text-xs font-semibold transition mode-active whitespace-nowrap';
        mobileDashBtn.className = 'flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-xs font-semibold text-slate-600';
        mobileSelfFillBtn.className = 'flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50';
      }
      renderAll();
    }

    function getFilteredTasks() {
      return tasks.filter(t => {
        if (state.role === 'employee' && t.employeeId !== state.loggedInEmployeeId) return false;
        if (state.role === 'admin' && state.employeeId !== 'ALL' && t.employeeId !== state.employeeId) return false;
        if (state.date && t.date !== state.date) return false;
        if (state.status !== 'ALL' && t.status !== state.status) return false;
        if (state.category !== 'ALL' && t.category !== state.category) return false;
        if (state.search.trim()) {
          const q = state.search.trim().toLowerCase();
          const empName = getEmployee(t.employeeId).name.toLowerCase();
          if (!t.description.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q) && !empName.includes(q)) {
            return false;
          }
        }
        return true;
      });
    }

    function populateEmployeeDropdowns() {
      const prevLogged = state.loggedInEmployeeId;
      const prevFilter = state.employeeId;
      loggedInEmployee.innerHTML = '';
      employeeFilter.innerHTML = '<option value="ALL">All Employees</option>';
      document.getElementById('newTaskEmployee').innerHTML = '';
      document.getElementById('editTaskEmployee').innerHTML = '';
      sfEmployee.innerHTML = '';
      employees.forEach(emp => {
        loggedInEmployee.appendChild(new Option(`${emp.name} (${emp.dept})`, emp.id));
        employeeFilter.appendChild(new Option(`${emp.name} (${emp.dept})`, emp.id));
        document.getElementById('newTaskEmployee').appendChild(new Option(`${emp.name} — ${emp.role}`, emp.id));
        document.getElementById('editTaskEmployee').appendChild(new Option(emp.name, emp.id));
        sfEmployee.appendChild(new Option(emp.name, emp.id));
      });
      if (employees.some(e => e.id === prevLogged)) {
        loggedInEmployee.value = prevLogged;
        sfEmployee.value = prevLogged;
      }
      if (prevFilter === 'ALL' || employees.some(e => e.id === prevFilter)) {
        employeeFilter.value = prevFilter;
      }
      if (state.role === 'employee') showOnlyLoggedInUser();
    }
