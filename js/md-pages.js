    function renderPersonalMd2(container) {
      const md2Approvals = execData.deptTasks.filter(t => t.md === 'MD 2' && t.approvalState === 'Pending');
      const done = execData.personalMd2Tasks.filter(t => t.status === 'Completed').length;
      container.innerHTML = `
        <div class="bg-slate-800 text-white p-4 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Personal (MD-2) — Home &amp; Personal</h2>
            <p class="text-xs text-white/80">Your personal daily schedule, priority tasks, and MD-2 sign-offs (${done}/${execData.personalMd2Tasks.length} Done)</p>
          </div>
          <span class="px-3 py-1 rounded-lg bg-white/15 text-xs font-semibold">MD-2 Private View</span>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div class="lg:col-span-7 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div><h3 class="text-base font-bold text-slate-900">Personal (MD-2) Daily Tasks</h3><p class="text-xs text-slate-500">Showing ${execData.personalMd2Tasks.length} task(s)</p></div>
              ${taskChips(execData.personalMd2Tasks, md2Approvals.length)}
            </div>
            <form id="personalMd2Form" class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
              <div class="relative sm:col-span-8"><textarea id="pMd2Title" rows="3" placeholder="Task work description (mic ya type)..." class="${QF_DESC}" required></textarea>${voiceBtnsHTML('pMd2Title')}</div>
              <select id="pMd2Status" class="sm:col-span-3 ${QF_FIELD}"><option value="Pending">Pending</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select>
              <button type="submit" class="sm:col-span-1 px-3 py-2.5 min-h-[44px] rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-700">+ Add</button>
            </form>
            ${pageTableHTML(execData.personalMd2Tasks.map((t, i) => ({
              sr: String(i + 1).padStart(2, '0'), who: 'MD 2', task: t.title, due: t.time, priority: t.priority || 'Medium', progress: progressOf(t.status),
              status: `<button type="button" data-pmd2-cycle="${escH(t.id)}" class="px-2 py-0.5 rounded-full font-semibold border cursor-pointer ${statusBadgeClasses(t.status)}">${escH(t.status)}</button>`,
              actions: iconBtn(`data-pmd2-edit="${escH(t.id)}"`, 'Edit task', 'border-slate-200 text-slate-600 hover:bg-slate-100', ICON_EDIT)
            })))}
          </div>
          <div class="lg:col-span-5 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-bold text-slate-900">MD-2 Pending Approvals</h3>
              <span class="px-2 py-0.5 rounded-full bg-[#6b1426] text-white text-xs font-semibold">${md2Approvals.length}</span>
            </div>
            ${md2Approvals.length === 0 ? '<p class="text-xs text-emerald-700 py-4 text-center font-medium">No pending MD-2 approvals!</p>' : md2Approvals.map(t => `
              <div class="p-3 rounded-xl border border-slate-200 space-y-2">
                <div class="text-xs font-bold text-slate-900">${escH(t.approval)}</div>
                <div class="text-[11px] text-slate-500">${escH(t.dept)} · ${escH(t.owner)}</div>
                <div class="flex items-center gap-2">
                  <button type="button" data-pmd2-approve="${escH(t.id)}" class="px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-semibold">Approve</button>
                  <button type="button" data-pmd2-reject="${escH(t.id)}" class="px-3 py-1 rounded-lg border border-rose-300 text-[#6b1426] text-xs font-semibold">Reject</button>
                </div>
              </div>`).join('')}
          </div>
        </div>
      `;

      document.getElementById('personalMd2Form').addEventListener('submit', e => {
        e.preventDefault();
        const title = document.getElementById('pMd2Title').value.trim();
        if (!title) return;
        execData.personalMd2Tasks.push({ id: Date.now(), time: nowTimeLabel(), category: 'Personal', title, status: document.getElementById('pMd2Status').value, priority: 'Medium' });
        saveExecData();
        renderPersonalMd2(container);
      });
      container.querySelectorAll('[data-pmd2-cycle]').forEach(b => b.addEventListener('click', () => {
        const t = execData.personalMd2Tasks.find(x => x.id === Number(b.dataset.pmd2Cycle));
        if (!t) return;
        const order = ['Pending', 'In Progress', 'Completed'];
        t.status = order[(order.indexOf(t.status) + 1) % order.length];
        saveExecData();
        renderPersonalMd2(container);
      }));
      container.querySelectorAll('[data-pmd2-del]').forEach(b => b.addEventListener('click', () => {
        execData.personalMd2Tasks = execData.personalMd2Tasks.filter(x => x.id !== Number(b.dataset.pmd2Del));
        saveExecData();
        renderPersonalMd2(container);
      }));
      container.querySelectorAll('[data-pmd2-approve]').forEach(b => b.addEventListener('click', () => {
        const t = execData.deptTasks.find(x => x.id === b.dataset.pmd2Approve);
        if (t) { t.approvalState = 'Approved'; saveExecData(); renderPersonalMd2(container); showToast('Approved!'); }
      }));
      container.querySelectorAll('[data-pmd2-reject]').forEach(b => b.addEventListener('click', () => {
        const t = execData.deptTasks.find(x => x.id === b.dataset.pmd2Reject);
        if (t) { t.approvalState = 'Rejected'; saveExecData(); renderPersonalMd2(container); showToast('Rejected!'); }
      }));
    }

    let dayMark = '';
    function renderAll() {
      // if the app stays open past midnight, a list showing "today" moves to the new day
      const day = todayLocal();
      if (dayMark && day !== dayMark && state.date === dayMark) state.date = day;
      dayMark = day;
      dateFilter.value = state.date;
      renderSelfFillCategoryChips();
      renderSelfFillFeed();
      updateAdminSubNav();
      renderAdminExecView();

      const filtered = getFilteredTasks();
      renderQuickDateChips();
      renderKpis(filtered);
      updateTabs();
      if (state.activeTab === 'cards') renderCardsView(filtered);
      else if (state.activeTab === 'matrix') renderMatrixView(filtered);
      else renderTableView(filtered);
      renderChart(filtered);
      renderEmployeeAnalysis(filtered);
    }

    function renderEmployeeAnalysis(filtered) {
      const tbody = document.getElementById('employeeAnalysisBody');
      const badge = document.getElementById('empAnalysisBadge');
      if (!tbody) return;
      const scopedEmps = state.role === 'employee'
        ? employees.filter(e => e.id === state.loggedInEmployeeId)
        : employees;
      if (badge) badge.textContent = `${scopedEmps.length} Employee${scopedEmps.length === 1 ? '' : 's'}`;

      tbody.innerHTML = scopedEmps.map(emp => {
        const empTasks = filtered.filter(t => t.employeeId === emp.id);
        const total = empTasks.length;
        const done = empTasks.filter(t => t.status === 'Completed').length;
        const inProg = empTasks.filter(t => t.status === 'In Progress').length;
        const pend = empTasks.filter(t => t.status === 'Pending').length;
        const hrs = empTasks.reduce((s, x) => s + (Number(x.hours) || 0), 0);
        const pct = total ? Math.round((done / total) * 100) : 0;
        return `
          <tr data-emp-row="${escH(emp.id)}" class="hover:bg-rose-50/40 cursor-pointer transition">
            <td class="px-3 py-2 font-mono font-bold text-[#6b1426] whitespace-nowrap">${escH(emp.id)}</td>
            <td class="px-3 py-2 font-semibold text-slate-900 whitespace-nowrap">${escH(emp.name)}</td>
            <td class="px-3 py-2 text-slate-600 whitespace-nowrap">${escH(emp.dept)}</td>
            <td class="px-3 py-2 text-center font-bold text-slate-900 tabular-nums">${total}</td>
            <td class="px-3 py-2 text-center font-semibold text-emerald-700 tabular-nums">${done}</td>
            <td class="px-3 py-2 text-center font-semibold text-amber-700 tabular-nums">${inProg}</td>
            <td class="px-3 py-2 text-center font-semibold text-rose-700 tabular-nums">${pend}</td>
            <td class="px-3 py-2 text-center font-semibold text-slate-700 tabular-nums">${hrs.toFixed(1)}h</td>
            <td class="px-3 py-2 whitespace-nowrap">
              <div class="flex items-center gap-2">
                <div class="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${pct >= 70 ? 'bg-emerald-600' : 'bg-[#6b1426]'}" style="width:${pct}%"></div></div>
                <span class="font-semibold tabular-nums">${pct}%</span>
              </div>
            </td>
          </tr>`;
      }).join('');

      if (state.role === 'admin') {
        tbody.querySelectorAll('[data-emp-row]').forEach(tr => {
          tr.addEventListener('click', () => {
            state.employeeId = state.employeeId === tr.dataset.empRow ? 'ALL' : tr.dataset.empRow;
            employeeFilter.value = state.employeeId;
            renderAll();
          });
        });
      }
    }
