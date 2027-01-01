    // Role & user listeners
    roleEmployeeBtn.addEventListener('click', () => setRole('employee'));
    roleAdminBtn.addEventListener('click', () => {
      if (state.role === 'admin' && hasSession('ADMIN')) return;
      promptAuth('admin', null, true, () => setRole('admin'));
    });
    loggedInEmployee.addEventListener('change', e => {
      const targetId = e.target.value;
      const prevId = state.loggedInEmployeeId;
      if (state.role === 'employee' && targetId !== prevId) {
        loggedInEmployee.value = prevId;
        promptAuth('employee', targetId, true, () => {
          state.loggedInEmployeeId = targetId;
          loggedInEmployee.value = targetId;
          savePref(EMP_PREF_KEY, targetId);
          applyRoleUI();
          renderAll();
          showToast(`Logged in as ${getEmployee(targetId).name}`);
        });
        return;
      }
      state.loggedInEmployeeId = targetId;
      savePref(EMP_PREF_KEY, state.loggedInEmployeeId);
      applyRoleUI();
      renderAll();
    });

    // Mode switchers (PC & Mobile)
    modeDashboardBtn.addEventListener('click', () => {
      if (state.role === 'admin') state.adminPage = 'allEmployees';
      setMode('dashboard');
    });
    modeSelfFillBtn.addEventListener('click', () => setMode('selfFill'));
    mobileDashBtn.addEventListener('click', () => {
      if (state.role === 'admin') state.adminPage = 'allEmployees';
      setMode('dashboard');
    });
    mobileSelfFillBtn.addEventListener('click', () => setMode('selfFill'));
    document.getElementById('sfViewInDashBtn').addEventListener('click', () => setMode('dashboard'));

    // Self-fill listeners
    sfEmployee.addEventListener('change', () => {
      const targetId = sfEmployee.value;
      const prevId = state.loggedInEmployeeId;
      if (state.role === 'employee' && targetId !== prevId) {
        sfEmployee.value = prevId;
        promptAuth('employee', targetId, true, () => {
          state.loggedInEmployeeId = targetId;
          sfEmployee.value = targetId;
          loggedInEmployee.value = targetId;
          savePref(EMP_PREF_KEY, targetId);
          applyRoleUI();
          renderSelfFillFeed();
          showToast(`Logged in as ${getEmployee(targetId).name}`);
        });
        return;
      }
      if (state.role === 'employee') {
        state.loggedInEmployeeId = targetId;
        savePref(EMP_PREF_KEY, state.loggedInEmployeeId);
      }
      renderSelfFillFeed();
    });
    sfDate.addEventListener('change', renderSelfFillFeed);

    document.getElementById('sfDepartment').addEventListener('change', e => {
      state.sfSelectedDept = e.target.value;
      const list = getCategoriesForDept(state.sfSelectedDept);
      state.sfSelectedCategory = list[0];
      renderSelfFillCategoryChips();
    });
    document.getElementById('sfCategorySelect').addEventListener('change', e => {
      state.sfSelectedCategory = e.target.value;
      renderSelfFillCategoryChips();
    });
    document.getElementById('editTaskDepartment').addEventListener('change', e => {
      populateCategorySelectForDept(document.getElementById('editTaskCategory'), e.target.value);
    });
    document.getElementById('mdTaskDept').addEventListener('change', e => {
      const deptName = e.target.value;
      const found = DEPT_TASK_CATEGORIES.find(d => d.dept === deptName);
      if (found) document.getElementById('mdTaskMd').value = found.md;
      populateMdTaskCategorySelect();
    });
    document.getElementById('mdTaskMd').addEventListener('change', () => {
      populateMdTaskCategorySelect();
    });

    sfForm.addEventListener('submit', e => {
      e.preventDefault();
      const desc = sfDesc.value.trim();
      if (!desc) return;
      sfDate.value = todayLocal();
      const newTask = {
        id: Date.now(),
        employeeId: sfEmployee.value,
        date: sfDate.value,
        category: 'General',
        status: sfStatus.value,
        description: desc,
        learning: document.getElementById('sfLearning').value.trim(),
        hours: parseFloat(sfHours.value) || 1.0
      };
      tasks.push(newTask);
      if (state.date) state.date = newTask.date;
      saveTasks();
      pushToSheet({ action: 'add', task: newTask });
      sfDesc.value = '';
      document.getElementById('sfLearning').value = '';
      renderAll();
      showToast('Task saved to dashboard!');
    });

    // Dashboard filter listeners
    employeeFilter.addEventListener('change', e => { state.employeeId = e.target.value; renderAll(); });
    dateFilter.addEventListener('change', e => { state.date = e.target.value; renderAll(); });
    statusFilter.addEventListener('change', e => { state.status = e.target.value; renderAll(); });
    categoryFilter.addEventListener('change', e => { state.category = e.target.value; renderAll(); });
    searchInput.addEventListener('input', e => { state.search = e.target.value; renderAll(); });

    resetFiltersBtn.addEventListener('click', () => {
      state.employeeId = state.role === 'employee' ? state.loggedInEmployeeId : 'ALL';
      state.date = todayLocal();
      state.status = 'ALL';
      state.category = 'ALL';
      state.search = '';
      employeeFilter.value = state.employeeId;
      dateFilter.value = state.date;
      statusFilter.value = 'ALL';
      categoryFilter.value = 'ALL';
      searchInput.value = '';
      renderAll();
    });

    resetSampleBtn.addEventListener('click', () => {
      if (!confirm('This shows SAMPLE (demo) tasks on this device in place of your real list, until the next sync. Continue?')) return;
      tasks = JSON.parse(JSON.stringify(defaultTasks));
      saveTasks();
      renderAll();
      showToast('Sample HR tasks restored');
    });

    tabCards.addEventListener('click', () => { state.activeTab = 'cards'; renderAll(); });
    tabMatrix.addEventListener('click', () => { state.activeTab = 'matrix'; renderAll(); });
    tabTable.addEventListener('click', () => { state.activeTab = 'table'; renderAll(); });

    function openAddModalHandler() {
      const newEmpSelect = document.getElementById('newTaskEmployee');
      if (state.role === 'employee') {
        newEmpSelect.value = state.loggedInEmployeeId;
        newEmpSelect.disabled = true;
      } else {
        newEmpSelect.disabled = false;
      }
      addTaskModal.classList.remove('hidden');
      addTaskModal.classList.add('flex');
    }
    document.getElementById('openAddModalBtn').addEventListener('click', openAddModalHandler);
    document.getElementById('mobileAddTaskBtn').addEventListener('click', openAddModalHandler);

    function closeModal() {
      addTaskModal.classList.add('hidden');
      addTaskModal.classList.remove('flex');
    }

    document.getElementById('closeAddModalBtn').addEventListener('click', closeModal);
    document.getElementById('cancelAddModalBtn').addEventListener('click', closeModal);

    addTaskForm.addEventListener('submit', e => {
      e.preventDefault();
      const newTask = {
        id: Date.now(),
        employeeId: document.getElementById('newTaskEmployee').value,
        date: todayLocal(),
        category: 'General',
        status: document.getElementById('newTaskStatus').value,
        description: document.getElementById('newTaskDesc').value.trim(),
        learning: document.getElementById('newTaskLearning').value.trim(),
        hours: 1.0
      };
      if (!newTask.description) return;
      tasks.push(newTask);
      if (state.date) state.date = newTask.date;
      saveTasks();
      pushToSheet({ action: 'add', task: newTask });
      addTaskForm.reset();
      closeModal();
      renderAll();
      showToast('New daily task added');
    });

    // Edit Modal listeners
    document.getElementById('closeEditModalBtn').addEventListener('click', closeEditModal);
    document.getElementById('cancelEditModalBtn').addEventListener('click', closeEditModal);

    editTaskForm.addEventListener('submit', e => {
      e.preventDefault();
      const idRaw = document.getElementById('editTaskId').value;
      const desc = document.getElementById('editTaskDesc').value.trim();
      const status = document.getElementById('editTaskStatus').value;
      if (!desc) return;
      if (editMode === 'exec') {
        const t = execData.deptTasks.find(x => String(x.id) === idRaw);
        if (!t) return;
        const empId = document.getElementById('editTaskEmployee').value;
        if (empId !== editInitialEmp) {
          const emp = empId ? getEmployee(empId) : null;
          t.owner = emp ? emp.name : t.md;
          t.dept = emp ? emp.dept : (t.md === 'MD 2' ? 'Operations' : 'Management');
          t.resp = t.dept;
        }
        t.task = desc;
        if (status !== t.status) {
          t.status = status;
          if (status === 'Completed') t.progress = 100;
          else if (status === 'Pending') t.progress = 0;
          else if (!t.progress || t.progress >= 100) t.progress = 25;
        }
        saveExecData();
      } else if (editMode === 'pmd') {
        const t = execData.personalMd2Tasks.find(x => String(x.id) === idRaw);
        if (!t) return;
        t.title = desc;
        t.status = status;
        saveExecData();
      } else {
        const task = tasks.find(t => String(t.id) === idRaw);
        if (!task) return;
        task.employeeId = document.getElementById('editTaskEmployee').value || task.employeeId;
        task.status = status;
        task.description = desc;
        task.learning = document.getElementById('editTaskLearning').value.trim();
        saveTasks();
        pushToSheet({ action: 'update', task });
      }
      closeEditModal();
      renderAll();
      showToast('Task updated');
    });

    document.getElementById('exportCsvBtn').addEventListener('click', () => {
      const filtered = getFilteredTasks();
      const header = ['Date', 'Employee', 'Department', 'Category', 'Task Description', 'Status', 'New Learning'];
      // Quote every cell (commas in names/departments) and stop Excel running text as a formula
      const cell = v => {
        const s = String(v == null ? '' : v);
        return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"';
      };
      const rows = filtered.map(t => {
        const emp = getEmployee(t.employeeId);
        return [t.date, emp.name, emp.dept, t.category, t.description, t.status, t.learning].map(cell).join(',');
      });
      // Leading BOM so Excel reads Hindi text correctly
      const csv = '\uFEFF' + [header.join(','), ...rows].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'employee_daily_tasks.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported filtered tasks to CSV');
    });
