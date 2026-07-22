const vscode = require('vscode');

const STORAGE_KEY = 'codeTimeTracker.data';
// data shape: { "2026-07-22": { "javascript": 1200, "python": 300 }, ... }
// values are in seconds

let statusBarItem;
let currentLanguage = null;
let secondsTimer = null;
let globalState;

function todayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function getData() {
  return globalState.get(STORAGE_KEY, {});
}

function saveData(data) {
  globalState.update(STORAGE_KEY, data);
}

function addSeconds(language, seconds) {
  if (!language) return;
  const data = getData();
  const day = todayKey();
  if (!data[day]) data[day] = {};
  if (!data[day][language]) data[day][language] = 0;
  data[day][language] += seconds;
  saveData(data);
}

function formatTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function updateStatusBar() {
  const data = getData();
  const day = data[todayKey()] || {};
  const totalToday = Object.values(day).reduce((a, b) => a + b, 0);
  statusBarItem.text = `$(clock) ${formatTime(totalToday)} today`;
  statusBarItem.tooltip = 'Click to see your weekly coding report';
  statusBarItem.show();
}

function trackActiveEditor() {
  const editor = vscode.window.activeTextEditor;
  currentLanguage = editor ? editor.document.languageId : null;
}

function activate(context) {
  globalState = context.globalState;

  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBarItem.command = 'codeTimeTracker.showReport';
  context.subscriptions.push(statusBarItem);

  trackActiveEditor();
  updateStatusBar();

  // Every 1 second, if VSCode window is focused and an editor is active, add 1 second to that language
  secondsTimer = setInterval(() => {
    if (vscode.window.state.focused && currentLanguage) {
      addSeconds(currentLanguage, 1);
      updateStatusBar();
    }
  }, 1000);

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(() => {
      trackActiveEditor();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeTimeTracker.showReport', () => {
      showReportWebview(context);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('codeTimeTracker.reset', async () => {
      const confirm = await vscode.window.showWarningMessage(
        'Reset all coding time data? This cannot be undone.',
        'Yes, reset',
        'Cancel'
      );
      if (confirm === 'Yes, reset') {
        saveData({});
        updateStatusBar();
        vscode.window.showInformationMessage('Coding time data reset.');
      }
    })
  );
}

function getLast7DaysSummary() {
  const data = getData();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const dayData = data[key] || {};
    const total = Object.values(dayData).reduce((a, b) => a + b, 0);
    days.push({ date: key, total, byLanguage: dayData });
  }
  return days;
}

function getLanguageTotals(days) {
  const totals = {};
  days.forEach((d) => {
    Object.entries(d.byLanguage).forEach(([lang, secs]) => {
      totals[lang] = (totals[lang] || 0) + secs;
    });
  });
  return totals;
}

function showReportWebview(context) {
  const panel = vscode.window.createWebviewPanel(
    'codeTimeReport',
    'Weekly Coding Report',
    vscode.ViewColumn.One,
    { enableScripts: false }
  );

  const days = getLast7DaysSummary();
  const maxSeconds = Math.max(...days.map((d) => d.total), 1);
  const langTotals = getLanguageTotals(days);
  const sortedLangs = Object.entries(langTotals).sort((a, b) => b[1] - a[1]);
  const grandTotal = days.reduce((a, d) => a + d.total, 0);

  const barsHtml = days
    .map((d) => {
      const heightPct = Math.round((d.total / maxSeconds) * 100);
      const dayName = new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' });
      return `
        <div class="bar-col">
          <div class="bar-value">${formatTime(d.total)}</div>
          <div class="bar" style="height:${heightPct}%"></div>
          <div class="bar-label">${dayName}</div>
        </div>`;
    })
    .join('');

  const langRowsHtml = sortedLangs
    .map(([lang, secs]) => {
      const pct = grandTotal > 0 ? Math.round((secs / grandTotal) * 100) : 0;
      return `
        <div class="lang-row">
          <div class="lang-name">${lang || 'plaintext'}</div>
          <div class="lang-bar-bg"><div class="lang-bar-fill" style="width:${pct}%"></div></div>
          <div class="lang-time">${formatTime(secs)}</div>
        </div>`;
    })
    .join('');

  panel.webview.html = `<!DOCTYPE html>
<html>
<head>
<style>
  body {
    font-family: var(--vscode-font-family);
    color: var(--vscode-foreground);
    padding: 24px 32px;
  }
  h1 { font-size: 20px; margin-bottom: 4px; }
  .subtitle { color: var(--vscode-descriptionForeground); margin-bottom: 24px; }
  .total-card {
    background: var(--vscode-editorWidget-background);
    border: 1px solid var(--vscode-widget-border, transparent);
    border-radius: 8px;
    padding: 16px 20px;
    margin-bottom: 28px;
    display: inline-block;
  }
  .total-card .big { font-size: 28px; font-weight: 600; }
  .chart {
    display: flex;
    align-items: flex-end;
    gap: 16px;
    height: 160px;
    margin-bottom: 40px;
    border-bottom: 1px solid var(--vscode-widget-border, #444);
    padding-bottom: 8px;
  }
  .bar-col { display: flex; flex-direction: column; align-items: center; flex: 1; height: 100%; justify-content: flex-end; }
  .bar-value { font-size: 11px; color: var(--vscode-descriptionForeground); margin-bottom: 4px; }
  .bar {
    width: 60%;
    min-height: 2px;
    background: var(--vscode-charts-blue, #3794ff);
    border-radius: 4px 4px 0 0;
  }
  .bar-label { font-size: 12px; margin-top: 6px; color: var(--vscode-descriptionForeground); }
  h2 { font-size: 15px; margin-bottom: 12px; }
  .lang-row { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
  .lang-name { width: 110px; font-size: 13px; text-transform: capitalize; }
  .lang-bar-bg { flex: 1; background: var(--vscode-editorWidget-background); border-radius: 4px; height: 10px; overflow: hidden; }
  .lang-bar-fill { height: 100%; background: var(--vscode-charts-green, #89d185); border-radius: 4px; }
  .lang-time { width: 60px; text-align: right; font-size: 12px; color: var(--vscode-descriptionForeground); }
</style>
</head>
<body>
  <h1>Your Coding Report</h1>
  <div class="subtitle">Last 7 days &middot; tracked 100% locally, no data leaves your machine</div>

  <div class="total-card">
    <div>Total this week</div>
    <div class="big">${formatTime(grandTotal)}</div>
  </div>

  <div class="chart">
    ${barsHtml}
  </div>

  <h2>Time by language</h2>
  ${langRowsHtml || '<div style="color:var(--vscode-descriptionForeground)">No data yet — start coding!</div>'}
</body>
</html>`;
}

function deactivate() {
  if (secondsTimer) clearInterval(secondsTimer);
}

module.exports = { activate, deactivate };
