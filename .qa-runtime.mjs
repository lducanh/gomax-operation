import fs from 'node:fs';
import path from 'node:path';

const DEBUG_URL = 'http://127.0.0.1:9222';
const DEMO_URL = 'http://127.0.0.1:8000';
const pages = fs.readdirSync('.').filter(name => name.endsWith('.html')).sort();

const targets = await fetch(`${DEBUG_URL}/json/list`).then(response => response.json());
const target = targets.find(item => item.type === 'page');
if (!target) throw new Error('Không tìm thấy Chrome page target');

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let sequence = 0;
const pending = new Map();
const eventWaiters = new Map();
let runtimeIssues = [];

socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result || {});
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    runtimeIssues.push(message.params.exceptionDetails?.text || 'Runtime exception');
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    runtimeIssues.push(message.params.args?.map(arg => arg.value || arg.description || '').join(' ') || 'console.error');
  }
  if (message.method === 'Log.entryAdded' && message.params.entry?.level === 'error') {
    runtimeIssues.push(message.params.entry.text || 'Log error');
  }
  const waiters = eventWaiters.get(message.method);
  if (waiters?.length) waiters.shift()(message.params || {});
});

function send(method, params = {}) {
  const id = ++sequence;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

function once(method, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const queue = eventWaiters.get(method) || [];
    const timer = setTimeout(() => reject(new Error(`Timeout: ${method}`)), timeout);
    queue.push(params => {
      clearTimeout(timer);
      resolve(params);
    });
    eventWaiters.set(method, queue);
  });
}

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
];
const screenshots = new Map([
  ['desktop:index.html', 'qa-tsp-desktop.png'],
  ['mobile:index.html', 'qa-tsp-mobile.png'],
  ['desktop:operations.html', 'qa-operations-desktop.png'],
  ['mobile:operations.html', 'qa-operations-mobile.png'],
  ['desktop:tt4b.html', 'qa-tt4b-desktop.png'],
  ['mobile:tt4b.html', 'qa-tt4b-mobile.png'],
]);

