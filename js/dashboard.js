    function todayLocal() {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function populateDropdowns() {
      populateEmployeeDropdowns();
      loggedInEmployee.value = state.loggedInEmployeeId;
      sfEmployee.value = state.loggedInEmployeeId;
      sfDate.value = todayLocal();

      // Organized Main Categories & Department optgroups in Category Filter
      MAIN_CATEGORY_OVERVIEW.filter(m => m.categories.length).forEach(m => {
        const og = document.createElement('optgroup');
        og.label = `${m.id} · ${m.name}`;
        m.categories.forEach(cat => og.appendChild(new Option(cat, cat)));
        categoryFilter.appendChild(og);
      });
      DEPT_TASK_CATEGORIES.forEach(d => {
        const og = document.createElement('optgroup');
        og.label = `${d.id} · ${d.dept}`;
        d.categories.forEach(cat => og.appendChild(new Option(cat, cat)));
        categoryFilter.appendChild(og);
      });
      const legacyOg = document.createElement('optgroup');
      legacyOg.label = 'General / Other';
      LEGACY_CATEGORIES.forEach(cat => legacyOg.appendChild(new Option(cat, cat)));
      categoryFilter.appendChild(legacyOg);

      // Populate Department & cascading Task Category dropdowns across all forms
      populateDeptSelect(document.getElementById('sfDepartment'), state.sfSelectedDept);
      populateCategorySelectForDept(document.getElementById('sfCategorySelect'), state.sfSelectedDept, state.sfSelectedCategory);


      populateDeptSelect(document.getElementById('editTaskDepartment'), DEPT_TASK_CATEGORIES[0].dept);
      populateCategorySelectForDept(document.getElementById('editTaskCategory'), DEPT_TASK_CATEGORIES[0].dept);

      populateDeptSelect(document.getElementById('mdTaskDept'), DEPT_TASK_CATEGORIES[0].dept, false);
      populateMdTaskCategorySelect();
    }

    function renderSelfFillCategoryChips() {
      const deptCats = getCategoriesForDept(state.sfSelectedDept);
      const sfDeptEl = document.getElementById('sfDepartment');
      const sfCatEl = document.getElementById('sfCategorySelect');
      if (sfDeptEl && sfDeptEl.value !== state.sfSelectedDept) sfDeptEl.value = state.sfSelectedDept;
      if (sfCatEl) {
        populateCategorySelectForDept(sfCatEl, state.sfSelectedDept, state.sfSelectedCategory);
      }
      sfCategoryChips.innerHTML = '';
      deptCats.forEach(cat => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = cat;
        const active = state.sfSelectedCategory === cat;
        btn.className = `px-2.5 py-1 rounded-xl text-xs font-semibold border transition ${
          active ? 'bg-[#6b1426] text-white border-[#6b1426] shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
        }`;
        btn.addEventListener('click', () => {
          state.sfSelectedCategory = cat;
          renderSelfFillCategoryChips();
        });
        sfCategoryChips.appendChild(btn);
      });
    }

    function renderSelfFillFeed() {
      const empId = sfEmployee.value;
      const selectedDate = sfDate.value;
      const emp = getEmployee(empId);
      document.getElementById('sfFeedTitle').textContent = `${emp.name}'s Logged Tasks`;
      document.getElementById('sfFeedSubtitle').textContent = selectedDate
        ? `Showing entries for ${selectedDate} · Tap status to update or Edit`
        : 'Showing all your entries';

      const myTasks = tasks
        .filter(t => t.employeeId === empId && (!selectedDate || t.date === selectedDate))
        .sort((a, b) => b.id - a.id);

      if (myTasks.length === 0) {
        sfTaskList.innerHTML = `
          <div class="py-10 text-center text-slate-400 text-sm">
            No tasks logged for ${escH(emp.name)} on ${escH(selectedDate || 'this date')} yet. Use the form to add one!
          </div>`;
        return;
      }

      sfTaskList.innerHTML = myTasks.map(t => `
        <div class="py-3.5 flex items-start justify-between gap-3">
          <div class="space-y-1 min-w-0">
            <p class="text-sm font-medium text-slate-800">${escH(t.description)}</p>${learningHtml(t)}
            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span class="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-medium">${escH(t.category)}</span>
              <span>${escH(t.hours ? t.hours + 'h' : '')}</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" data-sf-cycle="${escH(t.id)}" class="px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${statusBadgeClasses(t.status)}">${escH(t.status)}</button>
            <button type="button" data-sf-edit="${escH(t.id)}" title="Edit task" aria-label="Edit task" class="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition">${ICON_EDIT}</button>
            
          </div>
        </div>
      `).join('');

      sfTaskList.querySelectorAll('[data-sf-cycle]').forEach(btn => {
        btn.addEventListener('click', () => cycleStatus(Number(btn.dataset.sfCycle)));
      });
      sfTaskList.querySelectorAll('[data-sf-edit]').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(Number(btn.dataset.sfEdit)));
      });
      sfTaskList.querySelectorAll('[data-sf-delete]').forEach(btn => {
        btn.addEventListener('click', () => deleteTask(Number(btn.dataset.sfDelete)));
      });
    }

    function renderQuickDateChips() {
      const recentDates = [...Array(6)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      });
      quickDateChips.innerHTML = '<span class="text-xs font-medium text-slate-500 mr-1">Quick Dates:</span>';

      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.textContent = 'All Dates';
      allBtn.className = `px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${!state.date ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`;
      allBtn.addEventListener('click', () => {
        state.date = '';
        dateFilter.value = '';
        renderAll();
      });
      quickDateChips.appendChild(allBtn);

      recentDates.forEach((d, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = i === 0 ? `Today · ${d}` : d;
        const active = state.date === d;
        btn.className = `px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`;
        btn.addEventListener('click', () => {
          state.date = d;
          dateFilter.value = d;
          renderAll();
        });
        quickDateChips.appendChild(btn);
      });
    }

    function renderKpis(filtered) {
      const completed = filtered.filter(t => t.status === 'Completed').length;
      const inProgress = filtered.filter(t => t.status === 'In Progress').length;
      const pending = filtered.filter(t => t.status === 'Pending').length;
      const empCount = new Set(filtered.map(t => t.employeeId)).size;

      document.getElementById('kpiTotal').textContent = filtered.length;
      document.getElementById('kpiCompleted').textContent = completed;
      document.getElementById('kpiInProgress').textContent = inProgress;
      document.getElementById('kpiPending').textContent = pending;
      document.getElementById('kpiEmployees').textContent = empCount;
    }

    function renderCardsView(filtered) {
      if (filtered.length === 0) {
        mainViewContainer.innerHTML = `
          <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <p class="text-slate-600 font-medium">No tasks match your current filters.</p>
            <p class="text-sm text-slate-400 mt-1">Try clearing the date or status filter, or add a new task.</p>
          </div>`;
        return;
      }

      const visibleEmployees = employees.filter(e =>
        (state.role === 'employee' ? e.id === state.loggedInEmployeeId : (state.employeeId === 'ALL' || e.id === state.employeeId)) &&
        filtered.some(t => t.employeeId === e.id)
      );

      const grid = document.createElement('div');
      grid.className = visibleEmployees.length === 1 ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 lg:grid-cols-2 gap-4';

      visibleEmployees.forEach(emp => {
        const empTasks = filtered.filter(t => t.employeeId === emp.id).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
        const pg = paginate('card:' + emp.id, empTasks, 5);
        const doneCount = empTasks.filter(t => t.status === 'Completed').length;
        const pct = Math.round((doneCount / empTasks.length) * 100);

        const card = document.createElement('div');
        card.className = 'bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col';

        card.innerHTML = `
          <div class="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/60">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl ${escH(emp.color)} text-white flex items-center justify-center font-bold text-sm shrink-0">${escH(getInitials(emp.name))}</div>
              <div>
                <h3 class="text-base font-bold text-slate-900">${escH(emp.name)}</h3>
                <p class="text-xs text-slate-500">${escH(emp.role)} · ${escH(emp.dept)}</p>
              </div>
            </div>
            <div class="text-right">
              <span class="inline-block text-xs font-semibold text-slate-700">${doneCount}/${empTasks.length} Done</span>
              <div class="w-24 h-1.5 bg-slate-200 rounded-full mt-1 overflow-hidden">
                <div class="h-full bg-emerald-500 rounded-full" style="width: ${pct}%"></div>
              </div>
            </div>
          </div>
          <ul class="divide-y divide-slate-100 flex-1">
            ${pg.slice.map(t => `
              <li class="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition">
                <div class="space-y-1 min-w-0">
                  <p class="text-sm font-medium text-slate-800 leading-snug">${escH(t.description)}</p>${learningHtml(t)}
                  <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span class="font-mono bg-slate-100 px-2 py-0.5 rounded-md text-slate-600">${escH(t.date)}</span>
                    <span class="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-medium">${escH(t.category)}</span>
                    ${t.hours ? `<span>${escH(t.hours)}h</span>` : ''}
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button type="button" data-cycle="${escH(t.id)}" class="px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition ${statusBadgeClasses(t.status)}">${escH(t.status)}</button>
                  <button type="button" data-edit="${escH(t.id)}" title="Edit task" aria-label="Edit task" class="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition">${ICON_EDIT}</button>
                  
                </div>
              </li>
            `).join('')}
          </ul>
          ${pg.nav}
        `;
        grid.appendChild(card);
      });

      mainViewContainer.innerHTML = '';
      mainViewContainer.appendChild(grid);

      mainViewContainer.querySelectorAll('[data-cycle]').forEach(btn => {
        btn.addEventListener('click', () => cycleStatus(Number(btn.dataset.cycle)));
      });
      mainViewContainer.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(Number(btn.dataset.edit)));
      });
      mainViewContainer.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', () => deleteTask(Number(btn.dataset.delete)));
      });
    }

    function renderMatrixView(filtered) {
      const dates = [...new Set(filtered.map(t => t.date))].sort();
      const visibleEmployees = employees.filter(e =>
        (state.role === 'employee' ? e.id === state.loggedInEmployeeId : (state.employeeId === 'ALL' || e.id === state.employeeId)) &&
        filtered.some(t => t.employeeId === e.id)
      );

      if (dates.length === 0 || visibleEmployees.length === 0) {
        renderCardsView([]);
        return;
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto';

      let html = `<table class="min-w-full divide-y divide-slate-200 text-sm">
        <thead class="bg-slate-50">
          <tr>
            <th class="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider sticky left-0 bg-slate-50">Employee</th>
            ${dates.map(d => `<th class="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider min-w-[230px]">${d}</th>`).join('')}
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">`;

      visibleEmployees.forEach(emp => {
        html += `<tr class="align-top hover:bg-slate-50/50">
          <td class="px-3 py-2.5 font-semibold text-slate-900 whitespace-nowrap sticky left-0 bg-white border-r border-slate-100">
            <div>${escH(emp.name)}</div>
            <div class="text-xs font-normal text-slate-500">${escH(emp.dept)}</div>
          </td>`;
        dates.forEach(d => {
          const cellTasks = filtered.filter(t => t.employeeId === emp.id && t.date === d);
          html += `<td class="px-3 py-2 space-y-1.5">`;
          if (cellTasks.length === 0) {
            html += `<span class="text-xs text-slate-300">—</span>`;
          } else {
            cellTasks.forEach(t => {
              html += `
                <div class="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-medium text-slate-800 truncate">${escH(t.description)}</div>
                    <div class="text-[11px] text-slate-500">${escH(t.category)}</div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-cycle="${escH(t.id)}" class="px-2 py-0.5 rounded-md text-[11px] font-semibold border ${statusBadgeClasses(t.status)}">${escH(t.status)}</button>
                    <button type="button" data-edit="${escH(t.id)}" title="Edit task" aria-label="Edit task" class="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100">${ICON_EDIT}</button>
                    
                  </div>
                </div>`;
            });
          }
          html += `</td>`;
        });
        html += `</tr>`;
      });

      html += `</tbody></table>`;
      wrapper.innerHTML = html;
      mainViewContainer.innerHTML = '';
      mainViewContainer.appendChild(wrapper);

      mainViewContainer.querySelectorAll('[data-cycle]').forEach(btn => {
        btn.addEventListener('click', () => cycleStatus(Number(btn.dataset.cycle)));
      });
      mainViewContainer.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(Number(btn.dataset.edit)));
      });
      mainViewContainer.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', () => deleteTask(Number(btn.dataset.delete)));
      });
    }

    function renderTableView(filtered) {
      if (filtered.length === 0) {
        renderCardsView([]);
        return;
      }

      const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date) || a.employeeId.localeCompare(b.employeeId));
      const wrapper = document.createElement('div');
      wrapper.className = 'bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto';

      const empCount = new Set(sorted.map(t => t.employeeId)).size;
      const hrs = sorted.reduce((a, t) => a + (Number(t.hours) || 0), 0);
      const headHTML = `<div class="flex flex-wrap items-center justify-between gap-2 p-3 border-b border-slate-100">
        <div><h3 class="text-base font-bold text-slate-900">All-Employee Task</h3><p class="text-xs text-slate-500">Showing ${sorted.length} task(s)</p></div>
        ${kpiChipsHTML([['Key Tasks', sorted.length], ['Completed', sorted.filter(t => t.status === 'Completed').length], ['In Progress', sorted.filter(t => t.status === 'In Progress').length], ['Pending', sorted.filter(t => t.status === 'Pending').length], ['Employees', empCount], ['Hours', hrs.toFixed(1)]])}
      </div>`;
      const pg = paginate('table', sorted, 25);
      wrapper.innerHTML = headHTML + pageTableHTML(pg.slice.map((t, i) => ({
        sr: String(pg.from + i + 1).padStart(2, '0'), who: (getEmployee(t.employeeId) || { name: t.employeeId }).name, task: t.description, due: t.date, priority: 'Medium', progress: progressOf(t.status),
        status: `<button type="button" data-cycle="${escH(t.id)}" class="px-2 py-0.5 rounded-full font-semibold border cursor-pointer ${statusBadgeClasses(t.status)}">${escH(t.status)}</button>`,
        actions: iconBtn(`data-edit="${escH(t.id)}"`, 'Edit task', 'border-slate-200 text-slate-600 hover:bg-slate-100', ICON_EDIT)
      }))) + pg.nav;

      mainViewContainer.innerHTML = '';
      mainViewContainer.appendChild(wrapper);

      mainViewContainer.querySelectorAll('[data-cycle]').forEach(btn => {
        btn.addEventListener('click', () => cycleStatus(Number(btn.dataset.cycle)));
      });
      mainViewContainer.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(Number(btn.dataset.edit)));
      });
      mainViewContainer.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', () => deleteTask(Number(btn.dataset.delete)));
      });
    }

    function renderChart(filtered) {
      // The chart library comes from outside; without it the rest of the screen must still work
      if (typeof Chart === 'undefined') return;
      const ctx = document.getElementById('workloadChart').getContext('2d');
      const visibleEmps = employees.filter(e =>
        state.role === 'employee'
          ? e.id === state.loggedInEmployeeId
          : (state.employeeId === 'ALL' || e.id === state.employeeId)
      );

      const labels = visibleEmps.map(e => e.name);
      const completedData = visibleEmps.map(e => filtered.filter(t => t.employeeId === e.id && t.status === 'Completed').length);
      const inProgressData = visibleEmps.map(e => filtered.filter(t => t.employeeId === e.id && t.status === 'In Progress').length);
      const pendingData = visibleEmps.map(e => filtered.filter(t => t.employeeId === e.id && t.status === 'Pending').length);

      if (chartInstance) chartInstance.destroy();
      chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: 'Completed', data: completedData, backgroundColor: '#6b1426', borderRadius: 6 },
            { label: 'In Progress', data: inProgressData, backgroundColor: '#6b6b6b', borderRadius: 6 },
            { label: 'Pending', data: pendingData, backgroundColor: '#d9a3ad', borderRadius: 6 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { stacked: true, grid: { display: false } },
            y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1 } }
          },
          plugins: {
            legend: { position: 'top' }
          }
        }
      });
    }

    function updateTabs() {
      const map = { cards: tabCards, matrix: tabMatrix, table: tabTable };
      Object.entries(map).forEach(([key, el]) => {
        el.className = `px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap ${state.activeTab === key ? 'tab-active' : 'tab-inactive'}`;
      });
    }

    function updateAdminSubNav() {
      if (state.adminPage === 'cover' && !SHOW_OVERVIEW_PAGE) state.adminPage = 'md1';
      const adminExecView = document.getElementById('adminExecView');
      const employeeTasksView = document.getElementById('employeeTasksView');
      const apSel = document.getElementById('adminPageSelect');
      if (apSel) apSel.value = state.adminPage;
      const alSel = document.getElementById('adminListSelect');
      if (alSel) alSel.value = state.adminPage;
      document.querySelectorAll('[data-admin-menu]').forEach(b => b.classList.toggle('bg-slate-100', b.dataset.adminMenu === state.adminPage));
      document.querySelectorAll('[data-admin-page]').forEach(btn => {
        const active = btn.dataset.adminPage === state.adminPage;
        btn.className = active
          ? 'flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold transition bg-white text-[#6b1426] shadow-sm whitespace-nowrap'
          : 'flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold transition text-white/90 hover:bg-white/15 whitespace-nowrap';
      });
      if (state.role === 'admin' && state.adminPage !== 'allEmployees') {
        adminExecView.classList.remove('hidden');
        employeeTasksView.classList.add('hidden');
      } else {
        adminExecView.classList.add('hidden');
        employeeTasksView.classList.remove('hidden');
      }
    }

    function voiceBtnsHTML(forId) {
      return `<div class="absolute right-2 bottom-2 flex items-center gap-1.5">
        <button type="button" data-voice-lang class="h-8 min-w-[2rem] px-1.5 rounded-full border border-slate-200 bg-white text-[11px] font-bold text-slate-600" title="Voice language">हि</button>
        <button type="button" data-voice-for="${forId}" class="h-8 w-8 rounded-full border border-slate-200 bg-white text-[#6b1426] flex items-center justify-center" title="Voice input (हिंदी + English)" aria-label="Voice input"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg></button></div>`;
    }
    const QF_FIELD = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm min-h-[44px] focus:outline-none focus:ring-2 focus:ring-blue-500';
    const QF_DESC = QF_FIELD + ' min-h-[96px] sm:min-h-[80px] pr-24 resize-y leading-snug';
    function quickFormHTML(formId, prefix, placeholder) {
      const empOpts = employees.map(e => `<option value="${escH(e.id)}">${escH(e.name)} (${escH(e.dept)})</option>`).join('');
      return `<form id="${formId}" class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-3 border-t border-slate-100 items-start">
        <select id="${prefix}Employee" class="sm:col-span-3 ${QF_FIELD}"><option value="">Select Employee (optional)</option>${empOpts}</select>
        <div class="relative sm:col-span-6"><textarea id="${prefix}Title" rows="3" placeholder="${placeholder}" class="${QF_DESC}" required></textarea>${voiceBtnsHTML(prefix + 'Title')}</div>
        <select id="${prefix}Status" class="sm:col-span-2 ${QF_FIELD}"><option value="Pending">Pending</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select>
        <button type="submit" class="sm:col-span-1 px-3 py-2.5 min-h-[44px] rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-700">+ Add</button>
      </form>`;
    }
    function nowTimeLabel() { return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); }

    function approvalCellHTML(r) {
      const svg = (p, c) => `<svg class="w-4 h-4 ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
      const clock = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 'text-amber-600');
      const tick = svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'text-emerald-600');
      const cross = svg('<path d="M6 6l12 12M18 6 6 18"/>', 'text-red-600');
      const undo = svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 'text-slate-500');
      const btn = (attr, title, cls, inner) => `<button type="button" ${attr}="${escH(r.id)}" title="${title}" aria-label="${title}" class="p-1 rounded border ${cls}">${inner}</button>`;
      const st = r.approvalState || 'None';
      if (st === 'None') return '<span class="text-slate-400">—</span>';
      const admin = state.role === 'admin';
      if (st === 'Pending') {
        return `<div class="inline-flex items-center gap-1.5"><span class="inline-flex items-center gap-1 text-amber-700" title="Approval pending">${clock}<span class="max-w-[110px] truncate">${escH(r.approvalText || 'Pending')}</span></span>` +
          (admin ? btn('data-ap-ok', 'Approve', 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100', tick) + btn('data-ap-no', 'Reject', 'border-red-200 bg-red-50 hover:bg-red-100', cross) : '') + '</div>';
      }
      const ok = st === 'Approved';
      return `<div class="inline-flex items-center gap-1.5"><span class="inline-flex items-center gap-1 ${ok ? 'text-emerald-700' : 'text-red-700'}">${ok ? tick : cross}${st}</span>` +
        (admin ? btn('data-ap-undo', 'Reopen for approval', 'border-slate-200 bg-white hover:bg-slate-100', undo) : '') + '</div>';
    }
