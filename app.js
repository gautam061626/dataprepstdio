/**
 * DataPrep Studio - Application Core Logic
 * Fully client-side data profiling, cleaning, EDA, feature engineering, and validation.
 */

// ==========================================================================
// 1. Core State Definition
// ==========================================================================
const AppState = {
  filename: "",               // Name of active dataset
  originalDataset: null,      // Immutable raw parsed data
  activeDataset: null,        // Working data (array of objects)
  columns: [],                // Active list of columns
  columnTypes: {},            // Column name -> datatype ('Numeric' | 'Categorical' | 'Date')
  modifiedCells: {},          // Track cell edits: "rowId-colName" -> originalValue
  
  // History Undo/Redo Stacks
  undoStack: [],
  redoStack: [],
  operationsLog: [],          // Log entries: { id, title, desc, timestamp }

  // Interactive Grid Page Controls
  gridPage: 1,
  gridPageSize: 10,
  gridFilteredRows: null,     // Subset of rows if search/filter active
  gridSortCol: "",
  gridSortAsc: true,

  // Quality Rules Suite
  validationRules: [],
  validationResults: [],

  // Engineered Features Checklist
  engineeredColumns: [],

  // Navigation History
  navigationHistory: ['landing'],
  navigationIndex: 0,

  // Global Program Settings
  settings: {
    theme: 'xp',
    warnDelete: true,
    warnReset: true,
    autosave: '25'
  }
};

// Map node IDs to Page Panel element IDs
const PAGE_MAPPINGS = {
  'landing': 'page-landing',
  'dashboard': 'page-dashboard',
  'upload': 'page-upload',
  'profiling': 'page-profiling',
  'cleaning': 'page-cleaning',
  'eda': 'page-eda',
  'visualizations': 'page-visualizations',
  'feature': 'page-feature',
  'validation': 'page-validation',
  'reports': 'page-reports',
  'export': 'page-export',
  'settings': 'page-settings',
  'help': 'page-help',
  'ml': 'page-ml'
};

// Default Mock Dataset (Customer Churn Simulation)
const MOCK_CSV_DATA = `CustomerID,Gender,Age,Tenure,Contract,MonthlyCharges,TotalCharges,PaymentMethod,Churn,JoinedDate
CUST-1024,Male,34,12,Month-to-month,58.75,705.00,Electronic check,No,2024-01-15
CUST-1025,Female,45,24,One year,84.20,2020.80,Mailed check,No,2023-05-20
CUST-1026,Male,,8,Month-to-month,49.95,399.60,Electronic check,Yes,2024-10-02
CUST-1027,Female,22,1,Month-to-month,20.40,20.40,Mailed check,Yes,2025-05-11
CUST-1028,Male,67,48,Two year,102.30,4910.40,Credit card,No,2021-08-30
CUST-1029,Female,53,36,Two year,95.85,3450.60,Bank transfer,No,2022-09-12
CUST-1030,Male,29,12,Month-to-month,2500.00,3000.00,Electronic check,No,2024-02-28
CUST-1031,Female,41,,Month-to-month,64.15,769.80,Credit card,Yes,2024-04-18
CUST-1032,Male,38,18,One year,75.30,1355.40,Mailed check,No,2023-11-05
CUST-1033,Female,59,60,Two year,115.60,6936.00,Credit card,No,2020-06-25
CUST-1034,Male,24,2,Month-to-month,45.25,90.50,Electronic check,Yes,2025-04-01
CUST-1035,Female,62,54,Two year,,5929.20,Bank transfer,No,2020-12-10
CUST-1036,Male,31,6,Month-to-month,55.00,330.00,Electronic check,No,2024-11-22
CUST-1037,Female,47,15,One year,70.15,1052.25,Credit card,No,2024-03-08
CUST-1038,Male,73,36,Two year,98.20,3535.20,Bank transfer,No,2022-04-14
CUST-1039,Female,19,4,Month-to-month,20.15,,Mailed check,No,2025-02-18
CUST-1040,Male,43,24,One year,85.90,2061.60,Electronic check,Yes,2023-07-29
CUST-1041,Female,,9,Month-to-month,50.45,454.05,Mailed check,No,2024-09-01
CUST-1042,Male,55,42,Two year,105.10,4414.20,Credit card,No,2022-02-10
CUST-1042,Male,55,42,Two year,105.10,4414.20,Credit card,No,2022-02-10
CUST-1043,Female,28,10,Month-to-month,60.20,602.00,Bank transfer,Yes,2024-08-15
CUST-1044,Male,60,3,Month-to-month,25.30,75.90,Mailed check,No,2025-03-22
CUST-1045,Female,37,28,One year,82.45,2308.60,Credit card,No,2023-01-05
CUST-1046,Male,50,15,Month-to-month,65.80,987.00,Electronic check,No,2024-05-12
CUST-1047,Female,23,5,Month-to-month,40.10,200.50,Mailed check,Yes,2025-01-30
CUST-1048,Male,46,30,One year,88.15,2644.50,Bank transfer,No,2022-12-04
CUST-1049,Female,71,52,Two year,110.40,5740.80,Credit card,No,2021-04-19
CUST-1050,Male,33,12,Month-to-month,55.40,664.80,Electronic check,Yes,2024-06-15
CUST-1051,Female,,2,Month-to-month,20.05,40.10,Mailed check,No,2025-04-20
CUST-1052,Male,65,45,Two year,101.90,4585.50,Bank transfer,No,2022-03-01
CUST-1053,Female,26,7,Month-to-month,48.60,340.20,Electronic check,Yes,2024-11-10
CUST-1054,Male,52,36,One year,90.25,3249.00,Credit card,No,2022-07-28
CUST-1055,Female,40,14,Month-to-month,62.80,879.20,Mailed check,No,2024-03-12
CUST-1056,Male,75,60,Two year,118.45,7107.00,Bank transfer,No,2020-08-15
CUST-1057,Female,30,4,Month-to-month,44.90,179.60,Electronic check,Yes,2025-02-05
CUST-1058,Male,48,22,One year,80.10,1762.20,Credit card,No,2023-09-22
CUST-1059,Female,56,40,Two year,98.60,3944.00,Bank transfer,No,2022-05-18
CUST-1060,Male,21,1,Month-to-month,19.90,19.90,Mailed check,No,2025-05-01
CUST-1061,Female,64,48,Two year,104.75,5028.00,Credit card,No,2021-10-10
CUST-1062,Male,44,16,One year,,1232.00,Bank transfer,No,2023-12-05`;

// ==========================================================================
// 2. Application Setup & Event Listeners
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  // Bind menu bar click-out behavior
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu-item')) {
      document.querySelectorAll('.menu-dropdown').forEach(d => d.style.display = 'none');
    }
  });

  // Handle Drag & Drop triggers
  setupDragAndDrop('dropzone-landing');
  setupDragAndDrop('dropzone-upload-page');

  // Trigger base landing layout
  triggerNav('landing', false);
  
  // Set copyright year dynamical
  const now = new Date();
  document.getElementById('report-timestamp').innerText = now.toLocaleString();
});

function setupDragAndDrop(elementId) {
  const zone = document.getElementById(elementId);
  if (!zone) return;

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.style.backgroundColor = '#EEF3FF';
  });

  zone.addEventListener('dragleave', () => {
    zone.style.backgroundColor = '#F9F9F9';
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.style.backgroundColor = '#F9F9F9';
    if (e.dataTransfer.files.length > 0) {
      processCsvFile(e.dataTransfer.files[0]);
    }
  });
}

// ==========================================================================
// 3. Navigation Routing Controller
// ==========================================================================
function triggerNav(pageId, recordHistory = true) {
  const panelId = PAGE_MAPPINGS[pageId];
  if (!panelId) return;

  // Toggle Panel view
  document.querySelectorAll('.page-panel').forEach(p => p.classList.remove('active'));
  const targetPanel = document.getElementById(panelId);
  if (targetPanel) targetPanel.classList.add('active');

  // Toggle Sidebar Node select
  document.querySelectorAll('.sidebar-tab').forEach(n => n.classList.remove('active'));
  const node = document.getElementById(`node-${pageId}`);
  if (node) node.classList.add('active');

  // Breadcrumbs text update
  const pageTitle = node ? node.querySelector('.tab-text').innerText : "Workspace Page";
  const bcCurrentPage = document.getElementById('breadcrumb-current-page');
  if (bcCurrentPage) bcCurrentPage.innerText = pageTitle;

  // Update Properties Help context dynamically
  updatePropertiesHelpContext(pageId);

  // Navigate Stack logs
  if (recordHistory) {
    if (AppState.navigationIndex < AppState.navigationHistory.length - 1) {
      AppState.navigationHistory = AppState.navigationHistory.slice(0, AppState.navigationIndex + 1);
    }
    AppState.navigationHistory.push(pageId);
    AppState.navigationIndex = AppState.navigationHistory.length - 1;
  }

  // Prev / Next button check status
  const prevBtn = document.getElementById('nav-btn-prev');
  if (prevBtn) prevBtn.disabled = (AppState.navigationIndex <= 0);
  const nextBtn = document.getElementById('nav-btn-next');
  if (nextBtn) nextBtn.disabled = (AppState.navigationIndex >= AppState.navigationHistory.length - 1);

  // Run specific view refreshes when page is loaded
  if (pageId === 'dashboard') refreshDashboardPage();
  if (pageId === 'profiling') refreshProfilingPage();
  if (pageId === 'cleaning') refreshCleaningPage();
  if (pageId === 'visualizations') refreshVisualizationsPage();
  if (pageId === 'reports') refreshReportsPage();
  if (pageId === 'export') refreshExportPage();
  if (pageId === 'ml') refreshMlPage();
}

function navPrev() {
  if (AppState.navigationIndex > 0) {
    AppState.navigationIndex--;
    triggerNav(AppState.navigationHistory[AppState.navigationIndex], false);
  }
}

function navNext() {
  if (AppState.navigationIndex < AppState.navigationHistory.length - 1) {
    AppState.navigationIndex++;
    triggerNav(AppState.navigationHistory[AppState.navigationIndex], false);
  }
}

function toggleViewElement(element, menuItem) {
  let el;
  if (element === 'toolbar') el = document.getElementById('toolbar-panel');
  if (element === 'sidebar') el = document.getElementById('sidebar-panel');
  if (element === 'inspector') el = document.getElementById('inspector-panel');
  if (element === 'statusbar') el = document.getElementById('statusbar-panel');

  if (el) {
    el.classList.toggle('hidden');
    if (menuItem) {
      menuItem.classList.toggle('checked');
      menuItem.querySelector('.menu-icon').innerText = el.classList.contains('hidden') ? '' : '✔️';
    }
  }
}

function updatePropertiesHelpContext(pageId) {
  const box = document.getElementById('active-context-help-box');
  if (!box) return;

  const helpTexts = {
    'landing': 'Welcome Screen. Drag and drop local data files to begin analysis. Data remains private inside the sandbox.',
    'dashboard': 'Dashboard. Inspect quality ratings, rows density, duplicate tallies, and navigate shortcuts.',
    'upload': 'Import Settings. Set separators like comma or tabs. Inspect column counts prior to loading columns.',
    'profiling': 'Profiling. Displays data distributions, missing cell proportions, means, and standard deviations.',
    'cleaning': 'Cleaning. Highlight cell values to alter them. Apply filters, drop variable columns, or impute missing entries.',
    'eda': 'EDA workspace. Calculate cross-tabulations dynamically. Perform multi-variable group-by aggregate analyses.',
    'visualizations': 'Chart Canvas. Click export to save graphics as local PNG image files. Supports distributions and scatter plotting.',
    'feature': 'Feature generation. Set scaling matrices, dummy encode labels, bin continuously, or slice calendar parts.',
    'validation': 'Quality rules. Apply constraints to column bounds, null checks, unique requirements, or pattern matches.',
    'reports': 'Audit Report. Prints a clean formatted inspection document containing summaries and clean histories.',
    'export': 'Export block. Convert your structured table back to CSV, clean JSON arrays, or insert scripts for SQL databases.',
    'settings': 'Global Configuration options. Customize Visual Skin Themes to alter background coloring schemes.',
    'help': 'User Reference Manual. Search FAQs, read step-by-step guides, or view keyboard combinations.'
  };

  box.innerText = helpTexts[pageId] || 'Select an active page tab or tree node to view properties info.';
}

// ==========================================================================
// 4. CSV Delimited Parser & File Import
// ==========================================================================
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    processCsvFile(file);
  }
}

function loadDefaultMockupDataset() {
  processCsvString(MOCK_CSV_DATA, "customer_churn.csv", MOCK_CSV_DATA.length);
  triggerNav('dashboard');
}

function loadMockDatasetFile(filename) {
  let mockContent = MOCK_CSV_DATA;
  if (filename === 'sales_transactions_2025.csv') {
    mockContent = `TransactionID,Date,CustomerID,ProductCategory,Qty,UnitPrice,DiscountRate,Revenue
TXN-90812,2025-01-02,CUST-1024,Electronics,2,120.00,0.05,228.00
TXN-90813,2025-01-02,CUST-1030,Furniture,1,450.00,,450.00
TXN-90814,2025-01-03,CUST-1022,Clothing,4,25.00,0.10,90.00
TXN-90815,2025-01-03,CUST-1028,Electronics,1,899.00,0.00,899.00
TXN-90816,2025-01-04,CUST-1025,Clothing,2,15.50,,31.00
TXN-90817,2025-01-04,CUST-1032,Electronics,,55.00,0.05,52.25
TXN-90818,2025-01-05,CUST-1029,Furniture,3,180.00,0.15,459.00
TXN-90819,2025-01-05,CUST-1038,Electronics,1,1200.00,0.20,960.00
TXN-90820,2025-01-06,CUST-1034,Clothing,5,19.99,0.00,99.95
TXN-90821,2025-01-06,CUST-1028,Furniture,2,,0.10,720.00`;
  } else if (filename === 'employee_records_raw.csv') {
    mockContent = `EmpID,Name,Department,Age,Salary,PerformanceRating,ActiveStatus
EMP-001,John Smith,Sales,42,75000,Meets Expectations,True
EMP-002,Jane Doe,Marketing,31,68000,Exceeds Expectations,True
EMP-003,Robert Chen,Engineering,,95000,Exceeds Expectations,True
EMP-004,Sarah Johnson,Sales,28,52000,,True
EMP-005,Michael Brown,HR,51,82000,Needs Improvement,False
EMP-006,David Wilson,Engineering,40,110000,Exceeds Expectations,True
EMP-007,Emma Taylor,Marketing,35,,Meets Expectations,True
EMP-007,Emma Taylor,Marketing,35,62000,Meets Expectations,True`;
  }
  processCsvString(mockContent, filename, mockContent.length);
  triggerNav('dashboard');
}

function processCsvFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    processCsvString(text, file.name, file.size);
    triggerNav('dashboard');
  };
  reader.readAsText(file);
}

function processCsvString(csvText, filename, sizeBytes) {
  AppState.modifiedCells = {};
  AppState.undoStack = [];
  AppState.redoStack = [];
  AppState.operationsLog = [];
  AppState.validationRules = [];
  AppState.validationResults = [];
  AppState.engineeredColumns = [];

  const delimiter = document.getElementById('upload-delimiter-config') ? document.getElementById('upload-delimiter-config').value : ",";
  const hasHeaders = document.getElementById('upload-has-headers') ? document.getElementById('upload-has-headers').checked : true;
  
  const parsed = parseCSVLines(csvText, delimiter);
  if (parsed.length === 0) {
    alert("Parsing Error: Could not read records. Check CSV format and separators.");
    return;
  }

  let headers = [];
  let dataRows = [];

  if (hasHeaders) {
    headers = parsed[0];
    // Filter out rows with no length or empty items
    dataRows = parsed.slice(1).filter(r => r.length > 0 && r.some(cell => cell.trim() !== ""));
  } else {
    // Generate headers Col0, Col1, etc.
    const maxCols = Math.max(...parsed.map(r => r.length));
    for (let i = 0; i < maxCols; i++) {
      headers.push(`Col${i}`);
    }
    dataRows = parsed.filter(r => r.length > 0 && r.some(cell => cell.trim() !== ""));
  }

  // Construct working row objects
  const rows = dataRows.map((arrRow, rowIndex) => {
    const rowObj = { _rowId: rowIndex + 1 };
    headers.forEach((h, colIndex) => {
      const val = arrRow[colIndex] !== undefined ? arrRow[colIndex].trim() : "";
      rowObj[h] = val;
    });
    return rowObj;
  });

  AppState.columns = [...headers];
  AppState.activeDataset = JSON.parse(JSON.stringify(rows));
  AppState.originalDataset = JSON.parse(JSON.stringify(rows));

  // Infer datatypes
  inferColumnDatatypes();

  // Log upload action
  logOperation("Database Loaded", `Imported file [${filename}] containing ${rows.length} rows and ${headers.length} columns.`, true);

  // Set Workspace Properties
  AppState.filename = filename;
  const activeFileEl = document.getElementById('titlebar-active-file');
  if (activeFileEl) activeFileEl.innerText = `- [${filename}]`;
  const statusDatasetEl = document.getElementById('status-dataset-name');
  if (statusDatasetEl) statusDatasetEl.innerText = `Dataset: ${filename}`;
  const propFilenameEl = document.getElementById('prop-filename');
  if (propFilenameEl) propFilenameEl.innerText = filename;
  const kbSize = (sizeBytes / 1024).toFixed(1);
  const propFilesizeEl = document.getElementById('prop-filesize');
  if (propFilesizeEl) propFilesizeEl.innerText = `${kbSize} KB`;
  const propHeadersEl = document.getElementById('prop-headers');
  if (propHeadersEl) propHeadersEl.innerText = hasHeaders ? "True" : "False";

  updateStatusIndicators();
  
  // Show standard alert
  showNotification("Success", `Loaded dataset "${filename}" with ${rows.length} rows successfully.`);
}

// Lightweight CSV line parser that handles commas inside quotes
function parseCSVLines(csvText, separator) {
  const result = [];
  let row = [];
  let inQuotes = false;
  let currentToken = '';

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentToken += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === separator && !inQuotes) {
      row.push(currentToken);
      currentToken = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++; // skip lf
      }
      row.push(currentToken);
      result.push(row);
      row = [];
      currentToken = '';
    } else {
      currentToken += char;
    }
  }
  if (currentToken !== '' || row.length > 0) {
    row.push(currentToken);
    result.push(row);
  }
  return result;
}

