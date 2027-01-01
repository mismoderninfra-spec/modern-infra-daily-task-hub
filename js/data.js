    const escH = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    const STORAGE_KEY = 'hr_daily_tasks_v2';
    const API_URL_KEY = 'hr_sheet_api_url_v2'; // v2: old saved URLs on every device are ignored

    const GOOGLE_SHEET_URL = 'https://docs.google.com/spreadsheets/d/17uXWHeD8H_lV2rmc0-tDFtOj_m4rneXT_ZNTy89bUcY/edit?gid=0#gid=0';
    const APPS_SCRIPT_PROJECT_URL = 'https://script.google.com/u/0/home/projects/16Dia3ZSVCpOeYHno14XjWyr_Z_Bih-4WlLgHxDr8VqXIBT7xLR2_Z_oz/edit';
    const GOOGLE_SITE_EMBED_URL = 'https://modern-infra-daily-task-hub.vercel.app/';

    const EMP_PREF_KEY = 'hr_last_employee_v1';
    const ROLE_PREF_KEY = 'hr_role_pref_v1';

    const AUTH_SESSION_KEY = 'hr_auth_session_v1';
    const PASSWORDS_KEY = 'hr_passwords_v1';
    const EMPLOYEES_KEY = 'hr_employees_v2';
    const defaultEmployees = [
      { id: 'EMP001', name: 'Kunwar Pal Singh', role: 'Employee', dept: 'Operations', manager: 'MD', color: 'bg-blue-600' },
      { id: 'EMP002', name: 'Vikash Sexena', role: 'Employee', dept: 'Operations', manager: 'MD', color: 'bg-indigo-600' },
      { id: 'EMP005', name: 'Banti Kumar', role: 'Employee', dept: 'Production', manager: 'MD', color: 'bg-emerald-600' },
      { id: 'EMP006', name: 'Sanjay Thory', role: 'Employee', dept: 'Sales', manager: 'MD', color: 'bg-amber-600' },
      { id: 'EMP007', name: 'Vikash Sharma', role: 'Employee', dept: 'Design', manager: 'MD', color: 'bg-rose-600' },
      { id: 'EMP008', name: 'Om Prakash Bairwa', role: 'Employee', dept: 'Quality', manager: 'MD', color: 'bg-violet-600' },
      { id: 'EMP010', name: 'Dinesh Kumar', role: 'Employee', dept: 'Purchase', manager: 'MD', color: 'bg-cyan-600' },
      { id: 'EMP011', name: 'Manisha Prajapat', role: 'Employee', dept: 'Human Resource (HR)', manager: 'MD', color: 'bg-blue-600' },
      { id: 'EMP012', name: 'Anand Pandey', role: 'Employee', dept: 'Accounts', manager: 'MD', color: 'bg-indigo-600' },
      { id: 'EMP013', name: 'Vishnu Malakar', role: 'Employee', dept: 'Dispatch', manager: 'MD', color: 'bg-emerald-600' },
      { id: 'EMP017', name: 'Manvi Bakoliya', role: 'Employee', dept: 'Digital Marketing', manager: 'MD', color: 'bg-amber-600' },
      { id: 'EMP018', name: 'Ram Kumar', role: 'Employee', dept: 'Site Installation', manager: 'MD', color: 'bg-rose-600' },
      { id: 'EMP019', name: 'Pushpendra Kumawat', role: 'Employee', dept: 'Production', manager: 'MD', color: 'bg-violet-600' },
      { id: 'EMP020', name: 'Tejpal', role: 'Employee', dept: 'Plant Admin', manager: 'MD', color: 'bg-cyan-600' },
      { id: 'EMP022', name: 'Devendra Singh Panwar', role: 'Employee', dept: 'MIS & IT', manager: 'MD', color: 'bg-blue-600' },
      { id: 'EMP023', name: 'Kunjabhihari', role: 'Employee', dept: 'Site Installation', manager: 'MD', color: 'bg-indigo-600' },
      { id: 'EMP024', name: 'Bhumika', role: 'Employee', dept: 'Human Resource (HR)', manager: 'MD', color: 'bg-emerald-600' }
    ];
    const empColors = ['bg-blue-600', 'bg-indigo-600', 'bg-emerald-600', 'bg-amber-600', 'bg-rose-600', 'bg-violet-600', 'bg-cyan-600'];
    function loadEmployees() {
      try {
        const raw = localStorage.getItem(EMPLOYEES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Older versions of the site cached login codes here: remove them.
            const clean = parsed.map(({ pin, ...e }) => e);
            localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(clean));
            return clean;
          }
        }
      } catch (e) {}
      return JSON.parse(JSON.stringify(defaultEmployees));
    }
    function saveEmployeesLocal() {
      try {
        localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees.map(({ pin, ...e }) => e)));
      } catch (e) {}
    }
    let employees = loadEmployees();

    let DEPT_TASK_CATEGORIES = [
      { id: '01', dept: 'Sales', md: 'MD 1', categories: ['Lead Generation', 'Client Follow-up', 'Customer Meeting', 'Project Enquiry', 'Quotation Preparation', 'Cost Estimation', 'Order Booking', 'Sales Target & Review', 'Customer Relationship', 'Sales Reporting', 'Other'] },
      { id: '02', dept: 'Digital Marketing', md: 'MD 1', categories: ['Social Media Management', 'Content Creation', 'Graphic Designing', 'Video Editing', 'Website Management', 'SEO Optimization', 'Digital Advertisement', 'Lead Generation', 'Campaign Management', 'Marketing Analytics', 'Other'] },
      { id: '03', dept: 'Design', md: 'MD 1', categories: ['Project Drawing', '2D Drawing', '3D Designing', 'Structural Design', 'BOQ Preparation', 'BOM Preparation', 'Technical Calculation', 'Drawing Revision', 'Drawing Approval', 'Design Coordination', 'Other'] },
      { id: '04', dept: 'Purchase', md: 'MD 1', categories: ['Purchase Requisition', 'Vendor Management', 'RFQ & Quotation', 'Quotation Comparison', 'Purchase Order', 'Material Procurement', 'Material Follow-up', 'Rate Negotiation', 'Purchase Documentation', 'Purchase Reporting', 'Other'] },
      { id: '05', dept: 'Accounts', md: 'MD 1', categories: ['Sales Billing', 'Purchase Billing', 'Payment Processing', 'Outstanding Follow-up', 'Receivable Management', 'Payable Management', 'GST & Taxation', 'Bank Reconciliation', 'Expense Management', 'Financial Reporting', 'Other'] },
      { id: '06', dept: 'Production', md: 'MD 2', categories: ['Production Planning', 'Material Availability', 'Cutting', 'Drilling', 'Welding', 'Grinding', 'Fabrication', 'Assembly', 'Production Monitoring', 'Production Reporting', 'Other'] },
      { id: '07', dept: 'Quality', md: 'MD 2', categories: ['Raw Material Inspection', 'Material Quality Checking', 'Cutting Inspection', 'Welding Inspection', 'Dimension Checking', 'Quality Testing', 'Defect Identification', 'NCR Management', 'Final Inspection', 'Quality Reporting', 'Other'] },
      { id: '08', dept: 'Dispatch', md: 'MD 2', categories: ['Dispatch Planning', 'Material Verification', 'Packing', 'Loading', 'Dispatch Documentation', 'Invoice & E-Way Bill', 'Transportation Arrangement', 'Vehicle Management', 'Delivery Tracking', 'Dispatch Reporting', 'Other'] },
      { id: '09', dept: 'Site Installation', md: 'MD 2', categories: ['Site Planning', 'Site Readiness', 'Material Verification', 'Labour Management', 'Erection Work', 'Equipment Management', 'Safety Inspection', 'Site Progress Monitoring', 'Client Coordination', 'Site Completion Report', 'Other'] },
      { id: '10', dept: 'MIS & IT', md: 'MD 2', categories: ['Daily MIS Reporting', 'Data Entry & Updating', 'Data Analysis', 'Dashboard Management', 'Google Sheets Automation', 'Google Apps Script', 'ERP Management', 'FMS Monitoring', 'IT Support', 'System Improvement', 'Documentation & Backup', 'Management Reporting', 'Other'] },
      { id: '11', dept: 'Human Resource (HR)', md: 'MD 1', categories: ['Recruitment', 'Employee Onboarding', 'Attendance Management', 'Leave Management', 'Payroll Coordination', 'Employee Records', 'Employee Training', 'Performance Management', 'Employee Engagement', 'HR Documentation', 'Employee Grievance', 'Other'] },
      { id: '12', dept: 'Plant Admin', md: 'MD 2', categories: ['Plant Administration', 'Gate Entry Management', 'Visitor Management', 'Security Management', 'Housekeeping', 'Canteen Management', 'Vehicle Management', 'Fixed Asset Management', 'Maintenance Coordination', 'Labour Attendance', 'Safety & Compliance Coordination', 'Stationery Management', 'Plant Facility Management', 'Other'] }
    ];

    let MAIN_CATEGORY_OVERVIEW = [
      { id: '01', name: 'MD 1 – Business & Growth', page: 'md1', purpose: 'Business strategy, growth, sales and management', categories: ['Business Planning & Strategy', 'Business Development', 'Sales & Marketing Review', 'New Business Opportunities', 'Client & Customer Meetings', 'Project Acquisition', 'Financial Planning', 'Business Performance Review', 'Important Approvals & Decisions', 'Management Meetings', 'Growth & Expansion', 'Other'] },
      { id: '02', name: 'MD 2 – Operations & Execution', page: 'md2', purpose: 'Operations, production, projects and execution', categories: ['Overall Operations Monitoring', 'Department-wise Review', 'Production Monitoring', 'Purchase & Procurement Review', 'Quality Monitoring', 'Dispatch Monitoring', 'Site Installation & Erection', 'Project Progress Review', 'Employee & Team Coordination', 'Vendor Coordination', 'Problem Solving', 'Other'] },
      { id: '03', name: 'Personal (MD-2)', page: 'personalMd2', purpose: "MD-2's individual and personal tasks", categories: ['Personal Meetings', 'Personal Calls', 'Personal Visits', 'Banking & Finance', 'Documentation', 'Travel & Planning', 'Personal Follow-up', 'Learning & Development', 'Personal Routine', 'Other'] },
      { id: '04', name: 'All-Employee Tasks', page: 'allEmployees', purpose: 'Daily work and responsibilities of all employees', categories: [] }
    ];

    const LEGACY_CATEGORIES = ['Meetings & Mail', 'HR DRM', 'BGV', 'FNF & Exit', 'Payroll & ESIC', 'Leave & Timesheet', 'Recruitment & Branding'];
    const categories = [...new Set([...MAIN_CATEGORY_OVERVIEW.flatMap(m => m.categories), ...DEPT_TASK_CATEGORIES.flatMap(d => d.categories), ...LEGACY_CATEGORIES])];

    function getCategoriesForDept(deptName) {
      const mainFound = MAIN_CATEGORY_OVERVIEW.find(m => m.name.toLowerCase() === String(deptName || '').toLowerCase());
      if (mainFound && mainFound.categories.length) return mainFound.categories;
      const found = DEPT_TASK_CATEGORIES.find(d => d.dept.toLowerCase() === String(deptName || '').toLowerCase());
      return found ? found.categories : DEPT_TASK_CATEGORIES[0].categories;
    }

    function inferDeptForCategory(catName, fallbackDept = 'Sales') {
      const found = DEPT_TASK_CATEGORIES.find(d => d.categories.includes(catName));
      if (found) return found.dept;
      const mainFound = MAIN_CATEGORY_OVERVIEW.find(m => m.categories.includes(catName));
      if (mainFound) return mainFound.name;
      const fb = DEPT_TASK_CATEGORIES.find(d => d.dept.toLowerCase() === String(fallbackDept || '').toLowerCase());
      return fb ? fb.dept : DEPT_TASK_CATEGORIES[0].dept;
    }

    function populateDeptSelect(selectEl, selectedDept = 'Sales', includeMainGroups = true) {
      if (!selectEl) return;
      selectEl.innerHTML = '';
      const deptOg = document.createElement('optgroup');
      deptOg.label = 'Departments (01–12)';
      DEPT_TASK_CATEGORIES.forEach(d => {
        deptOg.appendChild(new Option(`${d.id} · ${d.dept}`, d.dept));
      });
      selectEl.appendChild(deptOg);

      if (includeMainGroups) {
        const mainOg = document.createElement('optgroup');
        mainOg.label = 'Main Categories (MD & Personal)';
        MAIN_CATEGORY_OVERVIEW.filter(m => m.categories.length).forEach(m => {
          mainOg.appendChild(new Option(`${m.id} · ${m.name}`, m.name));
        });
        selectEl.appendChild(mainOg);
      }

      if (DEPT_TASK_CATEGORIES.some(d => d.dept === selectedDept) || MAIN_CATEGORY_OVERVIEW.some(m => m.name === selectedDept)) {
        selectEl.value = selectedDept;
      }
    }

    function populateCategorySelectForDept(selectEl, deptName, selectedCat = null) {
      if (!selectEl) return;
      const list = getCategoriesForDept(deptName);
      selectEl.innerHTML = '';
      list.forEach(cat => selectEl.appendChild(new Option(cat, cat)));
      if (selectedCat && !list.includes(selectedCat)) {
        selectEl.appendChild(new Option(selectedCat, selectedCat));
      }
      if (selectedCat) selectEl.value = selectedCat;
      else if (list.length) selectEl.value = list[0];
    }

    function populateMdTaskCategorySelect() {
      const mdVal = document.getElementById('mdTaskMd').value;
      const deptVal = document.getElementById('mdTaskDept').value;
      const sel = document.getElementById('mdTaskCategory');
      if (!sel) return;
      sel.innerHTML = '';
      const mainObj = MAIN_CATEGORY_OVERVIEW.find(m => (mdVal === 'MD 1' ? m.id === '01' : m.id === '02'));
      if (mainObj) {
        const ogMain = document.createElement('optgroup');
        ogMain.label = mainObj.name;
        mainObj.categories.forEach(c => ogMain.appendChild(new Option(c, c)));
        sel.appendChild(ogMain);
      }
      const ogDept = document.createElement('optgroup');
      ogDept.label = `Department: ${deptVal}`;
      getCategoriesForDept(deptVal).forEach(c => ogDept.appendChild(new Option(c, c)));
      sel.appendChild(ogDept);
    }

    const defaultTasks = [
      { id: 1, date: '2026-12-10', employeeId: 'EMP001', category: 'Production Monitoring', description: 'Shop-floor fabrication & daily tonnage review', status: 'Completed', hours: 2.0 },
      { id: 2, date: '2026-12-10', employeeId: 'EMP002', category: 'Project Progress Review', description: 'Alwar PEB project milestone coordination', status: 'In Progress', hours: 2.5 },
      { id: 3, date: '2026-12-10', employeeId: 'EMP005', category: 'Fabrication', description: 'Cutting & welding of Lot 12 columns', status: 'Completed', hours: 4.0 },
      { id: 4, date: '2026-12-10', employeeId: 'EMP006', category: 'Order Booking', description: 'Client follow-up for 420 MT warehouse enquiry', status: 'In Progress', hours: 2.0 },
      { id: 5, date: '2026-12-10', employeeId: 'EMP007', category: 'Structural Design', description: 'Issued GA drawings for Jodhpur cold storage', status: 'Completed', hours: 3.0 },
      { id: 6, date: '2026-12-10', employeeId: 'EMP008', category: 'Welding Inspection', description: 'DPT/UT & dimension check on rafters', status: 'In Progress', hours: 2.5 },
      { id: 7, date: '2026-12-10', employeeId: 'EMP010', category: 'Purchase Order', description: 'HR coil PO comparison across 3 vendors', status: 'Completed', hours: 2.0 },
      { id: 8, date: '2026-12-10', employeeId: 'EMP011', category: 'Attendance Management', description: 'Daily attendance & shift muster verification', status: 'Completed', hours: 1.5 },
      { id: 9, date: '2026-12-10', employeeId: 'EMP012', category: 'Payment Processing', description: 'Vendor payment batch & GST reconciliation', status: 'In Progress', hours: 2.5 },
      { id: 10, date: '2026-12-10', employeeId: 'EMP013', category: 'Dispatch Planning', description: 'Loading & E-Way bill for 3 Delhi NCR trucks', status: 'Pending', hours: 2.0 },
      { id: 11, date: '2026-12-10', employeeId: 'EMP017', category: 'Lead Generation', description: 'LinkedIn campaign & project case study post', status: 'Completed', hours: 2.0 },
      { id: 12, date: '2026-12-10', employeeId: 'EMP018', category: 'Erection Work', description: 'Site erection of 6 frames at Bhiwadi project', status: 'In Progress', hours: 4.0 },
      { id: 13, date: '2026-12-10', employeeId: 'EMP019', category: 'Assembly', description: 'Primary frame assembly & grinding', status: 'Completed', hours: 3.5 },
      { id: 14, date: '2026-12-10', employeeId: 'EMP020', category: 'Plant Administration', description: 'Gate entry log, security & housekeeping check', status: 'Completed', hours: 2.0 },
      { id: 15, date: '2026-12-10', employeeId: 'EMP022', category: 'Daily MIS Reporting', description: 'Daily MIS dashboard & Google Sheet sync', status: 'Completed', hours: 2.0 },
      { id: 16, date: '2026-12-10', employeeId: 'EMP023', category: 'Safety Inspection', description: 'Site safety & labour tool-box talk', status: 'Pending', hours: 1.5 },
      { id: 17, date: '2026-12-10', employeeId: 'EMP024', category: 'Recruitment', description: 'Interview scheduling & candidate onboarding', status: 'In Progress', hours: 2.0 }
    ];

    function loadTasks() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (err) {}
      return [];
    }

    function saveTasks() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      } catch (err) {}
    }

    function loadPref(key, fallback) {
      try {
        return localStorage.getItem(key) || fallback;
      } catch (err) {
        return fallback;
      }
    }

    function savePref(key, val) {
      try {
        localStorage.setItem(key, val);
      } catch (err) {}
    }

    let tasks = loadTasks();
    const MD_EXEC_KEY = 'hr_md_exec_v1';
    const defaultExecData = {
      deptTasks: [
        { id: '01', md: 'MD 1', dept: 'Sales', resp: 'Enquiry follow-up, quotations & order booking', task: 'Close Alwar warehouse PEB order (420 MT)', carried: '2026-12-08', owner: 'Sales Head', due: '04:00 PM', dueMin: 960, priority: 'High', status: 'In Progress', progress: 70, approval: 'Order booking ₹3.2 Cr', approvalAmount: '₹3.2 Cr', approvalState: 'Pending', approvalNote: '' },
        { id: '02', md: 'MD 1', dept: 'Digital Marketing', resp: 'Lead generation, social media & website', task: 'Publish project case study + LinkedIn campaign', carried: '2026-12-08', owner: 'Marketing Executive', due: '05:00 PM', dueMin: 1020, priority: 'Medium', status: 'In Progress', progress: 55, approval: '', approvalAmount: '', approvalState: 'None', approvalNote: '' },
        { id: '03', md: 'MD 1', dept: 'Design', resp: 'GA drawings, structural design & BOQ', task: 'Issue GA drawings – Jodhpur cold storage', carried: '2026-12-08', owner: 'Design Manager', due: '03:00 PM', dueMin: 900, priority: 'High', status: 'In Progress', progress: 80, approval: 'Drawing sign-off', approvalAmount: '—', approvalState: 'Pending', approvalNote: '' },
        { id: '04', md: 'MD 1', dept: 'Purchase', resp: 'Vendor quotes, PO release & rate negotiation', task: 'Finalise HR coil PO – 3 vendors compared', carried: '2026-12-08', owner: 'Purchase Manager', due: '01:00 PM', dueMin: 780, priority: 'High', status: 'Awaiting Approval', progress: 90, approval: 'PO value – HR coil 120 MT ₹48.6 L', approvalAmount: '₹48.6 L', approvalState: 'Pending', approvalNote: '' },
        { id: '05', md: 'MD 1', dept: 'Accounts', resp: 'Payments, receivables, GST & cash flow', task: 'Release vendor payments; follow up receivables', carried: '2026-12-08', owner: 'Accounts Head', due: '04:30 PM', dueMin: 990, priority: 'High', status: 'In Progress', progress: 60, approval: 'Vendor payment batch ₹22.4 L', approvalAmount: '₹22.4 L', approvalState: 'Pending', approvalNote: '' },
        { id: '06', md: 'MD 2', dept: 'Production', resp: 'Cutting, welding & fabrication plan', task: 'Fabricate 45 MT – columns & rafters', carried: '2026-12-08', owner: 'Production Manager', due: '06:00 PM', dueMin: 1080, priority: 'High', status: 'In Progress', progress: 65, approval: '', approvalAmount: '', approvalState: 'None', approvalNote: '' },
        { id: '07', md: 'MD 2', dept: 'Quality', resp: 'Stage inspection, DPT/UT & QC reports', task: 'Inspect Lot 12 rafters; close NCR', carried: '2026-12-08', owner: 'QC Engineer', due: '02:00 PM', dueMin: 840, priority: 'High', status: 'In Progress', progress: 50, approval: 'NCR closure – Lot 12', approvalAmount: '—', approvalState: 'Pending', approvalNote: '' },
        { id: '08', md: 'MD 2', dept: 'Dispatch', resp: 'Loading, packing list & transport', task: 'Dispatch 3 trucks to Delhi NCR site', carried: '2026-12-08', owner: 'Dispatch Incharge', due: '12:30 PM', dueMin: 750, priority: 'Medium', status: 'Delayed', progress: 30, approval: 'Transport advance – 3 trucks ₹1.8 L', approvalAmount: '₹1.8 L', approvalState: 'Pending', approvalNote: '' },
        { id: '09', md: 'MD 2', dept: 'Site Installation', resp: 'Erection, safety & site progress', task: 'Erect 6 frames – Bhiwadi project', carried: '2026-12-08', owner: 'Site Manager', due: '05:30 PM', dueMin: 1050, priority: 'High', status: 'In Progress', progress: 45, approval: '', approvalAmount: '', approvalState: 'None', approvalNote: '' },
        { id: '10', md: 'MD 2', dept: 'MIS & IT', resp: 'Daily MIS, ERP sheets & IT support', task: 'Publish daily MIS by 06:00 PM', carried: '2026-12-08', owner: 'MIS Executive', due: '06:00 PM', dueMin: 1080, priority: 'Medium', status: 'In Progress', progress: 40, approval: '', approvalAmount: '', approvalState: 'None', approvalNote: '' }
      ],
      kpis: [
        { md: 'MD 1', dept: 'SALES', metric: 'Orders booked (MTD)', actual: 0, target: 1500, unit: 'MT' },
        { md: 'MD 1', dept: 'DIGITAL MARKETING', metric: 'Leads generated today', actual: 0, target: 25, unit: '' },
        { md: 'MD 1', dept: 'DESIGN', metric: 'Drawings issued', actual: 0, target: 8, unit: '' },
        { md: 'MD 1', dept: 'PURCHASE', metric: 'POs released', actual: 0, target: 5, unit: '' },
        { md: 'MD 1', dept: 'HR & ADMIN', metric: 'Attendance', actual: 0, target: 95, unit: '%' },
        { md: 'MD 1', dept: 'ACCOUNTS', metric: 'Collections today (₹ L)', actual: 0, target: 25, unit: '' },
        { md: 'MD 2', dept: 'STORE', metric: 'GRNs closed', actual: 0, target: 10, unit: '' },
        { md: 'MD 2', dept: 'PRODUCTION', metric: 'Fabrication today', actual: 0, target: 45, unit: 'MT' },
        { md: 'MD 2', dept: 'QUALITY', metric: 'Inspections cleared', actual: 0, target: 14, unit: '' },
        { md: 'MD 2', dept: 'DISPATCH', metric: 'Trucks dispatched', actual: 0, target: 3, unit: '' },
        { md: 'MD 2', dept: 'SITE INSTALLATION', metric: 'Erection today', actual: 0, target: 30, unit: 'MT' },
        { md: 'MD 2', dept: 'MAINTENANCE', metric: 'Machine uptime', actual: 0, target: 98, unit: '%' },
        { md: 'MD 2', dept: 'MIS & IT', metric: 'Reports on time', actual: 0, target: 8, unit: '' }
      ],
      personalMd2Tasks: [
        { id: 101, time: '09:30 AM', title: 'Review shop-floor tonnage target & cutting plan', status: 'Completed', priority: 'High' },
        { id: 102, time: '11:00 AM', title: 'Sign off Lot 12 NCR closure & QC inspection report', status: 'In Progress', priority: 'High' },
        { id: 103, time: '12:30 PM', title: 'Approve transport advance (₹1.8 L) for 3 Delhi NCR trucks', status: 'Pending', priority: 'High' },
        { id: 104, time: '03:00 PM', title: 'Bhiwadi site installation progress call (6 frames)', status: 'In Progress', priority: 'Medium' },
        { id: 105, time: '05:30 PM', title: 'Verify maintenance uptime log & daily MIS closure', status: 'Pending', priority: 'Medium' }
      ]
    };

    function loadExecData() {
      try {
        const raw = localStorage.getItem(MD_EXEC_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return JSON.parse(JSON.stringify(defaultExecData));
    }
    function saveExecData() {
      try { localStorage.setItem(MD_EXEC_KEY, JSON.stringify(execData)); } catch (e) {}
      if (typeof pushToSheet === 'function') {
        pushToSheet({ action: 'saveExecData', execData });
      }
    }
    let execData = loadExecData();

    let state = {
      role: loadPref(ROLE_PREF_KEY, 'employee'), // 'employee' (self-only) | 'admin' (all show & modify)
      adminPage: 'cover', // 'cover' | 'md1' | 'md2' | 'personalMd2' | 'allEmployees'
      execSearch: '',
      execDept: 'ALL',
      execPriority: 'ALL',
      execStatus: 'ALL',
      execSort: 'default',
      execOnlyApproval: false,
      coverTaskSearch: '',
      coverTaskEmp: 'ALL',
      coverTaskStatus: 'ALL',
      coverTaskSource: 'ALL',
      coverTaskView: 'merged',
      coverTaskExpanded: true,
      loggedInEmployeeId: loadPref(EMP_PREF_KEY, employees[0].id),
      mode: 'dashboard', // 'dashboard' | 'selfFill'
      employeeId: 'ALL',
      date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), // lists open on today's tasks; '' = all dates
      status: 'ALL',
      category: 'ALL',
      search: '',
      activeTab: 'cards',
      sfSelectedDept: DEPT_TASK_CATEGORIES[0].dept,
      sfSelectedCategory: DEPT_TASK_CATEGORIES[0].categories[0]
    };

    let chartInstance = null;
