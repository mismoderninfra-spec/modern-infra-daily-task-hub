    function renderConnectedDailyTasksHTML(isExpanded, scopedDeptTasks = null) {
      const mdFilter = state.adminPage === 'md1' ? 'MD 1' : (state.adminPage === 'md2' ? 'MD 2' : 'ALL');
      const deptSource = scopedDeptTasks || execData.deptTasks.filter(t => mdFilter === 'ALL' || t.md === mdFilter);

      // Normalize both Department Tasks (Image 2) and Employee Daily Tasks (Image 1) into one unified list
      const unifiedRows = [];
      if (state.coverTaskSource === 'ALL' || state.coverTaskSource === 'DEPT') {
        deptSource.forEach(t => {
          unifiedRows.push({
            kind: 'dept',
            id: t.id,
            srDept: `${t.id} · ${t.dept}`,
            respOrCat: t.resp,
            taskText: t.task,
            subNote: t.carried ? `Carried forward from ${t.carried}` : '',
            assignedTo: t.owner,
            mdOrType: t.md,
            dueOrDate: t.due,
            priorityOrHrs: t.priority,
            priorityIsHigh: t.priority === 'High',
            status: t.status,
            progress: Number(t.progress) || 0,
            approvalText: t.approvalState === 'Pending' ? t.approval : (t.approvalState === 'Approved' ? '✓ Approved' : (t.approvalState === 'Rejected' ? '✕ Rejected' : '—')),
            approvalState: t.approvalState,
            empId: null
          });
        });
      }
      if (state.coverTaskSource === 'ALL' || state.coverTaskSource === 'EMP') {
        tasks.filter(t => !state.date || t.date === state.date).forEach(t => {
          const emp = getEmployee(t.employeeId);
          const prog = t.status === 'Completed' ? 100 : (t.status === 'In Progress' ? 50 : 0);
          unifiedRows.push({
            kind: 'emp',
            id: t.id,
            srDept: `${emp.id} · ${emp.dept}`,
            respOrCat: t.category,
            taskText: t.description,
            subNote: `Logged on ${t.date}`,
            assignedTo: emp.name,
            mdOrType: 'Daily',
            dueOrDate: t.date,
            priorityOrHrs: `${Number(t.hours || 0).toFixed(1)}h`,
            priorityIsHigh: false,
            status: t.status,
            progress: prog,
            approvalText: 'Employee Log',
            approvalState: 'None',
            empId: t.employeeId
          });
        });
      }

      const filteredRows = unifiedRows.filter(r => {
        if (state.coverTaskEmp !== 'ALL') {
          if (r.kind === 'emp' && r.empId !== state.coverTaskEmp) return false;
          if (r.kind === 'dept') {
            const emp = getEmployee(state.coverTaskEmp);
            if (!r.assignedTo.toLowerCase().includes(emp.name.toLowerCase()) && !r.srDept.toLowerCase().includes(emp.dept.toLowerCase())) return false;
          }
        }
        if (state.coverTaskStatus !== 'ALL' && r.status !== state.coverTaskStatus) return false;
        if (state.coverTaskSearch.trim()) {
          const q = state.coverTaskSearch.trim().toLowerCase();
          if (!r.taskText.toLowerCase().includes(q) && !r.srDept.toLowerCase().includes(q) && !r.assignedTo.toLowerCase().includes(q) && !r.respOrCat.toLowerCase().includes(q)) return false;
        }
        return true;
      });

      // department tasks first, then daily logs with the newest date on top
      filteredRows.sort((a, b) => (a.kind === 'emp') - (b.kind === 'emp') || (a.kind === 'emp' ? String(b.dueOrDate).localeCompare(String(a.dueOrDate)) || b.id - a.id : 0));
      const pg = paginate('unified', filteredRows, 25);

      const totalMerged = unifiedRows.length;
      const doneMerged = unifiedRows.filter(r => r.status === 'Completed').length;
      const progMerged = unifiedRows.filter(r => r.status === 'In Progress').length;
      const pendMerged = unifiedRows.filter(r => r.status === 'Pending' || r.status === 'Delayed' || r.status === 'Awaiting Approval').length;

      let panelBody = '';
      if (isExpanded) {
        let contentHtml = '';
        if (filteredRows.length === 0) {
          contentHtml = `<div class="py-8 text-center text-xs text-slate-500">No tasks for ${escH(state.date || 'these filters')}. Pick another date or “All Dates”.</div>`;
        } else if (state.coverTaskView === 'cards') {
          const empOnly = tasks.filter(t => {
            if (state.date && t.date !== state.date) return false;
            if (state.coverTaskEmp !== 'ALL' && t.employeeId !== state.coverTaskEmp) return false;
            if (state.coverTaskStatus !== 'ALL' && t.status !== state.coverTaskStatus) return false;
            if (state.coverTaskSearch.trim()) {
              const q = state.coverTaskSearch.trim().toLowerCase();
              const emp = getEmployee(t.employeeId);
              if (!t.description.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q) && !emp.name.toLowerCase().includes(q)) return false;
            }
            return true;
          }).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

          if (empOnly.length === 0) {
            contentHtml = `<div class="py-8 text-center text-xs text-slate-500">No employee daily tasks for ${escH(state.date || 'these filters')}. Pick another date or “All Dates”.</div>`;
          } else {
            const byEmp = new Map();
            empOnly.forEach(t => {
              if (!byEmp.has(t.employeeId)) byEmp.set(t.employeeId, []);
              byEmp.get(t.employeeId).push(t);
            });
            contentHtml = `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">` +
              [...byEmp.entries()].map(([empId, empTasks]) => {
                const emp = getEmployee(empId);
                const hrs = empTasks.reduce((s, x) => s + (Number(x.hours) || 0), 0);
                return `
                  <div class="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden flex flex-col">
                    <div class="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-8 h-8 rounded-full ${escH(emp.color || 'bg-[#6b1426]')} text-white text-xs font-bold flex items-center justify-center shrink-0">${escH(emp.initials)}</span>
                        <div class="min-w-0">
                          <div class="text-xs font-bold text-slate-900 truncate">${escH(emp.name)}</div>
                          <div class="text-[11px] text-slate-500 truncate">${escH(emp.dept)} · ${empTasks.length} task(s) · ${hrs.toFixed(1)}h</div>
                        </div>
                      </div>
                    </div>
                    <div class="p-2.5 space-y-2 flex-1">
                      ${empTasks.slice(0, 4).map(t => `
                        <div class="p-2.5 rounded-lg bg-white border border-slate-200 flex items-start justify-between gap-2">
                          <div class="min-w-0 space-y-1">
                            <div class="text-xs font-semibold text-slate-900 leading-snug">${escH(t.description)}</div>${learningHtml(t)}
                            <div class="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                              <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">${escH(t.category)}</span>
                              <span>${escH(t.date)}</span>
                              <span>· ${Number(t.hours || 0).toFixed(1)}h</span>
                            </div>
                          </div>
                          <div class="flex flex-col items-end gap-1.5 shrink-0">
                            <button type="button" data-conn-cycle="${escH(t.id)}" class="px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition ${statusBadgeClasses(t.status)}">${escH(t.status)}</button>
                            <div class="flex items-center gap-1">
                              <button type="button" data-conn-edit="${escH(t.id)}" title="Edit task" class="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100">${ICON_EDIT}</button>
                              
                            </div>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('') + `</div>`;
          }
        } else {
          // Image 2 Unified Dark-Header Table UI Design (Merged Dept + Employee Daily Tasks)
          contentHtml = `
            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="unified-tbl min-w-full divide-y divide-slate-200 text-xs">
                <thead class="bg-slate-900 text-white">
                  <tr>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Sr &amp; Department</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Responsibility / Category</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Today's Key Task</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Assigned To</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">MD / Type</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Due / Date</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Priority / Hrs</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Status</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Progress</th>
                    <th class="px-3 py-2.5 text-left font-semibold uppercase">Pending Approval / Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 bg-white">
                  ${pg.slice.map(r => `
                    <tr class="hover:bg-slate-50">
                      <td class="px-3 py-2.5 font-bold text-slate-900 whitespace-nowrap">${escH(r.srDept)}</td>
                      <td class="px-3 py-2.5 text-slate-600 max-w-[180px]">${escH(r.respOrCat)}</td>
                      <td class="px-3 py-2.5 font-semibold text-slate-900 max-w-[240px]">
                        <div>${escH(r.taskText)}</div>
                        ${r.subNote ? `<div class="text-[10px] font-normal text-[#6b1426]">${escH(r.subNote)}</div>` : ''}
                      </td>
                      <td class="px-3 py-2.5 text-slate-700 whitespace-nowrap">${escH(r.assignedTo)}</td>
                      <td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded border ${r.kind==='dept'?'border-slate-300 bg-white text-slate-800':'border-blue-200 bg-blue-50 text-blue-800'} font-semibold">${escH(r.mdOrType)}</span></td>
                      <td class="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">${escH(r.dueOrDate)}</td>
                      <td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded font-semibold ${r.priorityIsHigh?'bg-[#6b1426] text-white':'bg-rose-50 text-[#6b1426]'}">${escH(r.priorityOrHrs)}</span></td>
                      <td class="px-3 py-2.5 whitespace-nowrap">
                        <button type="button" ${r.kind==='dept' ? `data-exec-cycle="${escH(r.id)}"` : `data-conn-cycle="${escH(r.id)}"`} class="px-2 py-0.5 rounded-full font-semibold border cursor-pointer ${r.status==='Completed'?'bg-emerald-50 text-emerald-700 border-emerald-200':(r.status==='Delayed'?'bg-[#6b1426] text-white border-[#6b1426]':(r.status==='Awaiting Approval' || r.status==='In Progress' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-rose-50 text-[#6b1426] border-rose-200'))}">${r.status}</button>
                      </td>
                      <td class="px-3 py-2.5 whitespace-nowrap">
                        <div class="flex items-center gap-1.5">
                          <div class="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${r.progress>=60?'bg-[#6b1426]':'bg-slate-500'}" style="width:${escH(r.progress)}%"></div></div>
                          <span class="font-semibold">${escH(r.progress)}%</span>
                        </div>
                      </td>
                      <td class="px-3 py-2.5 text-[#6b1426] font-medium whitespace-nowrap">
                        ${r.kind === 'dept'
                          ? approvalCellHTML(r)
                          : `<div class="inline-flex items-center gap-1">
                               <button type="button" data-conn-edit="${escH(r.id)}" title="Edit task" class="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100">${ICON_EDIT}</button>
                               
                             </div>`
                        }
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              ${pg.nav}
            </div>
          `;
        }

        panelBody = `
          <div class="pt-3 border-t border-slate-100 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <input id="connTaskSearch" type="text" value="${escH(state.coverTaskSearch)}" placeholder="Search dept or employee tasks..." class="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs w-44 sm:w-52" />
                <input id="connTaskDate" type="date" aria-label="Show tasks of date" value="${escH(state.date)}" class="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                <button type="button" data-conn-date="today" class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${state.date === todayLocal() ? 'bg-[#6b1426] text-white border-[#6b1426]' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}">Today</button>
                <button type="button" data-conn-date="all" class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${!state.date ? 'bg-[#6b1426] text-white border-[#6b1426]' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}">All Dates</button>
                <select id="connTaskSource" class="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                  <option value="ALL" ${state.coverTaskSource==='ALL'?'selected':''}>Merged: Dept + Employee (${unifiedRows.length})</option>
                  <option value="DEPT" ${state.coverTaskSource==='DEPT'?'selected':''}>Department Tasks Only</option>
                  <option value="EMP" ${state.coverTaskSource==='EMP'?'selected':''}>Employee Daily Tasks Only</option>
                </select>
                <select id="connTaskEmp" class="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
                  <option value="ALL">All Employees (${employees.length})</option>
                  ${employees.map(e => `<option value="${escH(e.id)}" ${state.coverTaskEmp===e.id?'selected':''}>${escH(e.name)}</option>`).join('')}
                </select>
                <select id="connTaskStatus" class="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
                  <option value="ALL">All Statuses</option>
                  <option value="Completed" ${state.coverTaskStatus==='Completed'?'selected':''}>Completed</option>
                  <option value="In Progress" ${state.coverTaskStatus==='In Progress'?'selected':''}>In Progress</option>
                  <option value="Pending" ${state.coverTaskStatus==='Pending'?'selected':''}>Pending</option>
                  <option value="Awaiting Approval" ${state.coverTaskStatus==='Awaiting Approval'?'selected':''}>Awaiting Approval</option>
                  <option value="Delayed" ${state.coverTaskStatus==='Delayed'?'selected':''}>Delayed</option>
                </select>
                <button id="connTaskClearBtn" type="button" class="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">Clear</button>
              </div>
              <div class="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200">
                <button type="button" data-conn-view="merged" class="px-2.5 py-1 rounded-md text-xs font-semibold transition ${state.coverTaskView==='merged' ? 'bg-[#6b1426] text-white' : 'text-slate-600 hover:text-slate-900'}">Unified Table</button>
                <button type="button" data-conn-view="cards" class="px-2.5 py-1 rounded-md text-xs font-semibold transition ${state.coverTaskView==='cards' ? 'bg-[#6b1426] text-white' : 'text-slate-600 hover:text-slate-900'}">Employee Cards</button>
              </div>
            </div>
            ${contentHtml}
          </div>
        `;
      }

      return `
        <!-- Overall Connect: Unified Dept + Employee Daily Tasks Single-Panel Bridge -->
        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="font-bold text-[#6b1426] uppercase tracking-wide">Overall Connect · Unified Task Table</span>
              <span class="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-800">${totalMerged} Total</span>
              <span class="px-2 py-0.5 rounded-md bg-emerald-50 font-semibold text-emerald-700">${doneMerged} Completed</span>
              <span class="px-2 py-0.5 rounded-md bg-amber-50 font-semibold text-amber-700">${progMerged} In Progress</span>
              <span class="px-2 py-0.5 rounded-md bg-rose-50 font-semibold text-rose-700">${pendMerged} Pending / Delayed</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" id="connAddDailyTaskBtn" class="px-3 py-1 rounded-lg bg-[#6b1426] text-white text-xs font-semibold hover:bg-[#530f1d] transition">+ Add Daily Task</button>
              <button type="button" id="connToggleExpandBtn" class="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition">${isExpanded ? 'Hide Tasks ▲' : 'Show Tasks ▼'}</button>
              <button type="button" data-open-md="allEmployees" class="px-3 py-1 rounded-lg border border-[#6b1426]/30 bg-rose-50 text-[#6b1426] text-xs font-semibold hover:bg-rose-100 transition">All-Employee Tasks →</button>
            </div>
          </div>
          ${quickFormHTML('coverQuickAddForm', 'coverQuick', 'Task work description...')}
          ${panelBody}
        </div>
      `;
    }

    function bindConnectedDailyTasks(container) {
      const coverQuickForm = document.getElementById('coverQuickAddForm');
      if (coverQuickForm) coverQuickForm.addEventListener('submit', e => {
        e.preventDefault();
        const title = document.getElementById('coverQuickTitle').value.trim();
        if (!title) return;
        const empPick = document.getElementById('coverQuickEmployee').value;
        if (!empPick) { showToast('Pehle Employee chunein'); return; }
        const emp = getEmployee(empPick);
        const newTask = { id: Date.now(), date: todayLocal(), employeeId: emp.id, category: 'General', description: title, status: document.getElementById('coverQuickStatus').value, hours: 1 };
        tasks.push(newTask);
        if (state.date) state.date = newTask.date;
        saveTasks();
        pushToSheet({ action: 'add', task: newTask });
        renderAll();
        showToast('Task added for ' + emp.name);
      });

      const addBtn = document.getElementById('connAddDailyTaskBtn');
      if (addBtn) addBtn.addEventListener('click', openAddModalHandler);
      const toggleBtn = document.getElementById('connToggleExpandBtn');
      if (toggleBtn) toggleBtn.addEventListener('click', () => {
        state.coverTaskExpanded = !state.coverTaskExpanded;
        renderAdminExecView();
      });
      const searchEl = document.getElementById('connTaskSearch');
      if (searchEl) searchEl.addEventListener('input', e => {
        state.coverTaskSearch = e.target.value;
        renderAdminExecView();
        const el = document.getElementById('connTaskSearch');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });
      const dateEl = document.getElementById('connTaskDate');
      if (dateEl) dateEl.addEventListener('change', e => { state.date = e.target.value; renderAll(); });
      container.querySelectorAll('[data-conn-date]').forEach(b => b.addEventListener('click', () => {
        state.date = b.dataset.connDate === 'today' ? todayLocal() : '';
        renderAll();
      }));
      const sourceEl = document.getElementById('connTaskSource');
      if (sourceEl) sourceEl.addEventListener('change', e => { state.coverTaskSource = e.target.value; renderAdminExecView(); });
      const empEl = document.getElementById('connTaskEmp');
      if (empEl) empEl.addEventListener('change', e => { state.coverTaskEmp = e.target.value; renderAdminExecView(); });
      const statusEl = document.getElementById('connTaskStatus');
      if (statusEl) statusEl.addEventListener('change', e => { state.coverTaskStatus = e.target.value; renderAdminExecView(); });
      const clearEl = document.getElementById('connTaskClearBtn');
      if (clearEl) clearEl.addEventListener('click', () => {
        state.coverTaskSearch = ''; state.coverTaskSource = 'ALL'; state.coverTaskEmp = 'ALL'; state.coverTaskStatus = 'ALL';
        state.date = todayLocal();
        renderAll();
      });
      container.querySelectorAll('[data-conn-view]').forEach(b => b.addEventListener('click', () => {
        state.coverTaskView = b.dataset.connView;
        renderAdminExecView();
      }));
      container.querySelectorAll('[data-conn-cycle]').forEach(b => b.addEventListener('click', () => cycleStatus(Number(b.dataset.connCycle))));
      container.querySelectorAll('[data-conn-edit]').forEach(b => b.addEventListener('click', () => openEditModal(Number(b.dataset.connEdit))));
      container.querySelectorAll('[data-conn-del]').forEach(b => b.addEventListener('click', () => deleteTask(Number(b.dataset.connDel))));
    }

    function renderAdminExecView() {
      const container = document.getElementById('adminExecView');
      if (state.role !== 'admin' || state.adminPage === 'allEmployees') return;
      if (state.adminPage === 'personalMd2') {
        renderPersonalMd2(container);
        return;
      }

      const mdFilter = state.adminPage === 'md1' ? 'MD 1' : (state.adminPage === 'md2' ? 'MD 2' : 'ALL');
      const scopedTasks = execData.deptTasks.filter(t => mdFilter === 'ALL' || t.md === mdFilter);
      const completed = scopedTasks.filter(t => t.status === 'Completed').length;
      const inProgress = scopedTasks.filter(t => t.status === 'In Progress').length;
      const pendingDelayed = scopedTasks.filter(t => t.status === 'Delayed' || t.status === 'Pending').length;
      const pendingApprovals = scopedTasks.filter(t => t.approvalState === 'Pending');
      const openHigh = scopedTasks.filter(t => t.priority === 'High' && t.status !== 'Completed').length;

      const md1Tasks = execData.deptTasks.filter(t => t.md === 'MD 1');
      const md2Tasks = execData.deptTasks.filter(t => t.md === 'MD 2');
      const md1Prog = md1Tasks.length ? Math.round(md1Tasks.reduce((a, b) => a + b.progress, 0) / md1Tasks.length) : 0;
      const md2Prog = md2Tasks.length ? Math.round(md2Tasks.reduce((a, b) => a + b.progress, 0) / md2Tasks.length) : 0;

      // Filtered table rows
      let tableRows = scopedTasks.filter(t => {
        if (state.execDept !== 'ALL' && t.dept !== state.execDept) return false;
        if (state.execPriority !== 'ALL' && t.priority !== state.execPriority) return false;
        if (state.execStatus !== 'ALL' && t.status !== state.execStatus) return false;
        if (state.execOnlyApproval && t.approvalState !== 'Pending') return false;
        if (state.execSearch.trim()) {
          const q = state.execSearch.trim().toLowerCase();
          if (!t.task.toLowerCase().includes(q) && !t.dept.toLowerCase().includes(q) && !t.owner.toLowerCase().includes(q)) return false;
        }
        return true;
      });
      if (state.execSort === 'progressDesc') tableRows.sort((a, b) => b.progress - a.progress);
      else if (state.execSort === 'progressAsc') tableRows.sort((a, b) => a.progress - b.progress);
      else if (state.execSort === 'dueAsc') tableRows.sort((a, b) => a.dueMin - b.dueMin);

      const deptsList = [...new Set(scopedTasks.map(t => t.dept))];
      const topPriorities = scopedTasks.filter(t => t.status !== 'Completed').sort((a, b) => (a.priority === 'High' ? -1 : 1) || a.dueMin - b.dueMin).slice(0, 5);
      const scopedKpis = execData.kpis.filter(k => mdFilter === 'ALL' || k.md === mdFilter);

      let html = '';

      // MD 1 & MD 2 Summary Cards
      if (state.adminPage === 'cover') {
        html += `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">`;
      }
      if (state.adminPage === 'cover') {
        html += `
          <div class="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
            <div class="bg-gradient-to-r from-[#6b1426] to-[#881b31] text-white p-4 flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-full bg-white text-[#6b1426] font-bold text-xs flex items-center justify-center ring-2 ring-white/25 shrink-0">MD1</span>
                <div>
                  <h3 class="text-base font-bold">MD 1 – Business &amp; Growth</h3>
                  <p class="text-xs text-white/80">Business strategy, growth, sales and management</p>
                </div>
              </div>
              <div class="text-right">
                <div class="text-2xl font-bold">${md1Prog}%</div>
                <div class="text-[10px] uppercase tracking-wider text-white/80">Day Progress</div>
              </div>
            </div>
            <div class="p-4 space-y-3 flex-1 flex flex-col">
              <div class="grid grid-cols-4 gap-2">
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${md1Tasks.length}</div><div class="text-[10px] text-slate-500 uppercase">Depts</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${md1Tasks.filter(t=>t.status==='Completed').length}</div><div class="text-[10px] text-slate-500 uppercase">Done</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${md1Tasks.filter(t=>t.status!=='Completed').length}</div><div class="text-[10px] text-slate-500 uppercase">Open</div></div>
                <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-100"><div class="text-base font-bold text-[#6b1426]">${md1Tasks.filter(t=>t.approvalState==='Pending').length}</div><div class="text-[10px] text-[#6b1426] uppercase">Approvals</div></div>
              </div>
              <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-[#6b1426]" style="width:${md1Prog}%"></div></div>
              ${state.adminPage === 'cover' ? '<div class="mt-auto pt-2.5 border-t border-slate-100"><button type="button" data-open-md="md1" class="px-3.5 py-1.5 rounded-lg border border-[#6b1426]/25 bg-rose-50/50 text-xs font-semibold text-[#6b1426] hover:bg-rose-100 transition">Open MD 1 page →</button></div>' : ''}
            </div>
          </div>`;
      }
      if (state.adminPage === 'cover') {
        html += `
          <div class="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
            <div class="bg-gradient-to-r from-[#6b1426] to-[#881b31] text-white p-4 flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-full bg-white text-slate-900 font-bold text-xs flex items-center justify-center ring-2 ring-white/25 shrink-0">MD2</span>
                <div>
                  <h3 class="text-base font-bold">MD 2 – Operations &amp; Execution</h3>
                  <p class="text-xs text-white/80">Operations, production, projects and execution</p>
                </div>
              </div>
              <div class="text-right">
                <div class="text-2xl font-bold">${md2Prog}%</div>
                <div class="text-[10px] uppercase tracking-wider text-white/80">Day Progress</div>
              </div>
            </div>
            <div class="p-4 space-y-3 flex-1 flex flex-col">
              <div class="grid grid-cols-4 gap-2">
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${md2Tasks.length}</div><div class="text-[10px] text-slate-500 uppercase">Depts</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${md2Tasks.filter(t=>t.status==='Completed').length}</div><div class="text-[10px] text-slate-500 uppercase">Done</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${md2Tasks.filter(t=>t.status!=='Completed').length}</div><div class="text-[10px] text-slate-500 uppercase">Open</div></div>
                <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-100"><div class="text-base font-bold text-[#6b1426]">${md2Tasks.filter(t=>t.approvalState==='Pending').length}</div><div class="text-[10px] text-[#6b1426] uppercase">Approvals</div></div>
              </div>
              <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-slate-800" style="width:${md2Prog}%"></div></div>
              ${state.adminPage === 'cover' ? '<div class="mt-auto pt-2.5 border-t border-slate-100"><button type="button" data-open-md="md2" class="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition">Open MD 2 page →</button></div>' : ''}
            </div>
          </div>`;
      }
      if (state.adminPage === 'cover') {
        const pTotal = execData.personalMd2Tasks.length;
        const pDone = execData.personalMd2Tasks.filter(x => x.status === 'Completed').length;
        const pOpen = execData.personalMd2Tasks.filter(x => x.status !== 'Completed').length;
        const pApprovals = md2Tasks.filter(t => t.approvalState === 'Pending').length;
        const pProg = pTotal ? Math.round((pDone / pTotal) * 100) : 0;

        const empTotal = tasks.length;
        const empDone = tasks.filter(t => t.status === 'Completed').length;
        const empInProg = tasks.filter(t => t.status === 'In Progress').length;
        const empPending = tasks.filter(t => t.status === 'Pending').length;
        const empProg = empTotal ? Math.round((empDone / empTotal) * 100) : 0;
        const recentEmpTasks = [...tasks].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 5);

        html += `
          <div class="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
            <div class="bg-gradient-to-r from-[#6b1426] to-[#881b31] text-white p-4 flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-full bg-white text-[#6b1426] font-bold text-xs flex items-center justify-center ring-2 ring-white/25 shrink-0">P2</span>
                <div>
                  <h3 class="text-base font-bold">Personal (MD-2)</h3>
                  <p class="text-xs text-white/80">MD-2's individual and personal tasks</p>
                </div>
              </div>
              <div class="text-right">
                <div class="text-2xl font-bold">${pProg}%</div>
                <div class="text-[10px] uppercase tracking-wider text-white/80">Day Progress</div>
              </div>
            </div>
            <div class="p-4 space-y-3 flex-1 flex flex-col">
              <div class="grid grid-cols-4 gap-2">
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${pTotal}</div><div class="text-[10px] text-slate-500 uppercase">Tasks</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${pDone}</div><div class="text-[10px] text-slate-500 uppercase">Done</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${pOpen}</div><div class="text-[10px] text-slate-500 uppercase">Open</div></div>
                <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-100"><div class="text-base font-bold text-[#6b1426]">${pApprovals}</div><div class="text-[10px] text-[#6b1426] uppercase">Approvals</div></div>
              </div>
              <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-[#6b1426]" style="width:${pProg}%"></div></div>
              <div class="mt-auto pt-2.5 border-t border-slate-100"><button type="button" data-open-md="personalMd2" class="px-3.5 py-1.5 rounded-lg border border-[#6b1426]/25 bg-rose-50/50 text-xs font-semibold text-[#6b1426] hover:bg-rose-100 transition">Open Personal (MD-2) →</button></div>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
            <div class="bg-gradient-to-r from-[#6b1426] to-[#881b31] text-white p-4 flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-full bg-white text-slate-900 font-bold text-xs flex items-center justify-center ring-2 ring-white/25 shrink-0">ALL</span>
                <div>
                  <h3 class="text-base font-bold">All-Employee Tasks</h3>
                  <p class="text-xs text-white/80">Daily work and responsibilities of all employees</p>
                </div>
              </div>
              <div class="text-right">
                <div class="text-2xl font-bold">${empProg}%</div>
                <div class="text-[10px] uppercase tracking-wider text-white/80">Completion</div>
              </div>
            </div>
            <div class="p-4 space-y-3 flex-1 flex flex-col">
              <div class="grid grid-cols-4 gap-2">
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${empTotal}</div><div class="text-[10px] text-slate-500 uppercase">Total</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${empDone}</div><div class="text-[10px] text-slate-500 uppercase">Done</div></div>
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div class="text-base font-bold text-slate-900">${empInProg}</div><div class="text-[10px] text-slate-500 uppercase">Active</div></div>
                <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-100"><div class="text-base font-bold text-[#6b1426]">${empPending}</div><div class="text-[10px] text-[#6b1426] uppercase">Pending</div></div>
              </div>
              <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-slate-800" style="width:${empProg}%"></div></div>
              <div class="mt-auto pt-2.5 border-t border-slate-100 flex flex-wrap gap-2">
                <button type="button" data-open-md="allEmployees" class="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition">Open All-Employee Tasks →</button>
                <button type="button" id="coverCardAddTaskBtn" class="px-3.5 py-1.5 rounded-lg bg-[#6b1426] text-white text-xs font-semibold hover:bg-[#530f1d] shadow-sm transition">+ Add Daily Task</button>
              </div>
            </div>
          </div>
        </div>`;
      }

      if (state.adminPage === 'cover') {
        html += renderConnectedDailyTasksHTML(state.coverTaskExpanded);

        // Pending Approvals + Smart Insights (2-Column Vertical Separate Boxes on Complete Task Overview)
        const delayedList = scopedTasks.filter(t => t.status === 'Delayed');
        const below60High = scopedTasks.filter(t => t.priority === 'High' && t.progress < 60);
        html += `
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
            <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-base font-bold text-slate-900">Pending Approvals</h3>
                <span class="px-2.5 py-0.5 rounded-full bg-[#6b1426] text-white text-xs font-semibold">${pendingApprovals.length} awaiting MD sign-off</span>
              </div>
              ${pendingApprovals.length === 0 ? '<p class="text-xs text-emerald-700 py-4 text-center font-medium">All approvals cleared!</p>' : pendingApprovals.map(t => `
                <div class="p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 truncate">${escH(t.approval)}</div>
                    <div class="text-xs text-slate-500">${escH(t.dept)} · raised by ${escH(t.owner)} · <span class="font-semibold">${escH(t.md)}</span></div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <input type="text" data-app-note="${escH(t.id)}" value="${escH(t.approvalNote||'')}" placeholder="Note (optional)" class="rounded-lg border border-slate-300 px-2 py-1 text-xs w-28" />
                    <button type="button" data-approve="${escH(t.id)}" class="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800">Approve</button>
                    <button type="button" data-reject="${escH(t.id)}" class="px-2.5 py-1.5 rounded-lg border border-rose-300 text-[#6b1426] text-xs font-semibold hover:bg-rose-50">Reject</button>
                  </div>
                </div>`).join('')}
            </div>

            <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div><h3 class="text-base font-bold text-slate-900">Smart Insights</h3><p class="text-xs text-slate-500">Calculated live from today's tasks and KPI targets</p></div>
              ${md1Prog > md2Prog ? `<div class="px-3.5 py-2 rounded-xl bg-rose-50 text-[#6b1426] text-xs font-medium">ⓘ MD 2 is at ${md2Prog}% — ${md1Prog - md2Prog} points behind MD 1.</div>` : ''}
              ${delayedList.length ? `<div class="px-3.5 py-2 rounded-xl bg-[#6b1426] text-white text-xs font-semibold">ⓘ ${delayedList.length} task(s) delayed: ${escH(delayedList.map(x=>x.dept).join(', '))}.</div>` : ''}
              ${below60High.length ? `<div class="px-3.5 py-2 rounded-xl bg-rose-50 text-[#6b1426] text-xs font-medium">ⓘ ${below60High.length} high-priority task(s) below 60%: ${escH(below60High.map(x=>x.dept).join(', '))}.</div>` : ''}
              <div class="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-medium">✓ ${completed} of ${scopedTasks.length} key tasks closed (${scopedTasks.length ? Math.round(completed/scopedTasks.length*100) : 0}%). Overall progress ${Math.round(scopedTasks.reduce((a,b)=>a+b.progress,0)/(scopedTasks.length||1))}%.</div>
            </div>
          </div>
        `;
      } else {
        // MD 1 or MD 2 Dedicated View: Show ONLY that MD's tasks + approvals (no other sections)
        const mdLabel = state.adminPage === 'md1' ? 'MD 1 – Business & Growth Tasks' : 'MD 2 – Operations & Execution Tasks';
        html += `
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-bold text-slate-900">${mdLabel}</h3>
                <p class="text-xs text-slate-500">Showing ${scopedTasks.length} task(s) assigned to ${mdFilter}</p>
              </div>
              ${taskChips(scopedTasks, pendingApprovals.length)}
              <button type="button" id="openMdScopedTaskModalBtn" style="display:none" class="px-3.5 py-1.5 rounded-lg bg-[#6b1426] text-white text-xs font-semibold hover:bg-[#530f1d]">+ Add ${mdFilter} Task</button>
            </div>
            ${quickFormHTML('mdScopedQuickForm', 'mdScoped', 'Add ' + mdFilter + ' task...')}
            ${pageTableHTML(execRows(scopedTasks))}
          </div>

          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-base font-bold text-slate-900">${mdFilter} Pending Approvals</h3>
              <span class="px-2.5 py-0.5 rounded-full bg-[#6b1426] text-white text-xs font-semibold">${pendingApprovals.length} awaiting sign-off</span>
            </div>
            ${pendingApprovals.length === 0 ? '<p class="text-xs text-emerald-700 py-4 text-center font-medium">All approvals cleared!</p>' : pendingApprovals.map(t => `
              <div class="p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div class="min-w-0">
                  <div class="text-sm font-bold text-slate-900 truncate">${escH(t.approval)}</div>
                  <div class="text-xs text-slate-500">${escH(t.dept)} · raised by ${escH(t.owner)}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <input type="text" data-app-note="${escH(t.id)}" value="${escH(t.approvalNote||'')}" placeholder="Note (optional)" class="rounded-lg border border-slate-300 px-2 py-1 text-xs w-28" />
                  <button type="button" data-approve="${escH(t.id)}" class="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800">Approve</button>
                  <button type="button" data-reject="${escH(t.id)}" class="px-2.5 py-1.5 rounded-lg border border-rose-300 text-[#6b1426] text-xs font-semibold hover:bg-rose-50">Reject</button>
                </div>
              </div>`).join('')}
          </div>
        `;
      }

      container.innerHTML = html;

      // Bind executive & connected daily task interactions
      bindConnectedDailyTasks(container);
      const coverCardAddBtn = document.getElementById('coverCardAddTaskBtn');
      if (coverCardAddBtn) coverCardAddBtn.addEventListener('click', openAddModalHandler);
      const mdScopedQuickForm = document.getElementById('mdScopedQuickForm');
      if (mdScopedQuickForm) mdScopedQuickForm.addEventListener('submit', e => {
        e.preventDefault();
        const title = document.getElementById('mdScopedTitle').value.trim();
        if (!title) return;
        const isMd2 = state.adminPage === 'md2';
        const empPick = document.getElementById('mdScopedEmployee').value;
        const emp = empPick ? getEmployee(empPick) : { name: isMd2 ? 'MD 2' : 'MD 1', dept: isMd2 ? 'Operations' : 'Management' };
        const st = document.getElementById('mdScopedStatus').value;
        const nextId = Math.max(0, ...execData.deptTasks.map(t => Number(t.id) || 0)) + 1;
        execData.deptTasks.push({
          id: String(nextId), md: isMd2 ? 'MD 2' : 'MD 1', dept: emp.dept, resp: emp.dept, task: title, carried: '',
          owner: emp.name, due: nowTimeLabel(), dueMin: 960, priority: 'Medium', status: st,
          progress: st === 'Completed' ? 100 : (st === 'Pending' ? 0 : 25),
          approval: '', approvalAmount: '', approvalState: 'None', approvalNote: ''
        });
        saveExecData();
        renderAdminExecView();
        showToast(`${isMd2 ? 'MD 2' : 'MD 1'} task added`);
      });

      const mdScopedAddBtn = document.getElementById('openMdScopedTaskModalBtn');
      if (mdScopedAddBtn) mdScopedAddBtn.addEventListener('click', () => {
        document.getElementById('mdTaskMd').value = state.adminPage === 'md2' ? 'MD 2' : 'MD 1';
        populateMdTaskCategorySelect();
        document.getElementById('mdTaskModal').classList.remove('hidden');
        document.getElementById('mdTaskModal').classList.add('flex');
      });
      container.querySelectorAll('[data-open-md]').forEach(b => b.addEventListener('click', () => { state.adminPage = b.dataset.openMd; updateAdminSubNav(); renderAdminExecView(); }));

      container.querySelectorAll('[data-exec-cycle]').forEach(b => b.addEventListener('click', () => {
        const t = execData.deptTasks.find(x => x.id === b.dataset.execCycle);
        if (!t) return;
        const order = ['In Progress', 'Awaiting Approval', 'Delayed', 'Completed'];
        t.status = order[(order.indexOf(t.status) + 1) % order.length];
        if (t.status === 'Completed') t.progress = 100;
        saveExecData();
        renderAdminExecView();
      }));
      container.querySelectorAll('[data-approve]').forEach(b => b.addEventListener('click', () => {
        const t = execData.deptTasks.find(x => x.id === b.dataset.approve);
        if (!t) return;
        const noteEl = container.querySelector(`[data-app-note="${t.id}"]`);
        t.approvalNote = noteEl ? noteEl.value : '';
        t.approvalState = 'Approved';
        if (t.status === 'Awaiting Approval') { t.status = 'Completed'; t.progress = 100; }
        saveExecData();
        renderAdminExecView();
        showToast(`Approved: ${t.approval}`);
      }));
      container.querySelectorAll('[data-reject]').forEach(b => b.addEventListener('click', () => {
        const t = execData.deptTasks.find(x => x.id === b.dataset.reject);
        if (!t) return;
        const noteEl = container.querySelector(`[data-app-note="${t.id}"]`);
        t.approvalNote = noteEl ? noteEl.value : '';
        t.approvalState = 'Rejected';
        saveExecData();
        renderAdminExecView();
        showToast(`Rejected: ${t.approval}`);
      }));
      container.querySelectorAll('[data-kpi-edit]').forEach(b => b.addEventListener('click', () => {
        const idx = Number(b.dataset.kpiEdit);
        const k = execData.kpis[idx];
        document.getElementById('kpiEditIndex').value = idx;
        document.getElementById('kpiEditTitle').textContent = `${k.dept} — Update Actual`;
        document.getElementById('kpiEditMetricLabel').textContent = `${k.metric} (Target: ${k.target} ${k.unit})`;
        document.getElementById('kpiEditActualInput').value = k.actual;
        document.getElementById('kpiEditModal').classList.remove('hidden');
        document.getElementById('kpiEditModal').classList.add('flex');
      }));
    }