function inferColumnDatatypes() {
  AppState.columnTypes = {};
  if (!AppState.activeDataset || AppState.activeDataset.length === 0) return;

  AppState.columns.forEach(col => {
    let numericCount = 0;
    let populatedCount = 0;
    let dateCount = 0;

    AppState.activeDataset.forEach(row => {
      const val = row[col];
      if (val !== undefined && val !== null && val.toString().trim() !== "") {
        populatedCount++;
        const strVal = val.toString().trim();
        // Check numeric
        if (!isNaN(Number(strVal)) && isFinite(Number(strVal))) {
          numericCount++;
        }
        // Check date
        if (strVal.match(/^\d{4}-\d{2}-\d{2}$/) || !isNaN(Date.parse(strVal)) && isNaN(strVal)) {
          dateCount++;
        }
      }
    });

    if (numericCount / populatedCount > 0.8) {
      AppState.columnTypes[col] = 'Numeric';
    } else if (dateCount / populatedCount > 0.8) {
      AppState.columnTypes[col] = 'Date';
    } else {
      AppState.columnTypes[col] = 'Categorical';
    }
  });
}

function updateStatusIndicators() {
  const rowCount = AppState.activeDataset ? AppState.activeDataset.length : 0;
  const colCount = AppState.columns ? AppState.columns.length : 0;
  
  document.getElementById('status-dim').innerText = `Grid Size: ${rowCount} Rows × ${colCount} Cols`;
  const propRowsEl = document.getElementById('prop-rows');
  if (propRowsEl) propRowsEl.innerText = rowCount;
  const propColsEl = document.getElementById('prop-cols');
  if (propColsEl) propColsEl.innerText = colCount;

  // Compute memory estimate
  let memoryBytes = 0;
  if (AppState.activeDataset) {
    AppState.activeDataset.forEach(r => {
      Object.keys(r).forEach(k => {
        memoryBytes += r[k].toString().length * 2; // UTF-16 characters
      });
    });
  }
  const kb = (memoryBytes / 1024).toFixed(1);
  document.getElementById('status-memory').innerText = `RAM Usage: ${kb} KB`;
  document.getElementById('status-memory').setAttribute('title', `Active working matrix holds ${memoryBytes} bytes`);

  // Calculate missing percentage
  let missingCount = 0;
  let totalCells = rowCount * colCount;
  if (AppState.activeDataset) {
    AppState.activeDataset.forEach(r => {
      AppState.columns.forEach(c => {
        const val = r[c];
        if (val === undefined || val === null || val.toString().trim() === "") {
          missingCount++;
        }
      });
    });
  }
  const missingRate = totalCells > 0 ? ((missingCount / totalCells) * 100).toFixed(1) : 0;
  const propMissingEl = document.getElementById('prop-missing-rate');
  if (propMissingEl) propMissingEl.innerText = `${missingRate}%`;

  const datasetPill = document.getElementById('dataset-pill-info');
  if (datasetPill) {
    if (AppState.activeDataset) {
      datasetPill.innerText = `Active: ${AppState.columns.length} Cols`;
      datasetPill.style.backgroundColor = '#107C41'; // Success green
    } else {
      datasetPill.innerText = `No Active Dataset`;
      datasetPill.style.backgroundColor = '#A80000'; // Error red
    }
  }

  // Handle undo/redo toolbar buttons state
  const undoBtn = document.getElementById('tb-undo');
  const redoBtn = document.getElementById('tb-redo');
  const undomenu = document.getElementById('menu-undo');
  const redomenu = document.getElementById('menu-redo');

  if (undoBtn) undoBtn.disabled = (AppState.undoStack.length === 0);
  if (redoBtn) redoBtn.disabled = (AppState.redoStack.length === 0);
  if (undomenu) undomenu.classList.toggle('disabled', AppState.undoStack.length === 0);
  if (redomenu) redomenu.classList.toggle('disabled', AppState.redoStack.length === 0);
}

// ==========================================================================
// 5. Data Profiling Logic (Stats engine)
// ==========================================================================
function refreshProfilingPage() {
  const tableBody = document.getElementById('profiling-meta-table-body');
  if (!tableBody) return;
  tableBody.innerHTML = '';

  if (!AppState.activeDataset || AppState.activeDataset.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="10" class="text-center italic text-muted">Please load a dataset to review column profiling.</td></tr>`;
    return;
  }

  const query = document.getElementById('profiling-col-search').value.toLowerCase().trim();
  const typeFilter = document.getElementById('profiling-datatype-filter').value;

  let index = 1;
  let totalMissing = 0;
  let totalCells = AppState.activeDataset.length * AppState.columns.length;

  // Clear selects
  const numericSelect = document.getElementById('profile-numeric-col-select');
  const categoricalSelect = document.getElementById('profile-categorical-col-select');
  numericSelect.innerHTML = '';
  categoricalSelect.innerHTML = '';

  AppState.columns.forEach(col => {
    const colType = AppState.columnTypes[col] || 'Categorical';
    
    // Add to details drop downs
    if (colType === 'Numeric') {
      numericSelect.innerHTML += `<option value="${col}">${col}</option>`;
    } else {
      categoricalSelect.innerHTML += `<option value="${col}">${col}</option>`;
    }

    // Filter conditions
    if (query !== '' && !col.toLowerCase().includes(query)) return;
    if (typeFilter !== 'ALL' && colType !== typeFilter) return;

    // Calculate profiling stats
    const profile = calculateColumnStats(col);
    totalMissing += profile.missingCount;

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${index++}</td>
      <td><strong>${col}</strong></td>
      <td><span class="feat-pill">${colType}</span></td>
      <td>${profile.missingCount}</td>
      <td>${(profile.missingRate * 100).toFixed(1)}%</td>
      <td>${profile.uniqueCount}</td>
      <td>${profile.min !== null ? profile.min : '--'}</td>
      <td>${profile.max !== null ? profile.max : '--'}</td>
      <td>${profile.mean !== null ? profile.mean.toFixed(2) : '--'}</td>
      <td>${profile.stdDev !== null ? profile.stdDev.toFixed(2) : '--'}</td>
    `;
    tableBody.appendChild(row);
  });

  // Health calculation
  const missingRatio = totalCells > 0 ? totalMissing / totalCells : 0;
  const duplicateCount = calculateDuplicateCount();
  const dupRatio = AppState.activeDataset.length > 0 ? duplicateCount / AppState.activeDataset.length : 0;
  
  const healthScore = Math.max(0, Math.round(100 - (missingRatio * 150) - (dupRatio * 200)));
  const healthEl = document.getElementById('profile-health-score');
  healthEl.innerText = `${healthScore}%`;
  
  if (healthScore >= 85) {
    healthEl.style.color = '#107C41';
  } else if (healthScore >= 60) {
    healthEl.style.color = '#E86C00';
  } else {
    healthEl.style.color = '#A80000';
  }

  // Dashboard Sync stats
  document.getElementById('profile-total-cols').innerText = AppState.columns.length;
  document.getElementById('profile-total-rows').innerText = AppState.activeDataset.length;
  document.getElementById('profile-completeness-pct').innerText = `${((1 - missingRatio) * 100).toFixed(1)}%`;
  
  let sizeBytes = 0;
  AppState.activeDataset.forEach(r => Object.keys(r).forEach(k => sizeBytes += r[k].toString().length * 2));
  document.getElementById('profile-memory').innerText = `${(sizeBytes/1024).toFixed(1)} KB`;

  // Draw details for active sub tabs
  renderNumericProfileDetails();
  renderCategoricalProfileDetails();
}

function calculateColumnStats(col) {
  const rowCount = AppState.activeDataset.length;
  let missingCount = 0;
  const values = [];
  const uniqueSet = new Set();

  AppState.activeDataset.forEach(row => {
    const val = row[col];
    if (val === undefined || val === null || val.toString().trim() === "") {
      missingCount++;
    } else {
      uniqueSet.add(val.toString().trim());
      const num = Number(val);
      if (!isNaN(num) && isFinite(num)) {
        values.push(num);
      }
    }
  });

  let stats = {
    missingCount: missingCount,
    missingRate: rowCount > 0 ? missingCount / rowCount : 0,
    uniqueCount: uniqueSet.size,
    min: null,
    max: null,
    mean: null,
    stdDev: null,
    variance: null,
    q1: null,
    median: null,
    q3: null,
    sum: null
  };

  if (values.length > 0) {
    values.sort((a, b) => a - b);
    const sum = values.reduce((acc, curr) => acc + curr, 0);
    const mean = sum / values.length;
    
    // Variance and standard deviation
    const squareDiffs = values.map(v => Math.pow(v - mean, 2));
    const variance = squareDiffs.reduce((acc, curr) => acc + curr, 0) / values.length;
    const stdDev = Math.sqrt(variance);

    stats.min = values[0];
    stats.max = values[values.length - 1];
    stats.sum = sum;
    stats.mean = mean;
    stats.variance = variance;
    stats.stdDev = stdDev;

    // Percentiles
    stats.q1 = getPercentile(values, 0.25);
    stats.median = getPercentile(values, 0.50);
    stats.q3 = getPercentile(values, 0.75);
  }

  return stats;
}

function getPercentile(sortedArr, pct) {
  const pos = (sortedArr.length - 1) * pct;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sortedArr[base + 1] !== undefined) {
    return sortedArr[base] + rest * (sortedArr[base + 1] - sortedArr[base]);
  } else {
    return sortedArr[base];
  }
}

function calculateDuplicateCount() {
  if (!AppState.activeDataset || AppState.activeDataset.length === 0) return 0;
  const seenRows = new Set();
  let duplicates = 0;

  AppState.activeDataset.forEach(row => {
    // Exclude system _rowId from comparison
    const compareObj = {};
    AppState.columns.forEach(col => {
      compareObj[col] = row[col];
    });
    const serialized = JSON.stringify(compareObj);
    if (seenRows.has(serialized)) {
      duplicates++;
    } else {
      seenRows.add(serialized);
    }
  });

  return duplicates;
}

function switchProfileSubTab(tabId, btn) {
  document.querySelectorAll('.profile-subtab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');

  btn.parentNode.querySelectorAll('.xp-tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function renderNumericProfileDetails() {
  const select = document.getElementById('profile-numeric-col-select');
  if (!select || select.value === "") {
    document.getElementById('stat-median').innerText = '--';
    document.getElementById('stat-q1').innerText = '--';
    document.getElementById('stat-q3').innerText = '--';
    document.getElementById('stat-variance').innerText = '--';
    document.getElementById('stat-sum').innerText = '--';
    document.getElementById('stat-skew').innerText = '--';
    return;
  }

  const colName = select.value;
  const stats = calculateColumnStats(colName);
  
  document.getElementById('stat-median').innerText = stats.median !== null ? stats.median.toFixed(2) : '--';
  document.getElementById('stat-q1').innerText = stats.q1 !== null ? stats.q1.toFixed(2) : '--';
  document.getElementById('stat-q3').innerText = stats.q3 !== null ? stats.q3.toFixed(2) : '--';
  document.getElementById('stat-variance').innerText = stats.variance !== null ? stats.variance.toFixed(2) : '--';
  document.getElementById('stat-sum').innerText = stats.sum !== null ? stats.sum.toFixed(2) : '--';
  
  // Skew calculation (simple estimation Mean - Median / StdDev)
  if (stats.mean !== null && stats.median !== null && stats.stdDev > 0) {
    const skew = (3 * (stats.mean - stats.median)) / stats.stdDev;
    let label = `${skew.toFixed(2)} (`;
    if (Math.abs(skew) < 0.2) label += 'Fairly Symmetric)';
    else if (skew > 0) label += 'Right-skewed)';
    else label += 'Left-skewed)';
    document.getElementById('stat-skew').innerText = label;
  } else {
    document.getElementById('stat-skew').innerText = '--';
  }
}

function renderCategoricalProfileDetails() {
  const select = document.getElementById('profile-categorical-col-select');
  const resultsBox = document.getElementById('categorical-counts-results');
  if (!select || select.value === "" || !resultsBox) return;

  const colName = select.value;
  resultsBox.innerHTML = '';

  const freq = {};
  let total = 0;
  AppState.activeDataset.forEach(row => {
    const val = row[colName] === "" ? "[Blank]" : row[colName];
    freq[val] = (freq[val] || 0) + 1;
    total++;
  });

  const sortedFreq = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10);

  sortedFreq.forEach(([lbl, count]) => {
    const pct = total > 0 ? (count / total) * 100 : 0;
    const barWidth = Math.max(5, Math.round(pct * 3)); // scale pixel width
    
    const div = document.createElement('div');
    div.className = 'val-count-item';
    div.innerHTML = `
      <div class="val-count-bar-holder">
        <span class="val-count-label" title="${lbl}">${lbl}</span>
        <div class="val-count-bar" style="width: ${barWidth}px;" title="${pct.toFixed(1)}%"></div>
        <span class="val-count-num">${count} (${pct.toFixed(1)}%)</span>
      </div>
    `;
    resultsBox.appendChild(div);
  });
}

