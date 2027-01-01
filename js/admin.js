    // Manage Employees (Admin Only)
    const manageEmpModal = document.getElementById('manageEmpModal');
    const empMasterForm = document.getElementById('empMasterForm');
    const empMasterList = document.getElementById('empMasterList');
    const empFormTitle = document.getElementById('empFormTitle');
    const empFormModeId = document.getElementById('empFormModeId');
    const empIdInput = document.getElementById('empIdInput');
    const empNameInput = document.getElementById('empNameInput');
    const empPinInput = document.getElementById('empPinInput');
    const empRoleInput = document.getElementById('empRoleInput');
    const empDeptInput = document.getElementById('empDeptInput');
    const empManagerInput = document.getElementById('empManagerInput');
    const empFormCancelEditBtn = document.getElementById('empFormCancelEditBtn');

    function ensureOption(selectEl, val) {
      if (!selectEl || !val) return;
      const exists = [...selectEl.options].some(o => o.value === val);
      if (!exists) selectEl.appendChild(new Option(val, val));
    }

    const CUSTOM_EMP_OPTIONS_KEY = 'hr_custom_emp_options_v1';
    function loadCustomEmpOptions() {
      try {
        const raw = localStorage.getItem(CUSTOM_EMP_OPTIONS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            roles: Array.isArray(parsed.roles) ? parsed.roles : [],
            depts: Array.isArray(parsed.depts) ? parsed.depts : [],
            managers: Array.isArray(parsed.managers) ? parsed.managers : []
          };
        }
      } catch (e) {}
      return { roles: [], depts: [], managers: [] };
    }
    function saveCustomEmpOptions(obj) {
      try { localStorage.setItem(CUSTOM_EMP_OPTIONS_KEY, JSON.stringify(obj)); } catch (e) {}
    }

    const DEFAULT_EMP_ROLES = [
      'Employee', 'Managing Director', 'Director', 'General Manager', 'Plant Head',
      'Department Head', 'Project Manager', 'Manager', 'Assistant Manager', 'Team Lead',
      'Senior Executive', 'Executive', 'Sales Executive', 'Marketing Executive',
      'Design Engineer', 'Production Engineer', 'Quality Engineer', 'Site Engineer',
      'Purchase Executive', 'Accounts Executive', 'HR Executive', 'MIS Executive',
      'Dispatch Incharge', 'Store Keeper', 'Supervisor', 'Coordinator',
      'Operator / Technician', 'Intern'
    ];

    function populateEmpModalDropdowns() {
      const custom = loadCustomEmpOptions();

      // 1. Role / Designation dropdown
      const curRole = empRoleInput.value;
      empRoleInput.innerHTML = '';
      const allRoles = [...new Set([...DEFAULT_EMP_ROLES, ...custom.roles, ...employees.map(e => e.role).filter(Boolean)])];
      allRoles.forEach(r => empRoleInput.appendChild(new Option(r, r)));
      empRoleInput.appendChild(new Option('+ Add Custom Role...', '__ADD_NEW__'));
      if (curRole && curRole !== '__ADD_NEW__' && allRoles.includes(curRole)) empRoleInput.value = curRole;

      // 2. Departments dropdown (12 standard depts + additional + custom)
      const curDept = empDeptInput.value;
      empDeptInput.innerHTML = '';
      DEPT_TASK_CATEGORIES.forEach(d => empDeptInput.appendChild(new Option(`${d.id} · ${d.dept}`, d.dept)));
      const extraDepts = [...new Set(['Operations', 'Management', 'Store', 'Maintenance', 'Projects', 'Erection', 'Fabrication', 'Admin', ...custom.depts, ...employees.map(e => e.dept).filter(Boolean)])]
        .filter(d => !DEPT_TASK_CATEGORIES.some(x => x.dept === d));
      extraDepts.forEach(extra => empDeptInput.appendChild(new Option(extra, extra)));
      empDeptInput.appendChild(new Option('+ Add Custom Department...', '__ADD_NEW__'));
      if (curDept && curDept !== '__ADD_NEW__') empDeptInput.value = curDept;

      // Department filter dropdown
      const filterEl = document.getElementById('empMasterDeptFilter');
      if (filterEl) {
        const prev = filterEl.value || 'ALL';
        filterEl.innerHTML = '<option value="ALL">All Departments</option>';
        const allDepts = [...new Set([...DEPT_TASK_CATEGORIES.map(d => d.dept), ...extraDepts])];
        allDepts.forEach(d => filterEl.appendChild(new Option(d, d)));
        filterEl.value = [...filterEl.options].some(o => o.value === prev) ? prev : 'ALL';
      }

      // 3. Reporting Manager dropdown
      const curMgr = empManagerInput.value;
      empManagerInput.innerHTML = '';
      const mgrHeads = [...new Set(['MD', 'MD 1', 'MD 2', 'Plant Head', 'Project Head', 'HR Head', 'Accounts Head', 'Sales Head', 'Production Manager', 'Quality Head', ...custom.managers])];
      mgrHeads.forEach(m => empManagerInput.appendChild(new Option(m, m)));
      employees.forEach(e => empManagerInput.appendChild(new Option(`${e.name} (${e.id})`, e.name)));
      empManagerInput.appendChild(new Option('+ Add Custom Manager...', '__ADD_NEW__'));
      if (curMgr && curMgr !== '__ADD_NEW__') empManagerInput.value = curMgr;
    }

    function resetEmpForm() {
      populateEmpModalDropdowns();
      empMasterForm.reset();
      empFormModeId.value = '';
      empIdInput.disabled = false;
      empFormTitle.textContent = 'Add New Employee';
      empFormCancelEditBtn.classList.add('hidden');
      const maxNum = employees.reduce((m, e) => {
        const n = parseInt(String(e.id).replace(/\D/g, ''), 10);
        return isNaN(n) ? m : Math.max(m, n);
      }, 0);
      empIdInput.value = `EMP${String(maxNum + 1).padStart(3, '0')}`;
      empRoleInput.value = 'Employee';
      if (![...empDeptInput.options].some(o => o.value === 'General')) empDeptInput.add(new Option('General', 'General'));
      empDeptInput.value = 'General';
      empManagerInput.value = 'MD';
    }

    function renderEmpMasterList() {
      const q = (document.getElementById('empMasterSearch')?.value || '').trim().toLowerCase();
      const deptF = document.getElementById('empMasterDeptFilter')?.value || 'ALL';
      const filteredEmps = employees.filter(emp => {
        if (deptF !== 'ALL' && emp.dept !== deptF) return false;
        if (q && !emp.id.toLowerCase().includes(q) && !emp.name.toLowerCase().includes(q) && !emp.dept.toLowerCase().includes(q)) return false;
        return true;
      });

      const badge = document.getElementById('empMasterCountBadge');
      if (badge) badge.textContent = `${filteredEmps.length} of ${employees.length} Employees`;

      if (filteredEmps.length === 0) {
        empMasterList.innerHTML = `<div class="py-6 text-center text-xs text-slate-500 bg-white">No employees match your filter.</div>`;
        return;
      }

      empMasterList.innerHTML = `
        <table class="min-w-full divide-y divide-slate-200 text-xs">
          <thead class="bg-slate-900 text-white">
            <tr>
              <th class="px-3 py-2.5 text-left font-semibold uppercase">Emp ID</th>
              <th class="px-3 py-2.5 text-left font-semibold uppercase">Employee Name</th>
              <th class="px-3 py-2.5 text-center font-semibold uppercase">PIN</th>
              <th class="px-3 py-2.5 text-left font-semibold uppercase">Role / Designation</th>
              <th class="px-3 py-2.5 text-left font-semibold uppercase">Department</th>
              <th class="px-3 py-2.5 text-left font-semibold uppercase">Manager</th>
              <th class="px-3 py-2.5 text-right font-semibold uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 bg-white">
            ${filteredEmps.map(emp => `
              <tr class="hover:bg-rose-50/40 transition">
                <td class="px-3 py-2 font-mono font-bold text-[#6b1426] whitespace-nowrap">${escH(emp.id)}</td>
                <td class="px-3 py-2 font-semibold text-slate-900 whitespace-nowrap">${escH(emp.name)}</td>
                <td class="px-3 py-2 text-center text-slate-400">••••••</td>
                <td class="px-3 py-2 text-slate-700 whitespace-nowrap">${escH(emp.role)}</td>
                <td class="px-3 py-2 text-slate-700 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-[11px] font-medium">${escH(emp.dept)}</span></td>
                <td class="px-3 py-2 text-slate-600 whitespace-nowrap">${escH(emp.manager)}</td>
                <td class="px-3 py-2 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1.5">
                    <button type="button" data-edit-emp="${escH(emp.id)}" class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100">Edit</button>
                    <button type="button" data-del-emp="${escH(emp.id)}" class="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50/50 text-xs font-semibold text-rose-700 hover:bg-rose-100">Remove</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      empMasterList.querySelectorAll('[data-edit-emp]').forEach(btn => {
        btn.addEventListener('click', () => {
          const emp = employees.find(e => e.id === btn.dataset.editEmp);
          if (!emp) return;
          populateEmpModalDropdowns();
          empFormModeId.value = emp.id;
          empIdInput.value = emp.id;
          empIdInput.disabled = true;
          empNameInput.value = emp.name;
          empPinInput.value = '';
          ensureOption(empRoleInput, emp.role);
          empRoleInput.value = emp.role;
          ensureOption(empDeptInput, emp.dept);
          empDeptInput.value = emp.dept;
          ensureOption(empManagerInput, emp.manager);
          empManagerInput.value = emp.manager;
          empFormTitle.textContent = `Edit Employee: ${emp.name}`;
          empFormCancelEditBtn.classList.remove('hidden');
        });
      });

      empMasterList.querySelectorAll('[data-del-emp]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (employees.length <= 1) {
            showToast('Keep at least 1 employee');
            return;
          }
          employees = employees.filter(e => e.id !== btn.dataset.delEmp);
          saveEmployeesLocal();
          populateEmployeeDropdowns();
          populateEmpModalDropdowns();
          renderEmpMasterList();
          renderAll();
          pushToSheet({ action: 'saveEmployees', employees });
          showToast('Employee removed');
        });
      });
    }

    function openManageEmpModal() {
      resetEmpForm();
      renderEmpMasterList();
      manageEmpModal.classList.remove('hidden');
      manageEmpModal.classList.add('flex');
    }

    function closeManageEmpModal() {
      manageEmpModal.classList.add('hidden');
      manageEmpModal.classList.remove('flex');
    }

    document.getElementById('openManageEmpBtn').addEventListener('click', openManageEmpModal);
    document.getElementById('closeManageEmpBtn').addEventListener('click', closeManageEmpModal);
    document.getElementById('doneManageEmpBtn').addEventListener('click', closeManageEmpModal);
    empFormCancelEditBtn.addEventListener('click', resetEmpForm);
    document.getElementById('empMasterSearch').addEventListener('input', renderEmpMasterList);
    document.getElementById('empMasterDeptFilter').addEventListener('change', renderEmpMasterList);

    function wireCustomDropdownAdder(selectEl, boxId, inputId, saveBtnId, cancelBtnId, customKey) {
      const box = document.getElementById(boxId);
      const inp = document.getElementById(inputId);
      const saveBtn = document.getElementById(saveBtnId);
      const cancelBtn = document.getElementById(cancelBtnId);
      if (!selectEl || !box || !inp || !saveBtn || !cancelBtn) return;

      let prevVal = selectEl.value;
      selectEl.addEventListener('change', () => {
        if (selectEl.value === '__ADD_NEW__') {
          box.classList.remove('hidden');
          inp.value = '';
          inp.focus();
        } else {
          prevVal = selectEl.value;
          box.classList.add('hidden');
        }
      });
      const commitCustom = () => {
        const val = inp.value.trim();
        if (!val) return;
        const custom = loadCustomEmpOptions();
        if (!custom[customKey].includes(val)) {
          custom[customKey].push(val);
          saveCustomEmpOptions(custom);
        }
        populateEmpModalDropdowns();
        ensureOption(selectEl, val);
        selectEl.value = val;
        prevVal = val;
        box.classList.add('hidden');
        showToast(`Added "${val}" to dropdown`);
      };
      saveBtn.addEventListener('click', commitCustom);
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); commitCustom(); }
      });
      cancelBtn.addEventListener('click', () => {
        box.classList.add('hidden');
        if (selectEl.value === '__ADD_NEW__') selectEl.value = prevVal || selectEl.options[0]?.value || '';
      });
    }

    wireCustomDropdownAdder(empRoleInput, 'empRoleAddBox', 'empRoleCustomInput', 'empRoleCustomSaveBtn', 'empRoleCustomCancelBtn', 'roles');
    wireCustomDropdownAdder(empDeptInput, 'empDeptAddBox', 'empDeptCustomInput', 'empDeptCustomSaveBtn', 'empDeptCustomCancelBtn', 'depts');
    wireCustomDropdownAdder(empManagerInput, 'empManagerAddBox', 'empManagerCustomInput', 'empManagerCustomSaveBtn', 'empManagerCustomCancelBtn', 'managers');

    empMasterForm.addEventListener('submit', e => {
      e.preventDefault();
      const editId = empFormModeId.value;
      const id = empIdInput.value.trim().toUpperCase();
      const name = empNameInput.value.trim();
      const pin = empPinInput.value.trim().toUpperCase();
      const role = empRoleInput.value.trim();
      const dept = empDeptInput.value.trim();
      const manager = empManagerInput.value.trim();
      if (role === '__ADD_NEW__' || dept === '__ADD_NEW__' || manager === '__ADD_NEW__') {
        showToast('Please enter and click Add for your custom dropdown value');
        return;
      }
      if (!id || !name || (pin && !/^\d{6}$/.test(pin)) || (!editId && !pin)) {
        showToast('Enter ID, Name and a 6-digit PIN');
        return;
      }
      if (editId) {
        const emp = employees.find(x => x.id === editId);
        if (emp) {
          emp.name = name;
          emp.role = role;
          emp.dept = dept;
          emp.manager = manager;
        }
        showToast(`Updated ${name}`);
      } else {
        if (employees.some(x => x.id === id)) {
          showToast('Employee ID already exists');
          return;
        }
        const color = empColors[employees.length % empColors.length];
        employees.push({ id, name, role, dept, manager, color });
        showToast(`Added ${name} (${id})`);
      }
      saveEmployeesLocal();
      populateEmployeeDropdowns();
      resetEmpForm();
      renderEmpMasterList();
      renderAll();
      pushToSheet({ action: 'saveEmployees', employees: employees.map(({ pin: _p, ...x }) => x) }).then(ok => {
        if (ok && pin) pushToSheet({ action: 'setSecrets', pins: { [id]: pin } });
      });
    });

    // Admin Sub-Nav & Executive Modals
    document.querySelectorAll('[data-admin-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.adminPage = btn.dataset.adminPage;
        updateAdminSubNav();
        renderAdminExecView();
      });
    });

    document.getElementById('closeMdTaskModalBtn').addEventListener('click', () => document.getElementById('mdTaskModal').classList.add('hidden'));
    document.getElementById('cancelMdTaskModalBtn').addEventListener('click', () => document.getElementById('mdTaskModal').classList.add('hidden'));
    document.getElementById('mdTaskForm').addEventListener('submit', e => {
      e.preventDefault();
      const nextId = String(execData.deptTasks.length + 1).padStart(2, '0');
      execData.deptTasks.push({
        id: nextId,
        md: document.getElementById('mdTaskMd').value,
        dept: document.getElementById('mdTaskDept').value.trim(),
        resp: document.getElementById('mdTaskCategory').value || 'Department daily operations',
        task: document.getElementById('mdTaskTitle').value.trim(),
        carried: '',
        owner: document.getElementById('mdTaskOwner').value.trim(),
        due: document.getElementById('mdTaskDue').value.trim(),
        dueMin: 900,
        priority: document.getElementById('mdTaskPriority').value,
        status: 'In Progress',
        progress: 25,
        approval: '',
        approvalAmount: '',
        approvalState: 'None',
        approvalNote: ''
      });
      saveExecData();
      document.getElementById('mdTaskForm').reset();
      document.getElementById('mdTaskModal').classList.add('hidden');
      renderAdminExecView();
      showToast('Department task added');
    });

    document.getElementById('closeKpiEditBtn').addEventListener('click', () => document.getElementById('kpiEditModal').classList.add('hidden'));
    document.getElementById('cancelKpiEditBtn').addEventListener('click', () => document.getElementById('kpiEditModal').classList.add('hidden'));
    document.getElementById('kpiEditForm').addEventListener('submit', e => {
      e.preventDefault();
      const idx = Number(document.getElementById('kpiEditIndex').value);
      const val = parseFloat(document.getElementById('kpiEditActualInput').value);
      if (!isNaN(val) && execData.kpis[idx]) {
        execData.kpis[idx].actual = val;
        saveExecData();
        renderAdminExecView();
        showToast('KPI actual updated');
      }
      document.getElementById('kpiEditModal').classList.add('hidden');
    });