const results = [];
for (const viewport of viewports) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.name === 'mobile',
    screenWidth: viewport.width,
    screenHeight: viewport.height,
  });
  for (const page of pages) {
    runtimeIssues = [];
    const loaded = once('Page.loadEventFired');
    await send('Page.navigate', { url: `${DEMO_URL}/${page}?qa=v9-${viewport.name}` });
    await loaded;
    await pause(180);
    const evaluation = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const columns = row => [...row.cells].reduce((sum, cell) => sum + (cell.colSpan || 1), 0);
        const tableIssues = [...document.querySelectorAll('table')].flatMap((table, tableIndex) => {
          const expected = Math.max(0, ...[...table.tHead?.rows || []].map(columns));
          if (!expected) return [];
          return [...table.tBodies].flatMap(body => [...body.rows]).flatMap((row, rowIndex) => {
            if (!row.cells.length) return [];
            const actual = columns(row);
            return actual === expected ? [] : [{ table: table.id || tableIndex, row: rowIndex, expected, actual }];
          });
        });
        const chartNodes = [...document.querySelectorAll('.chart-wrap, .ops-chart, .tt-chart, [id*="Chart"], [id*="chart"]')];
        const emptyCharts = chartNodes.filter(node => {
          const style = getComputedStyle(node);
          if (style.display === 'none' || node.offsetParent === null) return false;
          return !node.querySelector('svg, canvas, .donut, .ops-bar, .tt-bar') && !node.textContent.trim();
        }).map(node => node.id || node.className);
        const docWidth = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0);
        const interactionIssues = [];
        const dataIssues = [];
        if (location.pathname.endsWith('/index.html')) {
          const shell = document.querySelector('.app-shell');
          if (innerWidth <= 1000) {
            const toggle = document.querySelector('[data-toggle-sidebar]');
            toggle?.click();
            if (!document.querySelector('.team-sidebar.open') || !document.querySelector('.sidebar.open') || !document.querySelector('.nav-backdrop.open')) {
              interactionIssues.push('Mobile menu không mở đủ hai sidebar/backdrop');
            }
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            if (document.querySelector('.team-sidebar.open, .sidebar.open, .nav-backdrop.open')) {
              interactionIssues.push('Escape không đóng mobile menu');
            }
          } else {
            for (const type of ['team', 'nav']) {
              const button = document.querySelector('[data-collapse="' + type + '"]');
              button?.click();
              if (!shell?.classList.contains(type + '-collapsed')) interactionIssues.push('Không thu gọn sidebar ' + type);
              button?.click();
              if (shell?.classList.contains(type + '-collapsed')) interactionIssues.push('Không mở lại sidebar ' + type);
            }
          }
        }
        if (location.pathname.endsWith('/tt4b.html') && window.TT4B?.state) {
          const state = window.TT4B.state;
          const sumBy = (rows, key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0);
          const canonicalTarget = 9200000000;
          for (const [name, value] of [
            ['BC', sumBy(state.businessCenters, 'target')],
            ['team', sumBy(state.teams, 'target')],
            ['staff', sumBy(state.staff, 'target')],
          ]) {
            if (value !== canonicalTarget) dataIssues.push('Target ' + name + ' = ' + value);
          }
          const dates = [...new Set(state.snapshots.map(item => item.date))].sort();
          if (dates.length !== 5 || dates.at(-1) !== '2026-08-05') dataIssues.push('Snapshot dates: ' + dates.join(','));
          for (const account of state.accounts) {
            const snapshots = state.snapshots.filter(item => item.accountId === account.id);
            for (const [field, source] of [['actualSpend', 'actual'], ['eligibleSpend', 'eligible'], ['attributedSpend', 'attributed'], ['confirmedSpend', 'confirmed']]) {
              if (sumBy(snapshots, source) !== account[field]) dataIssues.push('Snapshot lệch ' + account.id + ' ' + field);
            }
          }
          const activeByMonth = state.barems.filter(item => item.month === '08/2026' && item.status === 'Đang áp dụng');
          if (activeByMonth.length !== 1) dataIssues.push('Số Barem active tháng 08: ' + activeByMonth.length);
          const eligibleRule = activeByMonth[0]?.rules.find(rule => rule.source === 'eligibleSpend');
          if (eligibleRule?.target !== canonicalTarget) dataIssues.push('Barem target = ' + eligibleRule?.target);
          for (const account of state.accounts) {
            const result = window.TT4B.services.aap.qualification(account);
            if (result.status !== 'Đủ điều kiện') continue;
            const program = result.program;
            if (!program?.approved || program.status !== 'Đang áp dụng' || program.month !== '08/2026') {
              dataIssues.push('AAP gate sai: ' + account.id);
            }
          }
          const qualifiedCount = state.accounts.filter(account => window.TT4B.services.aap.qualification(account).status === 'Đủ điều kiện').length;
          const activeProgramCount = state.aapPrograms.filter(program => program.month === '08/2026' && program.status === 'Đang áp dụng' && program.approved).length;
          if (qualifiedCount !== 3) dataIssues.push('AAP qualified = ' + qualifiedCount);
          if (activeProgramCount !== 2) dataIssues.push('AAP active = ' + activeProgramCount);
        }
        if (location.pathname.endsWith('/tt4b-ad-accounts.html')) {
          const program = document.querySelector('#ttAccountProgram');
          const staff = document.querySelector('#ttAccountStaff');
          const rowCount = () => document.querySelectorAll('#ttAccountRows > tr').length;
          if (rowCount() !== 30) interactionIssues.push('Account table initial rows = ' + rowCount());
          if (program) {
            program.value = 'AAP-GROWTH-08';
            program.dispatchEvent(new Event('change', { bubbles: true }));
            if (rowCount() !== 10) interactionIssues.push('Program filter rows = ' + rowCount());
            program.value = '';
            program.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (staff) {
            staff.value = 'STF-001';
            staff.dispatchEvent(new Event('change', { bubbles: true }));
            if (rowCount() !== 4) interactionIssues.push('Staff filter rows = ' + rowCount());
            staff.value = '';
            staff.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        return {
          title: document.title,
          innerWidth,
          docWidth,
          overflowX: Math.max(0, docWidth - innerWidth),
          tableCount: document.querySelectorAll('table').length,
          tableIssues,
          chartCount: chartNodes.length,
          emptyCharts,
          appChrome: Boolean(document.querySelector('.team-sidebar')),
          navBackdrop: Boolean(document.querySelector('.nav-backdrop')),
          interactionIssues,
          dataIssues,
        };
      })()`
    });
    const metrics = evaluation.result.value;
    const screenshotName = screenshots.get(`${viewport.name}:${page}`);
    if (screenshotName) {
      const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      fs.writeFileSync(path.resolve(screenshotName), Buffer.from(shot.data, 'base64'));
    }
    results.push({ viewport: viewport.name, page, ...metrics, runtimeIssues: [...new Set(runtimeIssues)] });
  }
}

const failures = results.filter(result =>
  result.overflowX > 1 || result.tableIssues.length || result.emptyCharts.length || result.runtimeIssues.length || result.interactionIssues.length || result.dataIssues.length
);
console.log(JSON.stringify({
  pages: pages.length,
  checks: results.length,
  failures: failures.length,
  details: failures,
}, null, 2));

socket.close();
process.exitCode = failures.length ? 1 : 0;