// ==========================================================================
// 6. Interactive Data Grid Workspace
// ==========================================================================
function refreshCleaningPage() {
  // Populate dropdown lists in operations pane
  populateOperationDropdowns();
  
  // Render table grid
  renderDataGrid();

  // Populate Sorting Columns options
  const sortSelect = document.getElementById('grid-sort-column');
  sortSelect.innerHTML = '<option value="">Sort column...</option>';
  AppState.columns.forEach(col => {
    sortSelect.innerHTML += `<option value="${col}">${col}</option>`;
  });
  sortSelect.value = AppState.gridSortCol;

  // Toggle Undo/Redo button status
  document.getElementById('cleanup-btn-undo').disabled = (AppState.undoStack.length === 0);
  document.getElementById('cleanup-btn-redo').disabled = (AppState.redoStack.length === 0);
  
  // Refresh Cleaning Operations Log lists
  const opLogList = document.getElementById('cleaning-operations-list');
  opLogList.innerHTML = '';
  if (AppState.operationsLog.length === 0) {
    opLogList.innerHTML = '<li class="timeline-empty">Raw dataset loaded. No transformations executed.</li>';
  } else {
    AppState.operationsLog.forEach(log => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${log.title}</strong><br><span class="text-muted">${log.desc}</span>`;
      opLogList.appendChild(li);
    });
  }
}

function populateOperationDropdowns() {
  const selectors = [
    'clean-missing-col', 'clean-drop-col', 'clean-rename-target',
    'clean-replace-col', 'clean-string-col', 'clean-type-col',
    'clean-outlier-col', 'profile-numeric-col-select', 
    'profile-categorical-col-select', 'pivot-row-select', 'pivot-col-select',
    'pivot-val-select', 'groupby-col-select', 'groupby-target-select',
    'vis-x-select', 'vis-y-select', 'vis-filter-col', 'feat-encode-col',
    'feat-scale-col', 'feat-bin-col', 'feat-text-col', 'feat-date-col',
    'val-rule-col'
  ];

  selectors.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    // Cache current value to avoid losing selection on re-populate
    const currentVal = el.value;
    el.innerHTML = '';

    // Add empty option for optional inputs
    if (id === 'vis-filter-col') {
      el.innerHTML += '<option value="">[No Filter]</option>';
    }

    AppState.columns.forEach(col => {
      // Filter numeric-only for statistics measures
      if (id === 'pivot-val-select' || id === 'groupby-target-select' || id === 'clean-outlier-col' || id === 'feat-scale-col' || id === 'feat-bin-col') {
        if (AppState.columnTypes[col] === 'Numeric') {
          el.innerHTML += `<option value="${col}">${col}</option>`;
        }
      } else {
        el.innerHTML += `<option value="${col}">${col}</option>`;
      }
    });

    if (currentVal && AppState.columns.includes(currentVal)) {
      el.value = currentVal;
    }
  });
}

function renderDataGrid() {
  const headerRow = document.getElementById('grid-header-row');
  const bodyRows = document.getElementById('grid-body-rows');
  if (!headerRow || !bodyRows) return;

  headerRow.innerHTML = '<th>#</th>';
  bodyRows.innerHTML = '';

  if (!AppState.activeDataset || AppState.activeDataset.length === 0) {
    bodyRows.innerHTML = `<tr><td colspan="100" class="text-center text-muted">No loaded dataset. Select sample from homepage or upload a CSV file to inspect columns.</td></tr>`;
    return;
  }

  // Render headers
  AppState.columns.forEach(col => {
    const typeLabel = AppState.columnTypes[col] ? ` (${AppState.columnTypes[col][0]})` : '';
    headerRow.innerHTML += `<th title="Column Type: ${AppState.columnTypes[col]}">${col}${typeLabel}</th>`;
  });

  // Calculate matching search rows
  let rowsToRender = AppState.activeDataset;
  if (AppState.gridFilteredRows) {
    rowsToRender = AppState.gridFilteredRows;
  }

  // Pagination bounds
  const total = rowsToRender.length;
  const pages = Math.ceil(total / AppState.gridPageSize);
  
  if (AppState.gridPage > pages && pages > 0) AppState.gridPage = pages;
  if (AppState.gridPage < 1) AppState.gridPage = 1;

  const start = (AppState.gridPage - 1) * AppState.gridPageSize;
  const end = Math.min(start + AppState.gridPageSize, total);

  // Update Page indicator numbers
  document.getElementById('grid-page-indicator').innerText = `Page ${pages > 0 ? AppState.gridPage : 0} of ${pages}`;
  document.getElementById('grid-row-indicator').innerText = `Showing rows ${total > 0 ? start + 1 : 0}-${end} of ${total}`;

  // Enable/Disable pagination buttons
  document.getElementById('grid-btn-first').disabled = (AppState.gridPage <= 1);
  document.getElementById('grid-btn-prev').disabled = (AppState.gridPage <= 1);
  document.getElementById('grid-btn-next').disabled = (AppState.gridPage >= pages);
  document.getElementById('grid-btn-last').disabled = (AppState.gridPage >= pages);

  const displaySlice = rowsToRender.slice(start, end);

  displaySlice.forEach((row, i) => {
    const tr = document.createElement('tr');
    const displayIndex = start + i + 1;
    tr.innerHTML = `<td>${displayIndex}</td>`;
    
    AppState.columns.forEach(col => {
      const cellVal = row[col] === undefined ? "" : row[col];
      const key = `${row._rowId}-${col}`;
      
      let cellClass = '';
      if (AppState.modifiedCells[key] !== undefined) {
        cellClass = 'cell-modified';
      } else if (cellVal === "") {
        cellClass = 'cell-null';
      }

      const displayVal = cellVal === "" ? "[NULL]" : cellVal;
      tr.innerHTML += `<td class="${cellClass}" ondblclick="makeGridCellEditable(this, ${row._rowId}, '${col}')">${displayVal}</td>`;
    });
    bodyRows.appendChild(tr);
  });
}

function makeGridCellEditable(td, rowId, colName) {
  // Prevent double edit bindings
  if (td.querySelector('input')) return;

  const currentVal = td.innerText === "[NULL]" ? "" : td.innerText;
  td.innerHTML = '';
  
  const input = document.createElement('input');
  input.type = 'text';
  input.value = currentVal;
  td.appendChild(input);
  input.focus();

  const saveCellEdit = () => {
    const newVal = input.value.trim();
    const targetRow = AppState.activeDataset.find(r => r._rowId === rowId);
    
    if (targetRow && targetRow[colName] !== newVal) {
      // Save original for modifications tracking
      const cellKey = `${rowId}-${colName}`;
      pushToUndoStack();

      if (AppState.modifiedCells[cellKey] === undefined) {
        AppState.modifiedCells[cellKey] = targetRow[colName];
      }
      
      targetRow[colName] = newVal;
      
      logOperation("Inline Edit", `Modified row ${rowId} cell "${colName}" from [${AppState.modifiedCells[cellKey]}] to [${newVal}].`, false);
      updateStatusIndicators();
      refreshCleaningPage();
      showNotification("Success", `Updated Cell successfully.`);
    } else {
      td.innerText = currentVal === "" ? "[NULL]" : currentVal;
    }
  };

  input.addEventListener('blur', saveCellEdit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      saveCellEdit();
    } else if (e.key === 'Escape') {
      input.removeEventListener('blur', saveCellEdit);
      td.innerText = currentVal === "" ? "[NULL]" : currentVal;
    }
  });
}

// Pagination controls
function gridGoToPage(p) {
  const rowsToRender = AppState.gridFilteredRows || AppState.activeDataset;
  const pages = Math.ceil(rowsToRender.length / AppState.gridPageSize);
  
  if (p === -1) AppState.gridPage = pages;
  else AppState.gridPage = p;
  
  renderDataGrid();
}

function gridPrevPage() {
  if (AppState.gridPage > 1) {
    AppState.gridPage--;
    renderDataGrid();
  }
}

function gridNextPage() {
  const rowsToRender = AppState.gridFilteredRows || AppState.activeDataset;
  const pages = Math.ceil(rowsToRender.length / AppState.gridPageSize);
  if (AppState.gridPage < pages) {
    AppState.gridPage++;
    renderDataGrid();
  }
}

// Grid Sorting/Search
function handleGridSearch(val) {
  const q = val.toLowerCase().trim();
  if (q === "") {
    AppState.gridFilteredRows = null;
  } else {
    AppState.gridFilteredRows = AppState.activeDataset.filter(row => {
      return AppState.columns.some(col => {
        return row[col] !== undefined && row[col].toString().toLowerCase().includes(q);
      });
    });
  }
  AppState.gridPage = 1;
  renderDataGrid();
}

function handleGridSort() {
  const col = document.getElementById('grid-sort-column').value;
  if (col === "") return;

  AppState.gridSortCol = col;
  AppState.gridSortAsc = true;

  pushToUndoStack();

  // Quick bubble sort or standard JS sorting
  AppState.activeDataset.sort((a, b) => {
    let valA = a[col];
    let valB = b[col];

    const numA = Number(valA);
    const numB = Number(valB);

    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB;
    }

    return valA.toString().localeCompare(valB.toString());
  });

  logOperation("Sort Rows", `Sorted table records by column [${col}] in ascending order.`, false);
  renderDataGrid();
}

function handleGridSortReset() {
  document.getElementById('grid-sort-column').value = "";
  AppState.gridSortCol = "";
  if (AppState.activeDataset) {
    pushToUndoStack();
    // Re-sort by rowId
    AppState.activeDataset.sort((a, b) => a._rowId - b._rowId);
    logOperation("Reset Sort", "Restored grid ordering back to original parse order.", false);
    renderDataGrid();
  }
}

// Keyboard shortcuts hook
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'z') {
    e.preventDefault();
    undoAction();
  }
  if (e.ctrlKey && e.key === 'y') {
    e.preventDefault();
    redoAction();
  }
  if (e.key === 'PageDown' && document.getElementById('page-cleaning').classList.contains('active')) {
    e.preventDefault();
    gridNextPage();
  }
  if (e.key === 'PageUp' && document.getElementById('page-cleaning').classList.contains('active')) {
    e.preventDefault();
    gridPrevPage();
  }
});

// ==========================================================================
// 7. Cleaning Operations Implementation (Undo/Redo & Operations)
// ==========================================================================
function pushToUndoStack() {
  const stateCopy = {
    dataset: JSON.parse(JSON.stringify(AppState.activeDataset)),
    columns: [...AppState.columns],
    types: {...AppState.columnTypes},
    cells: {...AppState.modifiedCells}
  };
  AppState.undoStack.push(stateCopy);
  AppState.redoStack = []; // Clear redo stack on new action
  
  // Cap undo stack depth based on preferences
  const max = Number(AppState.settings.autosave);
  if (AppState.undoStack.length > max) {
    AppState.undoStack.shift();
  }
}

function undoAction() {
  if (AppState.undoStack.length === 0) return;
  
  const stateCopy = {
    dataset: JSON.parse(JSON.stringify(AppState.activeDataset)),
    columns: [...AppState.columns],
    types: {...AppState.columnTypes},
    cells: {...AppState.modifiedCells}
  };
  AppState.redoStack.push(stateCopy);

  const prev = AppState.undoStack.pop();
  AppState.activeDataset = prev.dataset;
  AppState.columns = prev.columns;
  AppState.columnTypes = prev.types;
  AppState.modifiedCells = prev.cells;

  // Pop operation log
  AppState.operationsLog.pop();

  updateStatusIndicators();
  refreshActivePage();
  showNotification("Undo Actions", "Reverted last cleaning operation.");
}

function redoAction() {
  if (AppState.redoStack.length === 0) return;

  const stateCopy = {
    dataset: JSON.parse(JSON.stringify(AppState.activeDataset)),
    columns: [...AppState.columns],
    types: {...AppState.columnTypes},
    cells: {...AppState.modifiedCells}
  };
  AppState.undoStack.push(stateCopy);

  const next = AppState.redoStack.pop();
  AppState.activeDataset = next.dataset;
  AppState.columns = next.columns;
  AppState.columnTypes = next.types;
  AppState.modifiedCells = next.cells;

  logOperation("Redo Operation", "Restored previously reverted dataset action.", false);
  updateStatusIndicators();
  refreshActivePage();
  showNotification("Redo Actions", "Restored cleaning operation successfully.");
}

function confirmReset() {
  if (AppState.settings.warnReset) {
    showConfirmModal("Are you sure you want to discard all operations and restore the raw uploaded dataset?", () => {
      executeReset();
    });
  } else {
    executeReset();
  }
}

function executeReset() {
  if (!AppState.originalDataset) return;
  pushToUndoStack();

  AppState.activeDataset = JSON.parse(JSON.stringify(AppState.originalDataset));
  AppState.modifiedCells = {};
  AppState.engineeredColumns = [];
  inferColumnDatatypes();

  logOperation("Reset Data Workspace", "Flushed all active cleaning logs and inline cell modifications.", true);
  updateStatusIndicators();
  refreshActivePage();
  showNotification("Workspace Cleaned", "Dataset reverted successfully.");
}

function refreshActivePage() {
  const activePage = AppState.navigationHistory[AppState.navigationIndex];
  triggerNav(activePage, false);
}

function logOperation(title, desc, forceReset = false) {
  const now = new Date();
  const entry = {
    id: AppState.operationsLog.length + 1,
    title: title,
    desc: desc,
    timestamp: now.toLocaleTimeString()
  };
  if (forceReset) AppState.operationsLog = [];
  AppState.operationsLog.push(entry);
}

// Operation 1: Purge Duplicates
function runRemoveDuplicates() {
  if (!AppState.activeDataset || AppState.activeDataset.length === 0) return;
  
  pushToUndoStack();
  const seen = new Set();
  const clean = [];
  let duplicates = 0;

  AppState.activeDataset.forEach(row => {
    const temp = {};
    AppState.columns.forEach(c => temp[c] = row[c]);
    const str = JSON.stringify(temp);
    if (seen.has(str)) {
      duplicates++;
    } else {
      seen.add(str);
      clean.push(row);
    }
  });

  AppState.activeDataset = clean;
  logOperation("Purge Duplicates", `Removed ${duplicates} duplicate records from the dataset rows.`, false);
  
  updateStatusIndicators();
  refreshCleaningPage();
  showNotification("Data Cleaning", `Removed ${duplicates} identical rows successfully.`);
}

// Operation 2: Imputation strategies
function handleMissingStrategyChange(val) {
  const container = document.getElementById('custom-missing-val-container');
  if (val === 'custom') {
    container.classList.remove('hidden');
  } else {
    container.classList.add('hidden');
  }
}

function runHandleMissingValues() {
  const col = document.getElementById('clean-missing-col').value;
  const strategy = document.getElementById('clean-missing-strategy').value;
  
  if (!col) return;
  pushToUndoStack();

  let replacementValue = "";
  const stats = calculateColumnStats(col);

  if (strategy === 'drop') {
    const initialCount = AppState.activeDataset.length;
    AppState.activeDataset = AppState.activeDataset.filter(row => {
      const val = row[col];
      return val !== undefined && val !== null && val.toString().trim() !== "";
    });
    const droppedCount = initialCount - AppState.activeDataset.length;
    logOperation("Null Imputation", `Dropped ${droppedCount} rows containing blank entries in column [${col}].`, false);
    showNotification("Data Imputed", `Successfully purged ${droppedCount} rows.`);
    updateStatusIndicators();
    refreshCleaningPage();
    return;
  } else if (strategy === 'mean') {
    if (AppState.columnTypes[col] !== 'Numeric' || stats.mean === null) {
      alert("Error: Imputation strategy 'Mean' is only supported for Numeric variables.");
      return;
    }
    replacementValue = stats.mean.toFixed(4);
  } else if (strategy === 'median') {
    if (AppState.columnTypes[col] !== 'Numeric' || stats.median === null) {
      alert("Error: Imputation strategy 'Median' is only supported for Numeric variables.");
      return;
    }
    replacementValue = stats.median.toFixed(4);
  } else if (strategy === 'mode') {
    // Calculate most frequent
    const counts = {};
    let modeVal = "";
    let max = 0;
    AppState.activeDataset.forEach(row => {
      const v = row[col];
      if (v !== "") {
        counts[v] = (counts[v] || 0) + 1;
        if (counts[v] > max) {
          max = counts[v];
          modeVal = v;
        }
      }
    });
    replacementValue = modeVal;
  } else if (strategy === 'custom') {
    replacementValue = document.getElementById('clean-missing-custom-val').value.trim();
  }

  let counter = 0;
  AppState.activeDataset.forEach(row => {
    if (row[col] === undefined || row[col] === null || row[col].toString().trim() === "") {
      row[col] = replacementValue;
      counter++;
    }
  });

  logOperation("Null Imputation", `Replaced ${counter} empty values in column [${col}] with calculated strategy value: [${replacementValue}].`, false);
  updateStatusIndicators();
  refreshCleaningPage();
  showNotification("Data Imputed", `Replaced ${counter} missing values successfully.`);
}

// Operation 3: Drop Columns
function runDropColumn() {
  const col = document.getElementById('clean-drop-col').value;
  if (!col) return;

  const executeDrop = () => {
    pushToUndoStack();
    AppState.columns = AppState.columns.filter(c => c !== col);
    
    // Clear types
    delete AppState.columnTypes[col];
    
    // Remove properties in rows
    AppState.activeDataset.forEach(row => delete row[col]);

    logOperation("Drop Column", `Deleted column [${col}] completely from the dataset grid.`, false);
    updateStatusIndicators();
    refreshCleaningPage();
    showNotification("Column Purged", `Deleted column "${col}" successfully.`);
  };

  if (AppState.settings.warnDelete) {
    showConfirmModal(`Warning: Are you sure you want to permanently delete the column "${col}" from the working database?`, executeDrop);
  } else {
    executeDrop();
  }
}

// Operation 4: Rename Variable
function runRenameColumn() {
  const col = document.getElementById('clean-rename-target').value;
  const newName = document.getElementById('clean-rename-new').value.trim();

  if (!col || newName === "") return;
  if (AppState.columns.includes(newName)) {
    alert("Error: A column with that name already exists in the dataset.");
    return;
  }

  pushToUndoStack();
  
  // Replace in column array
  const idx = AppState.columns.indexOf(col);
  AppState.columns[idx] = newName;

  // Replace type mapping
  AppState.columnTypes[newName] = AppState.columnTypes[col];
  delete AppState.columnTypes[col];

  // Modify row objects
  AppState.activeDataset.forEach(row => {
    row[newName] = row[col];
    delete row[col];
  });

  logOperation("Rename Column", `Renamed column label [${col}] to new header label [${newName}].`, false);
  document.getElementById('clean-rename-new').value = '';
  updateStatusIndicators();
  refreshCleaningPage();
  showNotification("Column Renamed", `Column header changed to "${newName}" successfully.`);
}

// Operation 5: Replace values
function runReplaceValue() {
  const col = document.getElementById('clean-replace-col').value;
  const findVal = document.getElementById('clean-replace-find').value;
  const subVal = document.getElementById('clean-replace-sub').value;

  if (!col) return;
  pushToUndoStack();

  let count = 0;
  AppState.activeDataset.forEach(row => {
    if (row[col] !== undefined && row[col].toString() === findVal) {
      row[col] = subVal;
      count++;
    }
  });

  logOperation("Replace Value", `Substituted all ${count} occurrences of cell entry [${findVal}] with [${subVal}] in column [${col}].`, false);
  document.getElementById('clean-replace-find').value = '';
  document.getElementById('clean-replace-sub').value = '';
  updateStatusIndicators();
  refreshCleaningPage();
  showNotification("Substitutions Done", `Successfully altered ${count} cells.`);
}

// Operation 6: Trim and Case formats
function runStringStandardize() {
  const col = document.getElementById('clean-string-col').value;
  const op = document.getElementById('clean-string-op').value;

  if (!col) return;
  pushToUndoStack();

  let count = 0;
  AppState.activeDataset.forEach(row => {
    if (row[col] !== undefined && row[col] !== null) {
      const orig = row[col].toString();
      let modified = orig;
      
      if (op === 'trim') modified = orig.trim();
      else if (op === 'upper') modified = orig.toUpperCase();
      else if (op === 'lower') modified = orig.toLowerCase();
      else if (op === 'title') {
        modified = orig.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.substring(1)).join(' ');
      }

      if (orig !== modified) {
        row[col] = modified;
        count++;
      }
    }
  });

  const labelMappings = {
    'trim': 'trimmed whitespaces',
    'upper': 'converted to UPPERCASE',
    'lower': 'converted to lowercase',
    'title': 'converted to Title Case'
  };

  logOperation("String Standardize", `Successfully formatted ${count} records in column [${col}] using format rule: ${labelMappings[op]}.`, false);
  updateStatusIndicators();
  refreshCleaningPage();
  showNotification("Format Applied", `Successfully standardized strings on ${count} records.`);
}

// Operation 7: Cast Datatype
function runConvertDatatype() {
  const col = document.getElementById('clean-type-col').value;
  const target = document.getElementById('clean-type-target').value;

  if (!col) return;
  pushToUndoStack();

  AppState.columnTypes[col] = target;

  // For numeric cast, attempt conversion of cell properties
  if (target === 'Numeric') {
    AppState.activeDataset.forEach(row => {
      if (row[col] !== "") {
        const numVal = Number(row[col]);
        if (!isNaN(numVal)) {
          row[col] = numVal.toString();
        }
      }
    });
  }

  logOperation("Cast Datatype", `Forced type cast on column [${col}] into target format type [${target}].`, false);
  updateStatusIndicators();
  refreshCleaningPage();
  showNotification("Type Casted", `Successfully updated schema definitions.`);
}

// Operation 8: Outliers purge
function runRemoveOutliers() {
  const col = document.getElementById('clean-outlier-col').value;
  const multiplier = Number(document.getElementById('clean-outlier-threshold').value);

  if (!col) return;
  pushToUndoStack();

  const stats = calculateColumnStats(col);
  if (stats.q1 === null || stats.q3 === null) {
    alert("Error: Could not calculate outliers. Ensure target column contains valid sorted numbers.");
    return;
  }

  const iqr = stats.q3 - stats.q1;
  const minThreshold = stats.q1 - (multiplier * iqr);
  const maxThreshold = stats.q3 + (multiplier * iqr);

  const initialRows = AppState.activeDataset.length;
  AppState.activeDataset = AppState.activeDataset.filter(row => {
    const val = Number(row[col]);
    if (isNaN(val) || row[col] === "") return true; // Keep blanks, let null-imputer handle them
    return val >= minThreshold && val <= maxThreshold;
  });

  const removedCount = initialRows - AppState.activeDataset.length;
  logOperation("Outlier Removal", `Dropped ${removedCount} records from dataset with values in [${col}] outside thresholds: [${minThreshold.toFixed(2)} - ${maxThreshold.toFixed(2)}].`, false);
  updateStatusIndicators();
  refreshCleaningPage();
  showNotification("Outliers Dropped", `Successfully removed ${removedCount} outliers.`);
}

// ==========================================================================
// 8. Exploratory Data Analysis (EDA) Matrices
// ==========================================================================
function refreshEdaPage() {
  populateOperationDropdowns();

  // Populate data sparsity matrix
  const tableBody = document.getElementById('eda-missing-matrix-body');
  if (!tableBody) return;
  tableBody.innerHTML = '';

  if (!AppState.activeDataset || AppState.activeDataset.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center italic text-muted">Load dataset to inspect sparsity details.</td></tr>';
    return;
  }

  let index = 1;
  AppState.columns.forEach(col => {
    const type = AppState.columnTypes[col] || 'Categorical';
    const stats = calculateColumnStats(col);
    const total = AppState.activeDataset.length;
    const pop = total - stats.missingCount;
    const sparsity = total > 0 ? (stats.missingCount / total) * 100 : 0;
    
    let statusText = 'Pass';
    let statusClass = 'val-status-pill pass';
    if (sparsity > 15) {
      statusText = 'Flagged Null Rate';
      statusClass = 'val-status-pill fail';
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${index++}</td>
      <td><strong>${col}</strong></td>
      <td>${type}</td>
      <td>${pop} / ${total}</td>
      <td>${stats.missingCount}</td>
      <td>${sparsity.toFixed(1)}%</td>
      <td><span class="${statusClass}">${statusText}</span></td>
    `;
    tableBody.appendChild(tr);
  });
}

function switchEdaSubTab(tabId, btn) {
  document.querySelectorAll('.eda-subtab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');

  btn.parentNode.querySelectorAll('.xp-tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function generatePivotTable() {
  const rowCol = document.getElementById('pivot-row-select').value;
  const colCol = document.getElementById('pivot-col-select').value;
  const valCol = document.getElementById('pivot-val-select').value;
  const func = document.getElementById('pivot-func-select').value;

  const outputContainer = document.getElementById('pivot-output-container');
  if (!rowCol || !colCol || !outputContainer) return;

  outputContainer.innerHTML = '';

  // Get distinct values for Rows & Cols
  const distinctRows = [...new Set(AppState.activeDataset.map(r => r[rowCol] === "" ? "[Blank]" : r[rowCol]))].sort();
  const distinctCols = [...new Set(AppState.activeDataset.map(r => r[colCol] === "" ? "[Blank]" : r[colCol]))].sort();

  // Initialize aggregation matrix
  const matrix = {};
  distinctRows.forEach(r => {
    matrix[r] = {};
    distinctCols.forEach(c => {
      matrix[r][c] = [];
    });
  });

  // Populate values
  AppState.activeDataset.forEach(row => {
    const rVal = row[rowCol] === "" ? "[Blank]" : row[rowCol];
    const cVal = row[colCol] === "" ? "[Blank]" : row[colCol];
    const vVal = Number(row[valCol]);

    if (matrix[rVal] && matrix[rVal][cVal] !== undefined) {
      if (!isNaN(vVal)) matrix[rVal][cVal].push(vVal);
      else if (func === 'count') matrix[rVal][cVal].push(1); // count keeps running increment
    }
  });

  // Build table HTML
  let tableHtml = `<table class="classic-table"><thead><tr><th>${rowCol} \\ ${colCol}</th>`;
  distinctCols.forEach(c => {
    tableHtml += `<th>${c}</th>`;
  });
  tableHtml += '<th>Grand Total</th></tr></thead><tbody>';

  distinctRows.forEach(r => {
    tableHtml += `<tr><td><strong>${r}</strong></td>`;
    let rowValues = [];
    distinctCols.forEach(c => {
      const arr = matrix[r][c];
      const resVal = aggregateValues(arr, func);
      tableHtml += `<td>${resVal !== null ? resVal.toFixed(2) : '0.00'}</td>`;
      if (resVal !== null) rowValues.push(resVal);
    });

    const rowTotal = aggregateValues(rowValues, func === 'count' ? 'sum' : func);
    tableHtml += `<td><strong>${rowTotal !== null ? rowTotal.toFixed(2) : '0.00'}</strong></td></tr>`;
  });

  tableHtml += '</tbody></table>';
  outputContainer.innerHTML = tableHtml;
}

function generateGroupByTable() {
  const groupCol = document.getElementById('groupby-col-select').value;
  const targetCol = document.getElementById('groupby-target-select').value;
  const func = document.getElementById('groupby-func-select').value;

  const outputContainer = document.getElementById('groupby-output-container');
  if (!groupCol || !targetCol || !outputContainer) return;

  outputContainer.innerHTML = '';

  const groups = {};
  AppState.activeDataset.forEach(row => {
    const gVal = row[groupCol] === "" ? "[Blank]" : row[groupCol];
    const tVal = Number(row[targetCol]);
    if (!groups[gVal]) groups[gVal] = [];
    if (!isNaN(tVal)) groups[gVal].push(tVal);
  });

  let tableHtml = `<table class="classic-table"><thead><tr><th>Group (${groupCol})</th><th>Aggregated ${func.toUpperCase()} (${targetCol})</th><th>Record Count</th></tr></thead><tbody>`;

  Object.entries(groups).sort().forEach(([grp, values]) => {
    const aggregated = aggregateValues(values, func);
    tableHtml += `
      <tr>
        <td><strong>${grp}</strong></td>
        <td>${aggregated !== null ? aggregated.toFixed(2) : '0.00'}</td>
        <td>${values.length}</td>
      </tr>
    `;
  });

  tableHtml += '</tbody></table>';
  outputContainer.innerHTML = tableHtml;
}

function aggregateValues(arr, func) {
  if (arr.length === 0) return null;
  if (func === 'count') return arr.length;
  if (func === 'sum') return arr.reduce((a, b) => a + b, 0);
  if (func === 'mean') return arr.reduce((a, b) => a + b, 0) / arr.length;
  if (func === 'min') return Math.min(...arr);
  if (func === 'max') return Math.max(...arr);
  return null;
}

// ==========================================================================
// 9. Statistical Visualizations (Canvas Drawing Engine)
// ==========================================================================
function refreshVisualizationsPage() {
  populateOperationDropdowns();

  // Render chart
  renderActiveChart();
}

function handleChartTypeChange() {
  const chartType = document.getElementById('vis-chart-type').value;
  const yContainer = document.getElementById('vis-y-select-container');
  const xLabel = document.getElementById('vis-x-label');

  if (chartType === 'bar' || chartType === 'pie' || chartType === 'histogram' || chartType === 'boxplot') {
    yContainer.classList.add('hidden');
    xLabel.innerText = "Target Analysis Column:";
  } else {
    yContainer.classList.remove('hidden');
    xLabel.innerText = "X Axis Column (Independent):";
  }

  renderActiveChart();
}

function handleVisFilterColChange() {
  const col = document.getElementById('vis-filter-col').value;
  const valContainer = document.getElementById('vis-filter-val-container');
  const valSelect = document.getElementById('vis-filter-val');

  if (col === "") {
    valContainer.classList.add('hidden');
  } else {
    valContainer.classList.remove('hidden');
    valSelect.innerHTML = '';
    const distinct = [...new Set(AppState.activeDataset.map(r => r[col] === "" ? "[Blank]" : r[col]))].sort();
    distinct.forEach(v => {
      valSelect.innerHTML += `<option value="${v}">${v}</option>`;
    });
  }

  renderActiveChart();
}

function renderActiveChart() {
  const canvas = document.getElementById('vis-chart-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const legendBox = document.getElementById('vis-chart-legend');
  legendBox.innerHTML = '';

  if (!AppState.activeDataset || AppState.activeDataset.length === 0) {
    ctx.font = "italic 12px Tahoma";
    ctx.fillStyle = "#666";
    ctx.fillText("Please load dataset to draw graphics.", 220, 200);
    return;
  }

  const chartType = document.getElementById('vis-chart-type').value;
  const colX = document.getElementById('vis-x-select').value;
  const colY = document.getElementById('vis-y-select').value;

  if (!colX) return;

  // Filter dataset based on visualizations options
  const filterCol = document.getElementById('vis-filter-col').value;
  const filterVal = document.getElementById('vis-filter-val').value;
  let datasetToUse = AppState.activeDataset;

  if (filterCol !== "" && filterVal !== "") {
    datasetToUse = AppState.activeDataset.filter(r => {
      const v = r[filterCol] === "" ? "[Blank]" : r[filterCol];
      return v.toString() === filterVal;
    });
  }

  if (datasetToUse.length === 0) {
    ctx.font = "italic 11px Tahoma";
    ctx.fillStyle = "#A80000";
    ctx.fillText("No data records match visual subset filter parameters.", 200, 200);
    return;
  }

  // Draw border outline around Canvas viewport
  ctx.strokeStyle = "#808080";
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, canvas.width, canvas.height);

  // Router for canvas drawer functions
  if (chartType === 'bar') drawBarChart(ctx, datasetToUse, colX, canvas);
  if (chartType === 'histogram') drawHistogram(ctx, datasetToUse, colX, canvas);
  if (chartType === 'scatter') drawScatterPlot(ctx, datasetToUse, colX, colY, canvas);
  if (chartType === 'line') drawLinePlot(ctx, datasetToUse, colX, colY, canvas);
  if (chartType === 'pie') drawPieChart(ctx, datasetToUse, colX, canvas, legendBox);
  if (chartType === 'boxplot') drawBoxPlot(ctx, datasetToUse, colX, canvas);
  if (chartType === 'heatmap') drawCorrelationHeatmap(ctx, canvas);
}

// Chart 1: Bar Charts
function drawBarChart(ctx, data, col, canvas) {
  const counts = {};
  data.forEach(r => {
    const val = r[col] === "" ? "[Blank]" : r[col];
    counts[val] = (counts[val] || 0) + 1;
  });

  const entries = Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0, 10);
  const maxVal = Math.max(...entries.map(e => e[1]));

  const padding = 50;
  const chartWidth = canvas.width - (padding * 2);
  const chartHeight = canvas.height - (padding * 2) - 20;

  // Draw axes
  ctx.beginPath();
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1.5;
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, canvas.height - padding);
  ctx.lineTo(canvas.width - padding, canvas.height - padding);
  ctx.stroke();

  // Title
  ctx.font = "bold 12px Tahoma";
  ctx.fillStyle = "#003399";
  ctx.textAlign = "center";
  ctx.fillText(`Bar Chart - Distribution of ${col}`, canvas.width / 2, 25);

  const barCount = entries.length;
  const gap = 12;
  const barWidth = (chartWidth - (gap * (barCount - 1))) / barCount;

  entries.forEach(([label, val], idx) => {
    const barHeight = maxVal > 0 ? (val / maxVal) * chartHeight : 0;
    const x = padding + (idx * (barWidth + gap));
    const y = canvas.height - padding - barHeight;

    // Draw solid bar (Windows XP blue)
    ctx.fillStyle = "#3A93FF";
    ctx.fillRect(x, y, barWidth, barHeight);
    
    // Outset bevel styling around bar
    ctx.strokeStyle = "#002266";
    ctx.strokeRect(x, y, barWidth, barHeight);
    
    // Draw label
    ctx.fillStyle = "#000";
    ctx.font = "9px Tahoma";
    ctx.textAlign = "center";
    
    // Abbreviate label if too long
    const shortLabel = label.length > 8 ? label.substring(0, 7) + '..' : label;
    ctx.fillText(shortLabel, x + (barWidth / 2), canvas.height - padding + 15);
    ctx.fillText(val, x + (barWidth / 2), y - 5);
  });
}

// Chart 2: Histogram (Frequency distribution)
function drawHistogram(ctx, data, col, canvas) {
  const values = data.map(r => Number(r[col])).filter(v => !isNaN(v));
  if (values.length === 0) {
    ctx.font = "italic 11px Tahoma";
    ctx.fillStyle = "#800";
    ctx.fillText("Selected column contains no valid numeric values.", 200, 200);
    return;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const binCount = 8;
  const range = max - min;
  const binWidthSize = range / binCount;

  const bins = new Array(binCount).fill(0);
  values.forEach(v => {
    let binIdx = Math.floor((v - min) / binWidthSize);
    if (binIdx >= binCount) binIdx = binCount - 1;
    if (binIdx < 0) binIdx = 0;
    bins[binIdx]++;
  });

  const maxVal = Math.max(...bins);
  const padding = 55;
  const chartWidth = canvas.width - (padding * 2);
  const chartHeight = canvas.height - (padding * 2) - 20;

  // Draw axes
  ctx.beginPath();
  ctx.strokeStyle = "#000";
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, canvas.height - padding);
  ctx.lineTo(canvas.width - padding, canvas.height - padding);
  ctx.stroke();

  // Title
  ctx.font = "bold 12px Tahoma";
  ctx.fillStyle = "#003399";
  ctx.textAlign = "center";
  ctx.fillText(`Histogram - Continuous distribution of ${col}`, canvas.width / 2, 25);

  const barWidth = chartWidth / binCount;

  bins.forEach((val, idx) => {
    const barHeight = maxVal > 0 ? (val / maxVal) * chartHeight : 0;
    const x = padding + (idx * barWidth);
    const y = canvas.height - padding - barHeight;

    ctx.fillStyle = "#107C41"; // success green for continuous
    ctx.fillRect(x, y, barWidth, barHeight);
    ctx.strokeStyle = "#003311";
    ctx.strokeRect(x, y, barWidth, barHeight);

    // X coordinates indicators
    const binMinVal = min + (idx * binWidthSize);
    ctx.fillStyle = "#000";
    ctx.font = "8px Tahoma";
    ctx.textAlign = "center";
    ctx.fillText(binMinVal.toFixed(1), x, canvas.height - padding + 15);
    ctx.fillText(val, x + (barWidth / 2), y - 5);
  });
  
  // Draw final tick coordinate
  ctx.fillText(max.toFixed(1), padding + chartWidth, canvas.height - padding + 15);
}

// Chart 3: Scatter Plot
function drawScatterPlot(ctx, data, colX, colY, canvas) {
  const points = [];
  data.forEach(r => {
    const x = Number(r[colX]);
    const y = Number(r[colY]);
    if (!isNaN(x) && !isNaN(y)) {
      points.push({x, y});
    }
  });

  if (points.length === 0) {
    ctx.font = "italic 11px Tahoma";
    ctx.fillStyle = "#800";
    ctx.fillText("Ensure both axes selected contain valid numeric columns.", 180, 200);
    return;
  }

  const xVals = points.map(p => p.x);
  const yVals = points.map(p => p.y);
  
  const minX = Math.min(...xVals);
  const maxX = Math.max(...xVals);
  const minY = Math.min(...yVals);
  const maxY = Math.max(...yVals);

  const padding = 60;
  const chartWidth = canvas.width - (padding * 2);
  const chartHeight = canvas.height - (padding * 2) - 20;

  // Draw axes
  ctx.beginPath();
  ctx.strokeStyle = "#000";
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, canvas.height - padding);
  ctx.lineTo(canvas.width - padding, canvas.height - padding);
  ctx.stroke();

  // Title
  ctx.font = "bold 12px Tahoma";
  ctx.fillStyle = "#003399";
  ctx.textAlign = "center";
  ctx.fillText(`Scatter Plot - ${colX} vs ${colY}`, canvas.width / 2, 25);

  // Axes Labels
  ctx.font = "9px Tahoma";
  ctx.fillStyle = "#000";
  ctx.fillText(colX, canvas.width / 2, canvas.height - 15);
  
  ctx.save();
  ctx.translate(15, canvas.height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(colY, 0, 0);
  ctx.restore();

  // Draw grid ticks
  ctx.textAlign = "right";
  ctx.fillText(minY.toFixed(1), padding - 8, canvas.height - padding);
  ctx.fillText(maxY.toFixed(1), padding - 8, padding + 10);

  ctx.textAlign = "center";
  ctx.fillText(minX.toFixed(1), padding, canvas.height - padding + 15);
  ctx.fillText(maxX.toFixed(1), padding + chartWidth, canvas.height - padding + 15);

  // Draw points
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;

  ctx.fillStyle = "#E86C00"; // Orange scatter dots
  points.forEach(p => {
    const cx = padding + (((p.x - minX) / rangeX) * chartWidth);
    const cy = canvas.height - padding - (((p.y - minY) / rangeY) * chartHeight);
    
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#000";
    ctx.stroke();
  });
}

// Chart 4: Line Plot
function drawLinePlot(ctx, data, colX, colY, canvas) {
  const points = [];
  data.forEach((r, idx) => {
    const x = Number(idx + 1); // default index
    const y = Number(r[colY]);
    if (!isNaN(y)) {
      points.push({x, y});
    }
  });

  if (points.length === 0) {
    ctx.font = "italic 11px Tahoma";
    ctx.fillStyle = "#800";
    ctx.fillText("Ensure target Y axis contains valid numeric column data.", 180, 200);
    return;
  }

  const yVals = points.map(p => p.y);
  const minY = Math.min(...yVals);
  const maxY = Math.max(...yVals);

  const padding = 55;
  const chartWidth = canvas.width - (padding * 2);
  const chartHeight = canvas.height - (padding * 2) - 20;

  // Draw axes
  ctx.beginPath();
  ctx.strokeStyle = "#000";
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, canvas.height - padding);
  ctx.lineTo(canvas.width - padding, canvas.height - padding);
  ctx.stroke();

  // Title
  ctx.font = "bold 12px Tahoma";
  ctx.fillStyle = "#003399";
  ctx.textAlign = "center";
  ctx.fillText(`Line Plot - Trends of ${colY}`, canvas.width / 2, 25);

  const rangeY = maxY - minY || 1;
  const stepX = chartWidth / (points.length - 1 || 1);

  ctx.beginPath();
  ctx.strokeStyle = "#0055EA";
  ctx.lineWidth = 2;

  points.forEach((p, idx) => {
    const cx = padding + (idx * stepX);
    const cy = canvas.height - padding - (((p.y - minY) / rangeY) * chartHeight);
    
    if (idx === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();

  // Draw tick labels
  ctx.font = "9px Tahoma";
  ctx.fillStyle = "#000";
  ctx.textAlign = "right";
  ctx.fillText(minY.toFixed(1), padding - 8, canvas.height - padding);
  ctx.fillText(maxY.toFixed(1), padding - 8, padding + 10);

  ctx.textAlign = "center";
  ctx.fillText("Start", padding, canvas.height - padding + 15);
  ctx.fillText("End", padding + chartWidth, canvas.height - padding + 15);
}

// Chart 5: Pie Charts
function drawPieChart(ctx, data, col, canvas, legendBox) {
  const counts = {};
  data.forEach(r => {
    const val = r[col] === "" ? "[Blank]" : r[col];
    counts[val] = (counts[val] || 0) + 1;
  });

  const entries = Object.entries(counts).sort((a,b) => b[1] - a[1]);
  const total = data.length;

  const centerX = canvas.width / 2 - 60;
  const centerY = canvas.height / 2 + 10;
  const radius = Math.min(canvas.width, canvas.height) / 2.8;

  // Title
  ctx.font = "bold 12px Tahoma";
  ctx.fillStyle = "#003399";
  ctx.textAlign = "center";
  ctx.fillText(`Pie Chart - Share of ${col}`, canvas.width / 2, 25);

  const colors = [
    '#3A93FF', '#107C41', '#E86C00', '#A80000', '#D6E4FC', 
    '#FFFF7F', '#C0C0C0', '#FF80DF', '#80FFFF', '#CC99FF'
  ];

  let currentAngle = -Math.PI / 2;

  entries.forEach(([label, val], idx) => {
    const sliceAngle = (val / total) * 2 * Math.PI;
    const color = colors[idx % colors.length];

    // Draw Arc slice
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.stroke();

    currentAngle += sliceAngle;

    // Output to Legend
    const pct = ((val / total) * 100).toFixed(1);
    legendBox.innerHTML += `
      <div class="legend-item">
        <div class="legend-color-box" style="background-color: ${color};"></div>
        <span><strong>${label}</strong>: ${val} (${pct}%)</span>
      </div>
    `;
  });
}

// Chart 6: Box Plot
function drawBoxPlot(ctx, data, col, canvas) {
  const values = data.map(r => Number(r[col])).filter(v => !isNaN(v));
  if (values.length === 0) {
    ctx.font = "italic 11px Tahoma";
    ctx.fillStyle = "#800";
    ctx.fillText("Target analysis column contains no numeric items.", 180, 200);
    return;
  }

  const stats = calculateColumnStats(col);
  if (stats.q1 === null || stats.q3 === null) return;

  const min = stats.min;
  const max = stats.max;
  const q1 = stats.q1;
  const median = stats.median;
  const q3 = stats.q3;

  const padding = 60;
  const chartHeight = canvas.height - (padding * 2) - 20;
  const scaleRange = max - min || 1;

  // Title
  ctx.font = "bold 12px Tahoma";
  ctx.fillStyle = "#003399";
  ctx.textAlign = "center";
  ctx.fillText(`Box & Whisker Plot - ${col}`, canvas.width / 2, 25);

  const cx = canvas.width / 2;
  const getBoxY = (v) => canvas.height - padding - (((v - min) / scaleRange) * chartHeight);

  const yMin = getBoxY(min);
  const yQ1 = getBoxY(q1);
  const yMed = getBoxY(median);
  const yQ3 = getBoxY(q3);
  const yMax = getBoxY(max);

  // Draw whisker line
  ctx.beginPath();
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1.5;
  ctx.moveTo(cx, yMin);
  ctx.lineTo(cx, yMax);
  ctx.stroke();

  // Draw horizontal caps
  ctx.beginPath();
  ctx.moveTo(cx - 20, yMin); ctx.lineTo(cx + 20, yMin);
  ctx.moveTo(cx - 20, yMax); ctx.lineTo(cx + 20, yMax);
  ctx.stroke();

  // Draw central IQR box
  ctx.fillStyle = "#EAEAE3";
  ctx.fillRect(cx - 35, yQ3, 70, yQ1 - yQ3);
  ctx.strokeStyle = "#000";
  ctx.strokeRect(cx - 35, yQ3, 70, yQ1 - yQ3);

  // Draw median line
  ctx.beginPath();
  ctx.strokeStyle = "#A80000";
  ctx.lineWidth = 2.5;
  ctx.moveTo(cx - 35, yMed);
  ctx.lineTo(cx + 35, yMed);
  ctx.stroke();

  // Draw ticks labels
  ctx.font = "9px Tahoma";
  ctx.fillStyle = "#000";
  ctx.textAlign = "left";
  ctx.fillText(`Max: ${max.toFixed(2)}`, cx + 45, yMax);
  ctx.fillText(`Q3: ${q3.toFixed(2)}`, cx + 45, yQ3);
  ctx.fillText(`Med: ${median.toFixed(2)}`, cx + 45, yMed);
  ctx.fillText(`Q1: ${q1.toFixed(2)}`, cx + 45, yQ1);
  ctx.fillText(`Min: ${min.toFixed(2)}`, cx + 45, yMin);
}

// Chart 7: Correlation Heatmap (Fixed Layout for numeric columns)
function drawCorrelationHeatmap(ctx, canvas) {
  // Find all active numeric columns
  const numericCols = AppState.columns.filter(c => AppState.columnTypes[c] === 'Numeric').slice(0, 5);

  if (numericCols.length < 2) {
    ctx.font = "italic 11px Tahoma";
    ctx.fillStyle = "#800";
    ctx.fillText("Correlation heatmap requires at least 2 Numeric columns.", 180, 200);
    return;
  }

  // Title
  ctx.font = "bold 12px Tahoma";
  ctx.fillStyle = "#003399";
  ctx.textAlign = "center";
  ctx.fillText("Numeric Variable Correlation Matrix", canvas.width / 2, 25);

  const n = numericCols.length;
  const padding = 75;
  const boxSize = (canvas.width - (padding * 2) - 40) / n;

  // Draw cells
  numericCols.forEach((colRow, rIdx) => {
    numericCols.forEach((colCol, cIdx) => {
      // Calculate correlation coeff
      const r = calculateCorrelationCoeff(colRow, colCol);
      const cx = padding + (cIdx * boxSize);
      const cy = padding + (rIdx * boxSize);

      // Color mapping: red for negative, blue for positive, white for 0
      let rHex = 255;
      let gHex = 255;
      let bHex = 255;

      if (r > 0) {
        gHex = Math.round(255 * (1 - r));
        rHex = Math.round(255 * (1 - r));
      } else {
        gHex = Math.round(255 * (1 + r));
        bHex = Math.round(255 * (1 + r));
      }

      ctx.fillStyle = `rgb(${rHex}, ${gHex}, ${bHex})`;
      ctx.fillRect(cx, cy, boxSize, boxSize);
      ctx.strokeStyle = "#808080";
      ctx.strokeRect(cx, cy, boxSize, boxSize);

      // Value label
      ctx.font = "bold 10px Tahoma";
      ctx.fillStyle = Math.abs(r) > 0.5 ? "#FFF" : "#000";
      ctx.textAlign = "center";
      ctx.fillText(r.toFixed(2), cx + (boxSize / 2), cy + (boxSize / 2) + 4);
    });

    // Label coordinates
    ctx.font = "9px Tahoma";
    ctx.fillStyle = "#000";
    ctx.textAlign = "right";
    
    const shortLabel = colRow.length > 10 ? colRow.substring(0, 9) + '..' : colRow;
    ctx.fillText(shortLabel, padding - 8, padding + (rIdx * boxSize) + (boxSize / 2) + 4);
    
    ctx.save();
    ctx.translate(padding + (rIdx * boxSize) + (boxSize / 2), padding - 8);
    ctx.rotate(-Math.PI / 4);
    ctx.textAlign = "left";
    ctx.fillText(shortLabel, 0, 0);
    ctx.restore();
  });
}

function calculateCorrelationCoeff(col1, col2) {
  if (col1 === col2) return 1.0;
  
  const vals1 = [];
  const vals2 = [];
  
  AppState.activeDataset.forEach(row => {
    const v1 = Number(row[col1]);
    const v2 = Number(row[col2]);
    if (!isNaN(v1) && !isNaN(v2)) {
      vals1.push(v1);
      vals2.push(v2);
    }
  });

  if (vals1.length === 0) return 0.0;

  const mean1 = vals1.reduce((a,b)=>a+b,0) / vals1.length;
  const mean2 = vals2.reduce((a,b)=>a+b,0) / vals2.length;

  let num = 0;
  let den1 = 0;
  let den2 = 0;

  for (let i = 0; i < vals1.length; i++) {
    const diff1 = vals1[i] - mean1;
    const diff2 = vals2[i] - mean2;
    num += diff1 * diff2;
    den1 += diff1 * diff1;
    den2 += diff2 * diff2;
  }

  if (den1 === 0 || den2 === 0) return 0.0;
  return num / Math.sqrt(den1 * den2);
}

function downloadChartCanvas() {
  const canvas = document.getElementById('vis-chart-canvas');
  if (!canvas) return;

  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement('a');
  link.download = `dataprep_chart_${Date.now()}.png`;
  link.href = dataUrl;
  link.click();
}

// ==========================================================================
// 10. Feature Engineering Workspace
// ==========================================================================
function refreshFeaturePage() {
  populateOperationDropdowns();

  // Populate list of engineered features
  const list = document.getElementById('engineered-cols-list');
  list.innerHTML = '';
  if (AppState.engineeredColumns.length === 0) {
    list.innerHTML = '<li class="timeline-empty" style="padding: 0;">No custom engineered features yet.</li>';
  } else {
    AppState.engineeredColumns.forEach(c => {
      const li = document.createElement('li');
      li.className = 'feat-pill';
      li.innerHTML = `<span><strong>${c.col}</strong> (${c.type})</span><span class="feat-pill-remove" onclick="removeEngineeredFeature('${c.col}')">✕</span>`;
      list.appendChild(li);
    });
  }
}

function handleFeatTypeChange(val) {
  document.querySelectorAll('.feature-subpanel').forEach(p => p.classList.remove('active'));
  document.getElementById(`feat-panel-${val}`).classList.add('active');
}

function previewFeatureTransform() {
  const fType = document.getElementById('feat-type-select').value;
  const container = document.getElementById('feature-preview-container');
  if (!container) return;

  container.innerHTML = '';
  let previewData = [];
  let colNames = [];

  if (fType === 'encode') {
    const col = document.getElementById('feat-encode-col').value;
    if (!col) return;

    const values = AppState.activeDataset.map(r => r[col] === "" ? "[Blank]" : r[col]);
    const distinct = [...new Set(values)].sort().slice(0, 4); // Limit preview columns
    colNames = [col, ...distinct.map(v => `${col}_${v}`)];

    previewData = AppState.activeDataset.slice(0, 6).map(row => {
      const obj = { [col]: row[col] };
      distinct.forEach(v => {
        obj[`${col}_${v}`] = row[col] === v ? "1" : "0";
      });
      return obj;
    });
  } else if (fType === 'scale') {
    const col = document.getElementById('feat-scale-col').value;
    const range = document.getElementById('feat-scale-range').value;
    if (!col) return;

    const stats = calculateColumnStats(col);
    if (stats.min === null || stats.max === null) return;
    const scaleName = `${col}_scaled`;
    colNames = [col, scaleName];

    previewData = AppState.activeDataset.slice(0, 6).map(row => {
      const v = Number(row[col]);
      let scaled = "";
      if (!isNaN(v)) {
        if (range === 'minmax') {
          const delta = stats.max - stats.min || 1;
          scaled = ((v - stats.min) / delta).toFixed(4);
        } else {
          scaled = stats.stdDev > 0 ? ((v - stats.mean) / stats.stdDev).toFixed(4) : "0.0000";
        }
      }
      return { [col]: row[col], [scaleName]: scaled };
    });
  } else if (fType === 'binning') {
    const col = document.getElementById('feat-bin-col').value;
    const bins = Number(document.getElementById('feat-bin-count').value);
    if (!col) return;

    const binName = `${col}_binned`;
    colNames = [col, binName];

    const stats = calculateColumnStats(col);
    const delta = (stats.max - stats.min) / bins;

    previewData = AppState.activeDataset.slice(0, 6).map(row => {
      const v = Number(row[col]);
      let binLbl = "[Blank]";
      if (!isNaN(v)) {
        let binIdx = Math.floor((v - stats.min) / delta);
        if (binIdx >= bins) binIdx = bins - 1;
        binLbl = `Bin ${binIdx + 1} (${(stats.min + binIdx*delta).toFixed(1)} - ${(stats.min + (binIdx+1)*delta).toFixed(1)})`;
      }
      return { [col]: row[col], [binName]: binLbl };
    });
  } else if (fType === 'text') {
    const col = document.getElementById('feat-text-col').value;
    if (!col) return;

    const newCol = `${col}_len`;
    colNames = [col, newCol];

    previewData = AppState.activeDataset.slice(0, 6).map(row => {
      return { [col]: row[col], [newCol]: row[col] ? row[col].toString().length.toString() : "0" };
    });
  } else if (fType === 'date') {
    const col = document.getElementById('feat-date-col').value;
    const extract = document.getElementById('feat-date-extract').value;
    if (!col) return;

    const newCol = `${col}_${extract}`;
    colNames = [col, newCol];

    previewData = AppState.activeDataset.slice(0, 6).map(row => {
      const d = new Date(row[col]);
      let val = "";
      if (!isNaN(d.getTime())) {
        if (extract === 'year') val = d.getFullYear().toString();
        else if (extract === 'month') val = (d.getMonth() + 1).toString();
        else if (extract === 'day') val = d.getDate().toString();
        else if (extract === 'weekday') val = d.getDay().toString();
      }
      return { [col]: row[col], [newCol]: val };
    });
  }

  // Output table preview
  let html = '<table class="classic-table"><thead><tr>';
  colNames.forEach(c => html += `<th>${c}</th>`);
  html += '</tr></thead><tbody>';

  previewData.forEach(row => {
    html += '<tr>';
    colNames.forEach(c => {
      html += `<td>${row[c]}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';

  container.innerHTML = html;
}

function applyFeatureTransform() {
  const fType = document.getElementById('feat-type-select').value;
  pushToUndoStack();

  let colsAdded = [];

  if (fType === 'encode') {
    const col = document.getElementById('feat-encode-col').value;
    if (!col) return;

    const distinct = [...new Set(AppState.activeDataset.map(r => r[col] === "" ? "Blank" : r[col]))].sort();
    distinct.forEach(v => {
      const newCol = `${col}_${v.replace(/[^a-zA-Z0-9]/g, '_')}`;
      if (!AppState.columns.includes(newCol)) {
        AppState.columns.push(newCol);
        AppState.columnTypes[newCol] = 'Numeric';
        colsAdded.push(newCol);
      }
      AppState.activeDataset.forEach(row => {
        row[newCol] = (row[col] === v || (v === 'Blank' && row[col] === "")) ? "1" : "0";
      });
    });
    logOperation("One-Hot Encoding", `Created indicator features for distinct categories in column [${col}].`, false);
  } else if (fType === 'scale') {
    const col = document.getElementById('feat-scale-col').value;
    const range = document.getElementById('feat-scale-range').value;
    if (!col) return;

    const newCol = `${col}_scaled`;
    if (!AppState.columns.includes(newCol)) {
      AppState.columns.push(newCol);
      AppState.columnTypes[newCol] = 'Numeric';
      colsAdded.push(newCol);
    }

    const stats = calculateColumnStats(col);
    AppState.activeDataset.forEach(row => {
      const v = Number(row[col]);
      if (isNaN(v) || row[col] === "") {
        row[newCol] = "";
      } else {
        if (range === 'minmax') {
          const delta = stats.max - stats.min || 1;
          row[newCol] = ((v - stats.min) / delta).toFixed(5);
        } else {
          row[newCol] = stats.stdDev > 0 ? ((v - stats.mean) / stats.stdDev).toFixed(5) : "0.00000";
        }
      }
    });
    logOperation("Scale Features", `Calculated scaling metrics to fit continuous values of [${col}] into normalized range.`, false);
  } else if (fType === 'binning') {
    const col = document.getElementById('feat-bin-col').value;
    const bins = Number(document.getElementById('feat-bin-count').value);
    if (!col) return;

    const newCol = `${col}_binned`;
    if (!AppState.columns.includes(newCol)) {
      AppState.columns.push(newCol);
      AppState.columnTypes[newCol] = 'Categorical';
      colsAdded.push(newCol);
    }

    const stats = calculateColumnStats(col);
    const delta = (stats.max - stats.min) / bins;

    AppState.activeDataset.forEach(row => {
      const v = Number(row[col]);
      if (isNaN(v) || row[col] === "") {
        row[newCol] = "";
      } else {
        let idx = Math.floor((v - stats.min) / delta);
        if (idx >= bins) idx = bins - 1;
        row[newCol] = `Bin ${idx + 1}`;
      }
    });
    logOperation("Feature Binning", `Created categorical ranges dividing numeric column [${col}] into ${bins} buckets.`, false);
  } else if (fType === 'text') {
    const col = document.getElementById('feat-text-col').value;
    if (!col) return;

    const newCol = `${col}_len`;
    if (!AppState.columns.includes(newCol)) {
      AppState.columns.push(newCol);
      AppState.columnTypes[newCol] = 'Numeric';
      colsAdded.push(newCol);
    }

    AppState.activeDataset.forEach(row => {
      row[newCol] = row[col] ? row[col].toString().length.toString() : "0";
    });
    logOperation("Text Features", `Generated character length column for string values of [${col}].`, false);
  } else if (fType === 'date') {
    const col = document.getElementById('feat-date-col').value;
    const extract = document.getElementById('feat-date-extract').value;
    if (!col) return;

    const newCol = `${col}_${extract}`;
    if (!AppState.columns.includes(newCol)) {
      AppState.columns.push(newCol);
      AppState.columnTypes[newCol] = 'Numeric';
      colsAdded.push(newCol);
    }

    AppState.activeDataset.forEach(row => {
      const d = new Date(row[col]);
      if (isNaN(d.getTime())) {
        row[newCol] = "";
      } else {
        if (extract === 'year') row[newCol] = d.getFullYear().toString();
        else if (extract === 'month') row[newCol] = (d.getMonth() + 1).toString();
        else if (extract === 'day') row[newCol] = d.getDate().toString();
        else if (extract === 'weekday') row[newCol] = d.getDay().toString();
      }
    });
    logOperation("Date Features", `Extracted calendar part (${extract}) from datetime column [${col}].`, false);
  }

  colsAdded.forEach(c => {
    AppState.engineeredColumns.push({ col: c, type: fType });
  });

  updateStatusIndicators();
  refreshFeaturePage();
  showNotification("Feature Applied", `Successfully engineered ${colsAdded.length} columns.`);
}

function removeEngineeredFeature(colName) {
  pushToUndoStack();
  AppState.columns = AppState.columns.filter(c => c !== colName);
  delete AppState.columnTypes[colName];
  AppState.activeDataset.forEach(row => delete row[colName]);

  AppState.engineeredColumns = AppState.engineeredColumns.filter(c => c.col !== colName);

  logOperation("Remove Feature", `Purged engineered column [${colName}] from dataset.`, false);
  updateStatusIndicators();
  refreshFeaturePage();
  showNotification("Feature Removed", `Column deleted successfully.`);
}

// ==========================================================================
// 11. Data Quality Rules Suite (Validation engine)
// ==========================================================================
function refreshValidationPage() {
  populateOperationDropdowns();
  renderValidationResults();
}

function handleValRuleTypeChange(val) {
  const rangeInputs = document.getElementById('val-range-inputs');
  const typeInputs = document.getElementById('val-type-inputs');
  
  rangeInputs.classList.add('hidden');
  typeInputs.classList.add('hidden');

  if (val === 'range') rangeInputs.classList.remove('hidden');
  if (val === 'pattern') typeInputs.classList.remove('hidden');
}

function addValidationRule() {
  const type = document.getElementById('val-rule-type').value;
  const col = document.getElementById('val-rule-col').value;

  if (!col) return;

  const ruleObj = {
    id: `RULE-${AppState.validationRules.length + 1}`,
    col: col,
    type: type,
    min: Number(document.getElementById('val-range-min').value),
    max: Number(document.getElementById('val-range-max').value),
    pattern: document.getElementById('val-type-match').value
  };

  AppState.validationRules.push(ruleObj);
  showNotification("Rule Created", `Added condition rule to validation list.`);
  runValidationSuite();
}

function runValidationSuite() {
  if (AppState.validationRules.length === 0) {
    document.getElementById('val-suite-status').innerText = "Status: No rules defined";
    return;
  }

  document.getElementById('val-suite-status').innerText = "Status: Executed";
  AppState.validationResults = [];

  AppState.validationRules.forEach(rule => {
    let passed = 0;
    let failed = 0;
    const total = AppState.activeDataset.length;

    AppState.activeDataset.forEach(row => {
      const val = row[rule.col];
      const isNull = (val === undefined || val === null || val.toString().trim() === "");

      let ok = true;
      if (rule.type === 'non-null') {
        ok = !isNull;
      } else if (rule.type === 'range') {
        const num = Number(val);
        ok = !isNull && !isNaN(num) && num >= rule.min && num <= rule.max;
      } else if (rule.type === 'unique') {
        // Unique requires scanning active values count
        const count = AppState.activeDataset.filter(r => r[rule.col] === val).length;
        ok = count === 1;
      } else if (rule.type === 'pattern') {
        if (isNull) ok = false;
        else {
          const str = val.toString().trim();
          if (rule.pattern === 'integer') ok = !!str.match(/^-?\d+$/);
          else if (rule.pattern === 'float') ok = !isNaN(Number(str));
          else if (rule.pattern === 'alphabetic') ok = !!str.match(/^[a-zA-Z\s]+$/);
          else if (rule.pattern === 'email') ok = !!str.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
        }
      }

      if (ok) passed++;
      else failed++;
    });

    AppState.validationResults.push({
      rule: rule,
      passed: passed,
      failed: failed,
      status: failed === 0 ? 'PASS' : 'FAIL'
    });
  });

  renderValidationResults();
}

function renderValidationResults() {
  const tableBody = document.getElementById('validation-results-table-body');
  if (!tableBody) return;

  tableBody.innerHTML = '';

  if (AppState.validationResults.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="7" class="text-center italic text-muted">Add rules on the left and click 'Run Integrity Rules Check' to view analysis.</td></tr>`;
    return;
  }

  AppState.validationResults.forEach(res => {
    const detailsMapping = {
      'non-null': 'Cannot contain empty values',
      'unique': 'Values must be unique',
      'range': `Value range constraint: ${res.rule.min} - ${res.rule.max}`,
      'pattern': `Pattern format expected: ${res.rule.pattern}`
    };

    const statusClass = res.status === 'PASS' ? 'val-status-pill pass' : 'val-status-pill fail';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${res.rule.id}</strong></td>
      <td>${res.rule.col}</td>
      <td>${res.rule.type.toUpperCase()}</td>
      <td>${detailsMapping[res.rule.type]}</td>
      <td>${res.passed}</td>
      <td><span class="${res.failed > 0 ? 'text-danger font-bold' : ''}">${res.failed}</span></td>
      <td><span class="${statusClass}">${res.status}</span></td>
    `;
    tableBody.appendChild(tr);
  });
}

function clearValidationRules() {
  AppState.validationRules = [];
  AppState.validationResults = [];
  document.getElementById('val-suite-status').innerText = "Status: Unexecuted";
  renderValidationResults();
}

// ==========================================================================
// 12. Quality Audit Reports Compiler
// ==========================================================================
function refreshReportsPage() {
  if (!AppState.activeDataset) return;

  const totalCells = AppState.activeDataset.length * AppState.columns.length;
  let missing = 0;
  AppState.activeDataset.forEach(r => {
    AppState.columns.forEach(c => {
      if (r[c] === undefined || r[c] === null || r[c].toString().trim() === "") {
        missing++;
      }
    });
  });

  const missingRate = totalCells > 0 ? missing / totalCells : 0;
  const dupCount = calculateDuplicateCount();
  const dupRatio = AppState.activeDataset.length > 0 ? dupCount / AppState.activeDataset.length : 0;
  
  const healthScore = Math.max(0, Math.round(100 - (missingRate * 150) - (dupRatio * 200)));

  // Setup header stats
  document.getElementById('report-filename').innerText = AppState.filename || "No Active Dataset";
  document.getElementById('report-quality-score').innerText = `${healthScore}%`;
  
  document.getElementById('report-rows').innerText = AppState.activeDataset.length;
  document.getElementById('report-cols').innerText = AppState.columns.length;
  document.getElementById('report-missing').innerText = missing;
  document.getElementById('report-duplicates').innerText = dupCount;
  document.getElementById('report-completeness').innerText = `${((1 - missingRate)*100).toFixed(1)}%`;
  
  let sizeBytes = 0;
  AppState.activeDataset.forEach(r => Object.keys(r).forEach(k => sizeBytes += r[k].toString().length * 2));
  document.getElementById('report-memory').innerText = `${(sizeBytes/1024).toFixed(1)} KB`;

  // Draw schema table
  const schemaBody = document.getElementById('report-schema-table-body');
  schemaBody.innerHTML = '';
  
  AppState.columns.forEach((col, idx) => {
    const stats = calculateColumnStats(col);
    const complete = ((1 - stats.missingRate)*100).toFixed(1) + '%';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><strong>${col}</strong></td>
      <td>${AppState.columnTypes[col]}</td>
      <td>${complete}</td>
      <td>${stats.uniqueCount}</td>
      <td>${stats.mean !== null ? stats.mean.toFixed(2) : '--'}</td>
    `;
    schemaBody.appendChild(tr);
  });

  // Draw operations log
  const opBody = document.getElementById('report-operations-table-body');
  opBody.innerHTML = '';
  if (AppState.operationsLog.length === 0) {
    opBody.innerHTML = '<tr><td colspan="4" class="text-center italic text-muted">No cleaning operations recorded. Raw dataset loaded.</td></tr>';
  } else {
    AppState.operationsLog.forEach(log => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>#${log.id}</td>
        <td>${log.timestamp}</td>
        <td>${log.title}</td>
        <td>${log.desc}</td>
      `;
      opBody.appendChild(tr);
    });
  }
}

function exportReportHtml() {
  const content = document.getElementById('printable-report-card').innerHTML;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>DataPrep Studio - Quality Audit Report</title>
      <style>
        body { font-family: Tahoma, Arial, sans-serif; font-size: 11px; padding: 20px; color: #000; }
        h1, h3 { color: #003399; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10px;}
        th { background: #EEE; border: 1px solid #BBB; padding: 4px; font-weight: bold; text-align: left; }
        td { border: 1px solid #DDD; padding: 4px; }
        .report-print-header { display: flex; justify-content: space-between; }
        .report-score-box { border: 2px solid #003399; padding: 8px; text-align: center; background: #DFE8F6; }
        .report-score-box .r-val { font-size: 20px; font-weight: bold; color: #003399; }
        .report-meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .report-meta-grid div { border-bottom: 1px dotted #EEE; padding: 2px 0; display: flex; justify-content: space-between; }
        .signoff-section { margin-top: 40px; }
        .signoff-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
        .sign-line { border-bottom: 1px solid #000; height: 30px; }
        .report-divider { border: none; border-top: 2px double #808080; margin: 15px 0; }
      </style>
    </head>
    <body>
      ${content}
    </body>
    </html>
  `;

  const blob = new Blob([html], { type: "text/html" });
  const link = document.createElement('a');
  link.download = `dataprep_audit_report_${Date.now()}.html`;
  link.href = URL.createObjectURL(blob);
  link.click();
}

// ==========================================================================
// 13. Output Exporter Configuration
// ==========================================================================
function refreshExportPage() {
  // Generate download filename
  const base = (AppState.filename || "clean_export").split('.')[0];
  document.getElementById('export-filename-input').value = `${base}_prepared`;

  updateExportPreview();
}

function handleExportFormatChange(format) {
  const csvOpt = document.getElementById('export-csv-options');
  const sqlOpt = document.getElementById('export-sql-options');

  csvOpt.classList.add('hidden');
  sqlOpt.classList.add('hidden');

  if (format === 'csv') csvOpt.classList.remove('hidden');
  if (format === 'sql') sqlOpt.classList.remove('hidden');

  updateExportPreview();
}

function updateExportPreview() {
  const format = document.getElementById('export-format').value;
  const preview = document.getElementById('export-raw-preview');
  if (!preview || !AppState.activeDataset || AppState.activeDataset.length === 0) return;

  let previewText = "";
  const previewSlice = AppState.activeDataset.slice(0, 3); // Preview first 3 rows

  if (format === 'csv') {
    const delim = document.getElementById('export-delimiter').value;
    const includeHeaders = document.getElementById('export-include-headers').checked;
    
    if (includeHeaders) {
      previewText += AppState.columns.join(delim) + "\n";
    }
    
    previewSlice.forEach(row => {
      const line = AppState.columns.map(c => {
        const val = row[c] === undefined ? "" : row[c];
        // Quote if contains delimiter
        return val.includes(delim) ? `"${val}"` : val;
      });
      previewText += line.join(delim) + "\n";
    });
  } else if (format === 'json') {
    previewText = JSON.stringify(previewSlice, null, 2);
  } else if (format === 'excel') {
    previewText = `<!-- HTML Spreadsheet table export format -->\n<table>\n  <thead>\n    <tr>`;
    AppState.columns.forEach(c => previewText += `<th>${c}</th>`);
    previewText += `</tr>\n  </thead>\n  <tbody>\n`;
    
    previewSlice.forEach(row => {
      previewText += `    <tr>`;
      AppState.columns.forEach(c => previewText += `<td>${row[c] || ""}</td>`);
      previewText += `</tr>\n`;
    });
    previewText += `  </tbody>\n</table>`;
  } else if (format === 'sql') {
    const tblName = document.getElementById('export-sql-tablename').value || "prepared_dataset";
    previewSlice.forEach(row => {
      const colsStr = AppState.columns.join(", ");
      const valsStr = AppState.columns.map(c => {
        const val = row[c] === undefined ? "" : row[c];
        return isNaN(Number(val)) || val === "" ? `'${val.replace(/'/g, "''")}'` : val;
      }).join(", ");
      
      previewText += `INSERT INTO ${tblName} (${colsStr}) VALUES (${valsStr});\n`;
    });
  }

  preview.innerText = previewText + "\n... [Rest of data omitted from preview] ...";
}

function executeExportDownload() {
  if (!AppState.activeDataset || AppState.activeDataset.length === 0) {
    alert("Error: No data available for export.");
    return;
  }

  const format = document.getElementById('export-format').value;
  const rawBaseName = document.getElementById('export-filename-input').value.trim() || "clean_export";
  let contentStream = "";
  let mimeType = "text/plain";
  let extension = "txt";

  if (format === 'csv') {
    const delim = document.getElementById('export-delimiter').value;
    const includeHeaders = document.getElementById('export-include-headers').checked;
    
    if (includeHeaders) {
      contentStream += AppState.columns.join(delim) + "\n";
    }

    AppState.activeDataset.forEach(row => {
      const line = AppState.columns.map(c => {
        const val = row[c] === undefined ? "" : row[c];
        return val.includes(delim) ? `"${val}"` : val;
      });
      contentStream += line.join(delim) + "\n";
    });

    mimeType = "text/csv";
    extension = "csv";
  } else if (format === 'json') {
    contentStream = JSON.stringify(AppState.activeDataset, null, 2);
    mimeType = "application/json";
    extension = "json";
  } else if (format === 'excel') {
    contentStream = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">\n<head><meta charset="UTF-8"></head>\n<body>\n<table border="1">\n  <thead>\n    <tr>`;
    AppState.columns.forEach(c => contentStream += `<th>${c}</th>`);
    contentStream += `</tr>\n  </thead>\n  <tbody>\n`;
    
    AppState.activeDataset.forEach(row => {
      contentStream += `    <tr>`;
      AppState.columns.forEach(c => contentStream += `<td>${row[c] || ""}</td>`);
      contentStream += `</tr>\n`;
    });
    contentStream += `  </tbody>\n</table>\n</body>\n</html>`;

    mimeType = "application/vnd.ms-excel";
    extension = "xls";
  } else if (format === 'sql') {
    const tblName = document.getElementById('export-sql-tablename').value || "prepared_dataset";
    AppState.activeDataset.forEach(row => {
      const colsStr = AppState.columns.join(", ");
      const valsStr = AppState.columns.map(c => {
        const val = row[c] === undefined ? "" : row[c];
        return isNaN(Number(val)) || val === "" ? `'${val.replace(/'/g, "''")}'` : val;
      }).join(", ");
      
      contentStream += `INSERT INTO ${tblName} (${colsStr}) VALUES (${valsStr});\n`;
    });

    mimeType = "application/sql";
    extension = "sql";
  }

  const blob = new Blob([contentStream], { type: mimeType });
  const link = document.createElement('a');
  link.download = `${rawBaseName}.${extension}`;
  link.href = URL.createObjectURL(blob);
  link.click();

  showNotification("Download Complete", `Exported data as "${rawBaseName}.${extension}" successfully.`);
}

function downloadCleaningHistoryLog() {
  let logText = "====================================================\n";
  logText += "DATAPREP STUDIO OPERATIONS LOG LEDGER\n";
  logText += `Generated: ${new Date().toLocaleString()}\n`;
  logText += "====================================================\n\n";

  if (AppState.operationsLog.length === 0) {
    logText += "No actions performed. Dataset remains in raw uploaded state.\n";
  } else {
    AppState.operationsLog.forEach(log => {
      logText += `Step #${log.id} - [${log.timestamp}]\n`;
      logText += `Operation: ${log.title}\n`;
      logText += `Details: ${log.desc}\n`;
      logText += "----------------------------------------------------\n";
    });
  }

  const blob = new Blob([logText], { type: "text/plain" });
  const link = document.createElement('a');
  link.download = `dataprep_operations_history.txt`;
  link.href = URL.createObjectURL(blob);
  link.click();
}

// ==========================================================================
// 14. Settings Options & Skin Themes
// ==========================================================================
function changeThemeSkin(theme) {
  document.body.className = '';
  document.body.classList.add(`theme-${theme}`);
}

function saveSettings() {
  const themeEl = document.getElementById('settings-theme');
  const autosaveEl = document.getElementById('settings-autosave');
  const warnDeleteEl = document.getElementById('settings-warn-delete');
  const warnResetEl = document.getElementById('settings-warn-reset');

  const theme = themeEl ? themeEl.value : 'xp';
  const autosave = autosaveEl ? autosaveEl.value : '25';
  
  AppState.settings.theme = theme;
  AppState.settings.autosave = autosave;

  AppState.settings.warnDelete = warnDeleteEl ? warnDeleteEl.checked : true;
  AppState.settings.warnReset = warnResetEl ? warnResetEl.checked : true;

  changeThemeSkin(theme);
  showNotification("Settings Saved", "Global system options updated successfully.");
  triggerNav('landing');
}

// ==========================================================================
// 15. Dashboard Page Refresh Summary
// ==========================================================================
function refreshDashboardPage() {
  if (!AppState.activeDataset) {
    document.getElementById('dash-stat-filename').innerText = "No Dataset Active";
    document.getElementById('dash-stat-rows').innerText = "0";
    document.getElementById('dash-stat-cols').innerText = "0";
    document.getElementById('dash-stat-missing').innerText = "0";
    document.getElementById('dash-stat-duplicates').innerText = "0";
    document.getElementById('dash-stat-quality').innerText = "--";
    
    document.getElementById('dashboard-activity-log').innerHTML = '<li class="timeline-empty">No cleaning operations performed yet.</li>';
    return;
  }

  const filename = AppState.filename || "No Dataset Active";
  const rowCount = AppState.activeDataset.length;
  const colCount = AppState.columns.length;

  // Calculate missing cell values
  let missing = 0;
  const totalCells = rowCount * colCount;
  AppState.activeDataset.forEach(r => {
    AppState.columns.forEach(c => {
      if (r[c] === undefined || r[c] === null || r[c].toString().trim() === "") {
        missing++;
      }
    });
  });

  const missingRatio = totalCells > 0 ? missing / totalCells : 0;
  const dupCount = calculateDuplicateCount();
  const dupRatio = rowCount > 0 ? dupCount / rowCount : 0;
  
  const healthScore = Math.max(0, Math.round(100 - (missingRatio * 150) - (dupRatio * 200)));

  // Populate Dashboard cards
  document.getElementById('dash-stat-filename').innerText = filename;
  document.getElementById('dash-stat-rows').innerText = rowCount;
  document.getElementById('dash-stat-cols').innerText = colCount;
  document.getElementById('dash-stat-missing').innerText = missing;
  document.getElementById('dash-stat-duplicates').innerText = dupCount;
  document.getElementById('dash-stat-quality').innerText = `${healthScore}%`;

  // Draw dashboard activity log
  const dashLog = document.getElementById('dashboard-activity-log');
  dashLog.innerHTML = '';
  if (AppState.operationsLog.length === 0) {
    dashLog.innerHTML = '<li class="timeline-empty">No cleaning operations performed yet.</li>';
  } else {
    AppState.operationsLog.forEach(log => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${log.title}</strong> - ${log.timestamp}<br><span class="text-muted">${log.desc}</span>`;
      dashLog.appendChild(li);
    });
  }
}

// ==========================================================================
// 16. Utility Confirmation Modals & Popups
// ==========================================================================
function showConfirmModal(message, onYesCallback) {
  const dialog = document.getElementById('modal-confirm');
  if (!dialog) return;

  document.getElementById('confirm-modal-message').innerText = message;
  const yesBtn = document.getElementById('confirm-modal-yes-btn');
  
  // Clone to remove old click event listeners
  const newYesBtn = yesBtn.cloneNode(true);
  yesBtn.parentNode.replaceChild(newYesBtn, yesBtn);

  newYesBtn.addEventListener('click', () => {
    onYesCallback();
    dialog.close();
  });

  dialog.showModal();
}

function closeConfirmModal() {
  document.getElementById('modal-confirm').close();
}

function showAboutModal() {
  document.getElementById('modal-about').showModal();
}

function closeAboutModal() {
  document.getElementById('modal-about').close();
}

// Simple Windows XP status-bar-style notification alert
function showNotification(title, message) {
  // Flash status panel to green briefly
  const statePane = document.getElementById('status-running-state');
  if (statePane) {
    statePane.innerHTML = `<span class="state-indicator success">●</span> ${title}`;
    statePane.style.backgroundColor = "#E6FFE6";
    setTimeout(() => {
      statePane.innerHTML = `<span class="state-indicator success">●</span> Ready`;
      statePane.style.backgroundColor = "";
    }, 3000);
  }
}

function handleQuickSearch(query) {
  const q = query.toLowerCase().trim();
  if (q === "") return;
  // If we are in cleaning page, filter columns
  if (AppState.columns.includes(q)) {
    // Scroll table grid to focus column
    showNotification("Columns Search", `Found column variable: ${query}`);
  }
}

function closeApp() {
  showConfirmModal("Are you sure you want to exit DataPrep Studio? Any unsaved transformations will be lost.", () => {
    alert("DataPrep Studio closed. You can close this browser tab.");
  });
}

function scrollToHelpHolder(elementId) {
  const el = document.getElementById(elementId);
  const panel = document.getElementById('help-text-panel');
  if (el && panel) {
    panel.scrollTop = el.offsetTop - panel.offsetTop - 10;
    
    // Toggle active list item
    const contents = document.querySelector('.help-contents-list');
    contents.querySelectorAll('li').forEach(li => li.classList.remove('active'));
    
    // Quick heuristic selector match
    const liIndex = {
      'help-intro': 0,
      'help-clean': 1,
      'help-eda': 2,
      'help-features': 3,
      'help-validation': 4,
      'help-shortcuts': 5
    }[elementId];
    contents.querySelectorAll('li')[liIndex].classList.add('active');
  }
}

// ==========================================================================
// 16. Predictive Machine Learning Workspace Engine
// ==========================================================================
function refreshMlPage() {
  const xSelect = document.getElementById('ml-x-select');
  const ySelect = document.getElementById('ml-y-select');
  
  if (!xSelect || !ySelect) return;
  
  // Clear previous options
  xSelect.innerHTML = "";
  ySelect.innerHTML = "";
  
  if (!AppState.activeDataset || AppState.columns.length === 0) {
    xSelect.innerHTML = '<option value="">No Active Dataset</option>';
    ySelect.innerHTML = '<option value="">No Active Dataset</option>';
    document.getElementById('ml-summary-box').innerHTML = '<p class="text-muted italic">Please load a dataset to configure ML models.</p>';
    clearMlCanvas();
    return;
  }
  
  const modelType = document.getElementById('ml-model-type').value;

  // Set Labels and parameter box based on model type
  const xLabel = document.getElementById('ml-x-label');
  const yLabel = document.getElementById('ml-y-label');
  const paramContainer = document.getElementById('ml-param-container');
  const splitContainer = document.getElementById('ml-split-container');
  
  if (modelType === 'kmeans') {
    if (xLabel) xLabel.innerText = "Feature 1 (X):";
    if (yLabel) yLabel.innerText = "Feature 2 (Y):";
    if (splitContainer) splitContainer.classList.add('hidden');
    
    // Inject K-Means K clusters param
    if (paramContainer) {
      paramContainer.innerHTML = `
        <label for="ml-param-val">Number of Clusters (K):</label>
        <input type="number" id="ml-param-val" value="3" min="2" max="6" step="1" class="xp-input" style="width:100%; box-sizing:border-box;">
      `;
    }
  } else {
    if (xLabel) xLabel.innerText = "Independent Feature (X):";
    if (yLabel) yLabel.innerText = "Dependent Target (Y):";
    if (splitContainer) splitContainer.classList.remove('hidden');
    
    // Inject dynamic hyperparams
    if (paramContainer) {
      if (modelType === 'ridge') {
        paramContainer.innerHTML = `
          <label for="ml-param-val">L2 Penalty Strength (Lambda):</label>
          <input type="number" id="ml-param-val" value="1.0" min="0.0" max="100.0" step="0.5" class="xp-input" style="width:100%; box-sizing:border-box;">
        `;
      } else if (modelType === 'knn') {
        paramContainer.innerHTML = `
          <label for="ml-param-val">Neighbors Count (K):</label>
          <input type="number" id="ml-param-val" value="5" min="1" max="15" step="2" class="xp-input" style="width:100%; box-sizing:border-box;">
        `;
      } else {
        paramContainer.innerHTML = ""; // None for linear/logistic
      }
    }
  }

  // Populate Independent Feature (X): Numeric columns (For clustering, Y is also Numeric)
  AppState.columns.forEach(col => {
    const type = AppState.columnTypes[col];
    if (type === 'Numeric') {
      const opt = document.createElement('option');
      opt.value = col;
      opt.innerText = col;
      xSelect.appendChild(opt);
    }
  });

  // Helper to count unique values in a column
  const countUniques = (col) => {
    const vals = new Set();
    AppState.activeDataset.forEach(row => {
      const v = row[col];
      if (v !== undefined && v !== null && v.toString().trim() !== "") {
        vals.add(v.toString().trim());
      }
    });
    return vals.size;
  };

  // Populate Dependent Target (Y)
  let targetCount = 0;
  AppState.columns.forEach(col => {
    const type = AppState.columnTypes[col];
    
    if (modelType === 'linear' || modelType === 'ridge') {
      // Y Target must be Numeric
      if (type === 'Numeric') {
        const opt = document.createElement('option');
        opt.value = col;
        opt.innerText = `${col} (Numeric)`;
        ySelect.appendChild(opt);
        targetCount++;
      }
    } else if (modelType === 'logistic' || modelType === 'knn') {
      // Y Target must be Binary classification
      const uCount = countUniques(col);
      if (uCount === 2) {
        const opt = document.createElement('option');
        opt.value = col;
        opt.innerText = `${col} (Binary: 2 values)`;
        ySelect.appendChild(opt);
        targetCount++;
      }
    } else if (modelType === 'kmeans') {
      // Feature 2 (Y) must be Numeric
      if (type === 'Numeric') {
        const opt = document.createElement('option');
        opt.value = col;
        opt.innerText = `${col} (Numeric)`;
        ySelect.appendChild(opt);
        targetCount++;
      }
    }
  });

  if (targetCount === 0) {
    const opt = document.createElement('option');
    opt.value = "";
    opt.innerText = "No compatible columns found";
    ySelect.appendChild(opt);
  }

  // 3. Auto-Select values for instant prediction
  if (xSelect.options.length > 0) {
    xSelect.selectedIndex = 0;
  }
  
  if (ySelect.options.length > 0) {
    const firstX = xSelect.value;
    let selectedIdx = 0;
    for (let i = 0; i < ySelect.options.length; i++) {
      if (ySelect.options[i].value !== firstX && ySelect.options[i].value !== "") {
        selectedIdx = i;
        break;
      }
    }
    ySelect.selectedIndex = selectedIdx;
  }

  document.getElementById('ml-summary-box').innerHTML = '<p class="text-muted italic">Ready. Configuration loaded. Click Train & Visualize.</p>';
  clearMlCanvas();
}

function handleMlModelTypeChange() {
  refreshMlPage();
}

function clearMlCanvas() {
  const canvas = document.getElementById('ml-chart-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function trainAndVisualizeMlModel() {
  if (!AppState.activeDataset || AppState.columns.length === 0) {
    showNotification("Error", "No active dataset loaded.");
    return;
  }
  
  const modelType = document.getElementById('ml-model-type').value;
  const xCol = document.getElementById('ml-x-select').value;
  const yCol = document.getElementById('ml-y-select').value;
  
  if (!xCol || !yCol) {
    showNotification("Error", "Please select both X and Y columns.");
    return;
  }
  
  if (xCol === yCol) {
    showNotification("Error", "Variables X and Y must be different.");
    return;
  }

  // Parameter values
  const paramValEl = document.getElementById('ml-param-val');
  const paramVal = paramValEl ? parseFloat(paramValEl.value) : 1.0;
  
  // K-Means is unsupervised (no train/test split)
  if (modelType === 'kmeans') {
    runKmeansClustering(xCol, yCol, isNaN(paramVal) ? 3 : Math.round(paramVal));
    return;
  }

  const splitSlider = document.getElementById('ml-split-ratio');
  const splitRatio = splitSlider ? parseInt(splitSlider.value) / 100 : 0.8;
  
  const data = [];
  AppState.activeDataset.forEach(row => {
    const rawX = parseFloat(row[xCol]);
    const rawY = row[yCol];
    
    if (!isNaN(rawX) && rawY !== undefined && rawY !== null && rawY.toString().trim() !== "") {
      data.push({ x: rawX, y: rawY });
    }
  });
  
  if (data.length < 5) {
    showNotification("Error", "Insufficient data pairs (minimum 5 required).");
    return;
  }
  
  const shuffled = [...data].sort(() => Math.random() - 0.5);
  const trainSize = Math.floor(shuffled.length * splitRatio);
  const trainSet = shuffled.slice(0, trainSize);
  const testSet = shuffled.slice(trainSize);
  
  if (testSet.length === 0) {
    showNotification("Error", "Test set is empty. Increase data or decrease split ratio.");
    return;
  }
  
  if (modelType === 'linear') {
    runLinearRegression(trainSet, testSet, xCol, yCol);
  } else if (modelType === 'ridge') {
    runRidgeRegression(trainSet, testSet, xCol, yCol, isNaN(paramVal) ? 1.0 : paramVal);
  } else if (modelType === 'logistic') {
    runLogisticRegression(trainSet, testSet, xCol, yCol);
  } else if (modelType === 'knn') {
    runKnnClassification(trainSet, testSet, xCol, yCol, isNaN(paramVal) ? 5 : Math.round(paramVal));
  }
}

function runLinearRegression(train, test, xLabel, yLabel) {
  const trainClean = [];
  train.forEach(d => {
    const yVal = parseFloat(d.y);
    if (!isNaN(yVal)) trainClean.push({ x: d.x, y: yVal });
  });
  const testClean = [];
  test.forEach(d => {
    const yVal = parseFloat(d.y);
    if (!isNaN(yVal)) testClean.push({ x: d.x, y: yVal });
  });
  
  if (trainClean.length < 2 || testClean.length === 0) {
    document.getElementById('ml-summary-box').innerHTML = `
      <div style="color: #A80000; line-height: 1.4;">
        <strong>Error: Linear Regression target must be Numeric</strong><br>
        Target variable <code>${yLabel}</code> has non-numeric values. Please choose a numeric column.
      </div>
    `;
    showNotification("Error", "Target variable must be numeric for Linear Regression.");
    return;
  }
  
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  trainClean.forEach(d => {
    sumX += d.x;
    sumY += d.y;
    sumXY += d.x * d.y;
    sumXX += d.x * d.x;
  });
  
  const N = trainClean.length;
  const slope = (N * sumXY - sumX * sumY) / (N * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / N;
  
  if (isNaN(slope) || isNaN(intercept)) {
    showNotification("Error", "Mathematical fit error (zero variance).");
    return;
  }
  
  let sumTestY = 0;
  testClean.forEach(d => sumTestY += d.y);
  const meanTestY = sumTestY / testClean.length;
  
  let ssTot = 0, ssRes = 0;
  testClean.forEach(d => {
    const pred = slope * d.x + intercept;
    ssTot += Math.pow(d.y - meanTestY, 2);
    ssRes += Math.pow(d.y - pred, 2);
  });
  
  const r2 = ssTot > 0 ? (1 - (ssRes / ssTot)) : 1.0;
  const formula = `y = ${slope.toFixed(4)}x + ${intercept.toFixed(4)}`;
  
  document.getElementById('ml-summary-box').innerHTML = `
    <div>
      <strong>MODEL: Simple Linear Regression</strong><br>
      Formula: <code style="color: #003399; font-weight:bold;">${formula}</code><br>
      Train samples: ${trainClean.length} | Test samples: ${testClean.length}<br>
      <strong>Test performance diagnostics:</strong><br>
      - R² Score: <code style="color: green; font-weight:bold;">${r2.toFixed(4)}</code> (explains ${(r2 * 100).toFixed(1)}% of variance)<br>
      - Average Abs Error: ${(testClean.reduce((acc, d) => acc + Math.abs(d.y - (slope * d.x + intercept)), 0) / testClean.length).toFixed(3)}
    </div>
  `;
  
  plotLinearRegressionCanvas(testClean, slope, intercept, xLabel, yLabel);
  showNotification("Success", "Linear Regression trained successfully.");
}

function runRidgeRegression(train, test, xLabel, yLabel, lambda) {
  const trainClean = [];
  train.forEach(d => {
    const yVal = parseFloat(d.y);
    if (!isNaN(yVal)) trainClean.push({ x: d.x, y: yVal });
  });
  const testClean = [];
  test.forEach(d => {
    const yVal = parseFloat(d.y);
    if (!isNaN(yVal)) testClean.push({ x: d.x, y: yVal });
  });
  
  if (trainClean.length < 2 || testClean.length === 0) {
    showNotification("Error", "Target variable must be numeric for Ridge Regression.");
    return;
  }
  
  // Calculate Means
  let sumX = 0, sumY = 0;
  trainClean.forEach(d => {
    sumX += d.x;
    sumY += d.y;
  });
  const meanX = sumX / trainClean.length;
  const meanY = sumY / trainClean.length;
  
  // Fit slope beta1 and intercept beta0 with L2 regularization
  let num = 0, den = 0;
  trainClean.forEach(d => {
    num += (d.x - meanX) * (d.y - meanY);
    den += Math.pow(d.x - meanX, 2);
  });
  
  const slope = num / (den + lambda);
  const intercept = meanY - slope * meanX;
  
  // Evaluate Test R2
  let sumTestY = 0;
  testClean.forEach(d => sumTestY += d.y);
  const meanTestY = sumTestY / testClean.length;
  
  let ssTot = 0, ssRes = 0;
  testClean.forEach(d => {
    const pred = slope * d.x + intercept;
    ssTot += Math.pow(d.y - meanTestY, 2);
    ssRes += Math.pow(d.y - pred, 2);
  });
  
  const r2 = ssTot > 0 ? (1 - (ssRes / ssTot)) : 1.0;
  const formula = `y = ${slope.toFixed(4)}x + ${intercept.toFixed(4)}`;
  
  document.getElementById('ml-summary-box').innerHTML = `
    <div>
      <strong>MODEL: Ridge Regression (L2 Regularized)</strong><br>
      Formula: <code style="color: #003399; font-weight:bold;">${formula}</code> (L2 Penalty Lambda = ${lambda.toFixed(1)})<br>
      Train samples: ${trainClean.length} | Test samples: ${testClean.length}<br>
      <strong>Test performance diagnostics:</strong><br>
      - R² Score: <code style="color: green; font-weight:bold;">${r2.toFixed(4)}</code> (explains ${(r2 * 100).toFixed(1)}% of variance)<br>
      - Average Abs Error: ${(testClean.reduce((acc, d) => acc + Math.abs(d.y - (slope * d.x + intercept)), 0) / testClean.length).toFixed(3)}
    </div>
  `;
  
  plotLinearRegressionCanvas(testClean, slope, intercept, xLabel, yLabel);
  showNotification("Success", "Ridge Regression trained successfully.");
}

function runLogisticRegression(train, test, xLabel, yLabel) {
  const uniqueVals = Array.from(new Set(train.map(d => d.y.toString().trim())));
  if (uniqueVals.length !== 2) {
    document.getElementById('ml-summary-box').innerHTML = `
      <div style="color: #A80000; line-height: 1.4;">
        <strong>Error: Logistic Regression target must be Binary</strong><br>
        Column <code>${yLabel}</code> has ${uniqueVals.length} unique values: [${uniqueVals.slice(0, 5).join(', ')}...]<br>
        Please choose a column with exactly 2 unique values (e.g. Yes/No, 1/0).
      </div>
    `;
    showNotification("Error", "Target variable must be binary for Logistic Regression.");
    return;
  }
  
  const class1 = uniqueVals[0];
  const class0 = uniqueVals[1];
  const mapY = (val) => (val.toString().trim() === class1 ? 1 : 0);
  
  let sumX = 0;
  train.forEach(d => sumX += d.x);
  const meanX = sumX / train.length;
  
  let sumVar = 0;
  train.forEach(d => sumVar += Math.pow(d.x - meanX, 2));
  const stdX = Math.sqrt(sumVar / train.length) || 1.0;
  
  const trainSolver = train.map(d => ({ x: (d.x - meanX) / stdX, y: mapY(d.y), rawX: d.x }));
  const testSolver = test.map(d => ({ x: (d.x - meanX) / stdX, y: mapY(d.y), rawX: d.x }));
  
  let beta0 = 0.0;
  let beta1 = 0.0;
  const epochs = 800;
  const learningRate = 0.05;
  
  for (let epoch = 0; epoch < epochs; epoch++) {
    let grad0 = 0;
    let grad1 = 0;
    
    trainSolver.forEach(d => {
      const z = beta0 + beta1 * d.x;
      const p = 1 / (1 + Math.exp(-z));
      const err = p - d.y;
      grad0 += err;
      grad1 += err * d.x;
    });
    
    beta0 = beta0 - (learningRate * grad0) / trainSolver.length;
    beta1 = beta1 - (learningRate * grad1) / trainSolver.length;
  }
  
  let truePos = 0, trueNeg = 0, falsePos = 0, falseNeg = 0;
  testSolver.forEach(d => {
    const z = beta0 + beta1 * d.x;
    const p = 1 / (1 + Math.exp(-z));
    const predClass = p >= 0.5 ? 1 : 0;
    
    if (predClass === 1 && d.y === 1) truePos++;
    else if (predClass === 0 && d.y === 0) trueNeg++;
    else if (predClass === 1 && d.y === 0) falsePos++;
    else if (predClass === 0 && d.y === 1) falseNeg++;
  });
  
  const testCount = testSolver.length;
  const accuracy = (truePos + trueNeg) / testCount;
  const precision = (truePos + falsePos) > 0 ? truePos / (truePos + falsePos) : 0;
  const recall = (truePos + falseNeg) > 0 ? truePos / (truePos + falseNeg) : 0;
  const f1 = (precision + recall) > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  
  document.getElementById('ml-summary-box').innerHTML = `
    <div>
      <strong>MODEL: Logistic Regression (Sigmoid Classification)</strong><br>
      Classes: <code style="color:#003399;">1 = "${class1}"</code> | <code style="color:#003399;">0 = "${class0}"</code><br>
      Standardized Equation: <code>ln(p/(1-p)) = ${beta0.toFixed(4)} + ${beta1.toFixed(4)} * x_scaled</code><br>
      <strong>Test classification metrics:</strong><br>
      - Test Accuracy: <code style="color:green; font-weight:bold;">${(accuracy * 100).toFixed(1)}%</code><br>
      - Precision: <code style="color:green; font-weight:bold;">${(precision * 100).toFixed(1)}%</code> | Recall: <code style="color:green; font-weight:bold;">${(recall * 100).toFixed(1)}%</code><br>
      - F1 Score: <code>${f1.toFixed(3)}</code> (TP: ${truePos}, TN: ${trueNeg}, FP: ${falsePos}, FN: ${falseNeg})
    </div>
  `;
  
  plotLogisticRegressionCanvas(testSolver, beta0, beta1, meanX, stdX, class1, class0, xLabel, yLabel);
  showNotification("Success", "Logistic Regression trained successfully.");
}

function runKnnClassification(train, test, xLabel, yLabel, k) {
  const uniqueVals = Array.from(new Set(train.map(d => d.y.toString().trim())));
  if (uniqueVals.length !== 2) {
    showNotification("Error", "Target variable must be binary for KNN classification.");
    return;
  }
  
  const class1 = uniqueVals[0];
  const class0 = uniqueVals[1];
  const mapY = (val) => (val.toString().trim() === class1 ? 1 : 0);
  
  const trainMapped = train.map(d => ({ x: d.x, y: mapY(d.y) }));
  const testMapped = test.map(d => ({ x: d.x, y: mapY(d.y) }));
  
  const predictKnn = (xVal) => {
    const dists = trainMapped.map(d => ({
      dist: Math.abs(d.x - xVal),
      y: d.y
    }));
    dists.sort((a, b) => a.dist - b.dist);
    
    const kNeighbors = dists.slice(0, Math.min(k, dists.length));
    const ones = kNeighbors.filter(n => n.y === 1).length;
    const zeros = kNeighbors.length - ones;
    
    return ones >= zeros ? 1 : 0;
  };
  
  let truePos = 0, trueNeg = 0, falsePos = 0, falseNeg = 0;
  testMapped.forEach(d => {
    const predClass = predictKnn(d.x);
    if (predClass === 1 && d.y === 1) truePos++;
    else if (predClass === 0 && d.y === 0) trueNeg++;
    else if (predClass === 1 && d.y === 0) falsePos++;
    else if (predClass === 0 && d.y === 1) falseNeg++;
  });
  
  const accuracy = (truePos + trueNeg) / testMapped.length;
  const precision = (truePos + falsePos) > 0 ? truePos / (truePos + falsePos) : 0;
  const recall = (truePos + falseNeg) > 0 ? truePos / (truePos + falseNeg) : 0;
  const f1 = (precision + recall) > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  
  document.getElementById('ml-summary-box').innerHTML = `
    <div>
      <strong>MODEL: K-Nearest Neighbors (KNN) Classifier (K = ${k})</strong><br>
      Classes: <code style="color:#003399;">1 = "${class1}"</code> | <code style="color:#003399;">0 = "${class0}"</code><br>
      Train samples: ${train.length} | Test samples: ${test.length}<br>
      <strong>Test classification metrics:</strong><br>
      - Test Accuracy: <code style="color:green; font-weight:bold;">${(accuracy * 100).toFixed(1)}%</code><br>
      - Precision: <code style="color:green; font-weight:bold;">${(precision * 100).toFixed(1)}%</code> | Recall: <code style="color:green; font-weight:bold;">${(recall * 100).toFixed(1)}%</code><br>
      - F1 Score: <code>${f1.toFixed(3)}</code> (TP: ${truePos}, TN: ${trueNeg}, FP: ${falsePos}, FN: ${falseNeg})
    </div>
  `;
  
  plotKnnCanvas(testMapped, predictKnn, class1, class0, xLabel, yLabel);
  showNotification("Success", `KNN Classifier trained successfully.`);
}

function runKmeansClustering(xLabel, yLabel, k) {
  const points = [];
  AppState.activeDataset.forEach(row => {
    const rawX = parseFloat(row[xLabel]);
    const rawY = parseFloat(row[yLabel]);
    if (!isNaN(rawX) && !isNaN(rawY)) {
      points.push({ x: rawX, y: rawY, cluster: -1 });
    }
  });

  if (points.length < k * 2) {
    showNotification("Error", "Insufficient dataset size for clusters configuration.");
    return;
  }

  // Centroids initialization
  let centroids = [];
  const pickedIndices = new Set();
  while (centroids.length < k) {
    const idx = Math.floor(Math.random() * points.length);
    if (!pickedIndices.has(idx)) {
      pickedIndices.add(idx);
      centroids.push({ x: points[idx].x, y: points[idx].y });
    }
  }

  // Iterate
  const iterations = 15;
  for (let iter = 0; iter < iterations; iter++) {
    points.forEach(p => {
      let minDist = Infinity;
      let closestCluster = -1;
      
      centroids.forEach((c, cIdx) => {
        const d = Math.sqrt(Math.pow(p.x - c.x, 2) + Math.pow(p.y - c.y, 2));
        if (d < minDist) {
          minDist = d;
          closestCluster = cIdx;
        }
      });
      p.cluster = closestCluster;
    });

    centroids = centroids.map((c, cIdx) => {
      const assigned = points.filter(p => p.cluster === cIdx);
      if (assigned.length === 0) return c;
      
      let sumX = 0, sumY = 0;
      assigned.forEach(p => {
        sumX += p.x;
        sumY += p.y;
      });
      return { x: sumX / assigned.length, y: sumY / assigned.length };
    });
  }

  let inertia = 0;
  points.forEach(p => {
    const c = centroids[p.cluster];
    inertia += Math.pow(p.x - c.x, 2) + Math.pow(p.y - c.y, 2);
  });

  let groupSummaryHtml = "";
  centroids.forEach((c, cIdx) => {
    const cnt = points.filter(p => p.cluster === cIdx).length;
    groupSummaryHtml += `Cluster #${cIdx + 1}: ${cnt} points (Centroid: [${c.x.toFixed(1)}, ${c.y.toFixed(1)}])<br>`;
  });

  document.getElementById('ml-summary-box').innerHTML = `
    <div>
      <strong>MODEL: K-Means Clustering (Unsupervised)</strong><br>
      Total data points grouped: ${points.length}<br>
      Within-Cluster Sum of Squares (Inertia SSE): ${inertia.toFixed(2)}<br>
      <strong>Group Breakdown:</strong><br>
      ${groupSummaryHtml}
    </div>
  `;

  plotKmeansCanvas(points, centroids, xLabel, yLabel);
  showNotification("Success", `K-Means clustering completed successfully.`);
}

function plotLinearRegressionCanvas(test, slope, intercept, xLabel, yLabel) {
  const canvas = document.getElementById('ml-chart-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  const w = canvas.width;
  const h = canvas.height;
  const padL = 50;
  const padR = 20;
  const padT = 20;
  const padB = 40;
  
  const xValues = test.map(d => d.x);
  const yValues = test.map(d => d.y);
  
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);
  
  const rangeX = (maxX - minX) || 1.0;
  const rangeY = (maxY - minY) || 1.0;
  
  const scaleX = (x) => padL + ((x - minX) / rangeX) * (w - padL - padR);
  const scaleY = (y) => h - padB - ((y - minY) / rangeY) * (h - padT - padB);
  
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let pct = 0; pct <= 1; pct += 0.25) {
    const xl = padL + pct * (w - padL - padR);
    ctx.moveTo(xl, padT);
    ctx.lineTo(xl, h - padB);
    const yl = padT + pct * (h - padT - padB);
    ctx.moveTo(padL, yl);
    ctx.lineTo(w - padR, yl);
  }
  ctx.stroke();
  
  ctx.strokeStyle = '#808080';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, h - padB);
  ctx.lineTo(w - padR, h - padB);
  ctx.stroke();
  
  ctx.fillStyle = '#3A6EA5';
  test.forEach(d => {
    ctx.beginPath();
    ctx.arc(scaleX(d.x), scaleY(d.y), 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  });
  
  ctx.strokeStyle = '#FF3333';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(scaleX(minX), scaleY(slope * minX + intercept));
  ctx.lineTo(scaleX(maxX), scaleY(slope * maxX + intercept));
  ctx.stroke();
  
  ctx.fillStyle = '#CCCCCC';
  ctx.font = '9px Tahoma';
  ctx.textAlign = 'center';
  
  ctx.fillText(minX.toFixed(1), scaleX(minX), h - padB + 12);
  ctx.fillText(maxX.toFixed(1), scaleX(maxX), h - padB + 12);
  
  ctx.textAlign = 'right';
  ctx.fillText(minY.toFixed(1), padL - 6, scaleY(minY) + 3);
  ctx.fillText(maxY.toFixed(1), padL - 6, scaleY(maxY) + 3);
  
  ctx.textAlign = 'center';
  ctx.fillText(`${xLabel} (X Feature)`, w / 2, h - 8);
  
  ctx.save();
  ctx.translate(12, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`${yLabel} (Y Target)`, 0, 0);
  ctx.restore();
}

function plotLogisticRegressionCanvas(test, beta0, beta1, meanX, stdX, class1, class0, xLabel, yLabel) {
  const canvas = document.getElementById('ml-chart-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  const w = canvas.width;
  const h = canvas.height;
  const padL = 50;
  const padR = 20;
  const padT = 20;
  const padB = 40;
  
  const xValues = test.map(d => d.rawX);
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const rangeX = (maxX - minX) || 1.0;
  
  const scaleX = (x) => padL + ((x - minX) / rangeX) * (w - padL - padR);
  const scaleY = (p) => h - padB - p * (h - padT - padB);
  
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let pct = 0; pct <= 1; pct += 0.25) {
    const xl = padL + pct * (w - padL - padR);
    ctx.moveTo(xl, padT);
    ctx.lineTo(xl, h - padB);
  }
  [0, 0.5, 1.0].forEach(p => {
    ctx.moveTo(padL, scaleY(p));
    ctx.lineTo(w - padR, scaleY(p));
  });
  ctx.stroke();
  
  ctx.strokeStyle = '#808080';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, h - padB);
  ctx.lineTo(w - padR, h - padB);
  ctx.stroke();
  
  test.forEach(d => {
    ctx.fillStyle = d.y === 1 ? '#00A300' : '#A80000';
    ctx.beginPath();
    const jitter = (Math.random() - 0.5) * 8;
    ctx.arc(scaleX(d.rawX), scaleY(d.y) + jitter, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  });
  
  ctx.strokeStyle = '#00CCFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  
  const steps = 100;
  for (let i = 0; i <= steps; i++) {
    const pct = i / steps;
    const rx = minX + pct * rangeX;
    const scaledX = (rx - meanX) / stdX;
    const z = beta0 + beta1 * scaledX;
    const p = 1 / (1 + Math.exp(-z));
    
    if (i === 0) ctx.moveTo(scaleX(rx), scaleY(p));
    else ctx.lineTo(scaleX(rx), scaleY(p));
  }
  ctx.stroke();
  
  ctx.fillStyle = '#CCCCCC';
  ctx.font = '9px Tahoma';
  ctx.textAlign = 'center';
  
  ctx.fillText(minX.toFixed(1), scaleX(minX), h - padB + 12);
  ctx.fillText(maxX.toFixed(1), scaleX(maxX), h - padB + 12);
  
  ctx.textAlign = 'right';
  ctx.fillText(`1.0 ("${class1}")`, padL - 6, scaleY(1) + 3);
  ctx.fillText(`0.5`, padL - 6, scaleY(0.5) + 3);
  ctx.fillText(`0.0 ("${class0}")`, padL - 6, scaleY(0) + 3);
  
  ctx.textAlign = 'center';
  ctx.fillText(`${xLabel} (Feature X)`, w / 2, h - 8);
  
  ctx.save();
  ctx.translate(12, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`Probability P(Y = "${class1}")`, 0, 0);
  ctx.restore();
}

function plotKnnCanvas(test, predictFn, class1, class0, xLabel, yLabel) {
  const canvas = document.getElementById('ml-chart-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  const w = canvas.width;
  const h = canvas.height;
  const padL = 50;
  const padR = 20;
  const padT = 20;
  const padB = 40;
  
  const xValues = test.map(d => d.x);
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const rangeX = (maxX - minX) || 1.0;
  
  const scaleX = (x) => padL + ((x - minX) / rangeX) * (w - padL - padR);
  const scaleY = (p) => h - padB - p * (h - padT - padB);
  
  // Background decision boundary fill
  const boundarySteps = 80;
  for (let i = 0; i < boundarySteps; i++) {
    const rxStart = minX + (i / boundarySteps) * rangeX;
    const rxEnd = minX + ((i + 1) / boundarySteps) * rangeX;
    const midX = (rxStart + rxEnd) / 2;
    const pred = predictFn(midX);
    
    ctx.fillStyle = pred === 1 ? 'rgba(0, 163, 0, 0.12)' : 'rgba(168, 0, 0, 0.12)';
    const xLeft = scaleX(rxStart);
    const xRight = scaleX(rxEnd);
    ctx.fillRect(xLeft, padT, xRight - xLeft, h - padT - padB);
  }
  
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let pct = 0; pct <= 1; pct += 0.25) {
    const xl = padL + pct * (w - padL - padR);
    ctx.moveTo(xl, padT);
    ctx.lineTo(xl, h - padB);
  }
  [0, 0.5, 1.0].forEach(p => {
    ctx.moveTo(padL, scaleY(p));
    ctx.lineTo(w - padR, scaleY(p));
  });
  ctx.stroke();
  
  ctx.strokeStyle = '#808080';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, h - padB);
  ctx.lineTo(w - padR, h - padB);
  ctx.stroke();
  
  test.forEach(d => {
    ctx.fillStyle = d.y === 1 ? '#00A300' : '#A80000';
    ctx.beginPath();
    const jitter = (Math.random() - 0.5) * 8;
    ctx.arc(scaleX(d.x), scaleY(d.y) + jitter, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  });
  
  ctx.fillStyle = '#CCCCCC';
  ctx.font = '9px Tahoma';
  ctx.textAlign = 'center';
  
  ctx.fillText(minX.toFixed(1), scaleX(minX), h - padB + 12);
  ctx.fillText(maxX.toFixed(1), scaleX(maxX), h - padB + 12);
  
  ctx.textAlign = 'right';
  ctx.fillText(`1.0 ("${class1}")`, padL - 6, scaleY(1) + 3);
  ctx.fillText(`0.5`, padL - 6, scaleY(0.5) + 3);
  ctx.fillText(`0.0 ("${class0}")`, padL - 6, scaleY(0) + 3);
  
  ctx.textAlign = 'center';
  ctx.fillText(`${xLabel} (Feature X)`, w / 2, h - 8);
  
  ctx.save();
  ctx.translate(12, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`Prediction Decision Regions`, 0, 0);
  ctx.restore();
}

function plotKmeansCanvas(points, centroids, xLabel, yLabel) {
  const canvas = document.getElementById('ml-chart-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  const w = canvas.width;
  const h = canvas.height;
  const padL = 50;
  const padR = 20;
  const padT = 20;
  const padB = 40;
  
  const xValues = points.map(d => d.x);
  const yValues = points.map(d => d.y);
  
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);
  
  const rangeX = (maxX - minX) || 1.0;
  const rangeY = (maxY - minY) || 1.0;
  
  const scaleX = (x) => padL + ((x - minX) / rangeX) * (w - padL - padR);
  const scaleY = (y) => h - padB - ((y - minY) / rangeY) * (h - padT - padB);
  
  const clusterColors = [
    '#3A6EA5', // Blue
    '#00A300', // Green
    '#A80000', // Red
    '#D88A00', // Orange
    '#A000D8', // Magenta
    '#00D8C0'  // Cyan
  ];

  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let pct = 0; pct <= 1; pct += 0.25) {
    const xl = padL + pct * (w - padL - padR);
    ctx.moveTo(xl, padT);
    ctx.lineTo(xl, h - padB);
    const yl = padT + pct * (h - padT - padB);
    ctx.moveTo(padL, yl);
    ctx.lineTo(w - padR, yl);
  }
  ctx.stroke();
  
  ctx.strokeStyle = '#808080';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, h - padB);
  ctx.lineTo(w - padR, h - padB);
  ctx.stroke();
  
  points.forEach(d => {
    ctx.fillStyle = clusterColors[d.cluster % clusterColors.length];
    ctx.beginPath();
    ctx.arc(scaleX(d.x), scaleY(d.y), 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  });
  
  centroids.forEach((c, cIdx) => {
    const cx = scaleX(c.x);
    const cy = scaleY(c.y);
    const size = 8;
    
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - size, cy);
    ctx.lineTo(cx + size, cy);
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx, cy + size);
    ctx.stroke();
    
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - size, cy);
    ctx.lineTo(cx + size, cy);
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx, cy + size);
    ctx.stroke();
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px Tahoma';
    ctx.textAlign = 'left';
    ctx.fillText(`C${cIdx + 1}`, cx + size + 2, cy - 3);
  });
  
  ctx.fillStyle = '#CCCCCC';
  ctx.font = '9px Tahoma';
  ctx.textAlign = 'center';
  
  ctx.fillText(minX.toFixed(1), scaleX(minX), h - padB + 12);
  ctx.fillText(maxX.toFixed(1), scaleX(maxX), h - padB + 12);
  
  ctx.textAlign = 'right';
  ctx.fillText(minY.toFixed(1), padL - 6, scaleY(minY) + 3);
  ctx.fillText(maxY.toFixed(1), padL - 6, scaleY(maxY) + 3);
  
  ctx.textAlign = 'center';
  ctx.fillText(`${xLabel} (Feature 1)`, w / 2, h - 8);
  
  ctx.save();
  ctx.translate(12, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`${yLabel} (Feature 2)`, 0, 0);
  ctx.restore();
}
