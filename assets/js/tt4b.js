(function () {
  'use strict';

  /*
   * TT4B Performance Management demo
   * --------------------------------
   * The data layer below is intentionally deterministic. UI pages read from the
   * same entities and services, which makes dashboard totals, tables, reports,
   * performance results and AI answers reconcile with one another.
   */

  const PERIOD = '08/2026';
  const AS_OF_DATE = '2026-08-05';
  const AS_OF_DAY = 5;
  const DAYS_IN_PERIOD = 31;
  const KPI_TARGET = 9200000000;
  const UPDATED_AT = '14:30, 05/08/2026';
  const STORE_KEY = 'gomax.tt4b.demo.v2';
  const DAY_MS = 24 * 60 * 60 * 1000;
  const METRIC_SOURCES = [
    { id: 'eligibleSpend', name: 'Eligible Spend' },
    { id: 'confirmedSpend', name: 'Confirmed Spend' },
    { id: 'activeAccounts', name: 'Tài khoản active' },
    { id: 'spendGrowth', name: 'Tăng trưởng' },
    { id: 'activeBC', name: 'BC vận hành ổn định' },
    { id: 'aapQualified', name: 'Đạt AAP' },
    { id: 'retention', name: 'Tỷ lệ giữ chân' }
  ];
  const BAREM_APPROVERS = [
    { id: 'bod', name: 'BOD · Nguyễn Anh' },
    { id: 'finance', name: 'Finance Director · Phương Lê' }
  ];
  const $ = (id) => document.getElementById(id);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>'"]/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    })[character]);
  }

  function normalize(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
  }

  function formatMoney(value, compact) {
    const number = Number(value) || 0;
    if (compact && Math.abs(number) >= 1e9) {
      return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(number / 1e9) + ' tỷ ₫';
    }
    if (compact && Math.abs(number) >= 1e6) {
      return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(number / 1e6) + ' triệu ₫';
    }
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(number) + ' ₫';
  }

  function formatNumber(value) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(Number(value) || 0);
  }

  function formatPercent(value, digits) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits == null ? 1 : digits }).format(Number(value) || 0) + '%';
  }

  function sum(rows, pick) {
    return rows.reduce((total, row) => total + Number(pick ? pick(row) : row || 0), 0);
  }

  function toast(message) {
    if (window.GoMax && typeof window.GoMax.toast === 'function') {
      window.GoMax.toast(message);
      return;
    }
    let node = $('toast');
    if (!node) {
      node = document.createElement('div');
      node.id = 'toast';
      node.className = 'toast';
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(window.__tt4bToastTimer);
    window.__tt4bToastTimer = setTimeout(() => node.classList.remove('show'), 2400);
  }

  function statusTone(status) {
    const value = normalize(status);
    if (/hoat dong|dang ap dung|da khoa|da duyet|thanh cong|dat kpi|kha nang dat cao|dung tien do/.test(value)) return 'success';
    if (/loi|mat quyen|han che|nguy co|khong dat|qua han|huy/.test(value)) return 'danger';
    if (/cho|nhap|khong phat sinh|can chu y|dang ket noi|tam dung|gan dat/.test(value)) return 'warning';
    return 'neutral';
  }

  function badge(status) {
    const tone = statusTone(status);
    return '<span class="tt-badge ' + tone + ' tt-' + tone + '">' + escapeHtml(status) + '</span>';
  }

  function monthLabel(value, fallback) {
    const raw = String(value || fallback || '');
    const iso = /^(\d{4})-(\d{2})$/.exec(raw);
    return iso ? iso[2] + '/' + iso[1] : raw;
  }

  function dateFromDisplay(value) {
    const raw = String(value || '').trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (iso) return new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
    const display = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
    if (display) return new Date(Date.UTC(Number(display[3]), Number(display[2]) - 1, Number(display[1])));
    return null;
  }

  function dateRangeIsValid(start, end) {
    const from = dateFromDisplay(start);
    const to = dateFromDisplay(end);
    return Boolean(from && to && from.getTime() <= to.getTime());
  }

  function periodCode(month) {
    const match = /^(\d{2})\/(\d{4})$/.exec(String(month || ''));
    return match ? match[1] + match[2].slice(-2) : String(month || '').replace(/\D/g, '').slice(0, 4);
  }

  function localizedStatus(value, fallback) {
    const map = { active: 'Đang áp dụng', review: 'Chờ duyệt', draft: 'Nháp', locked: 'Đã khóa', connecting: 'Đang kết nối', paused: 'Tạm dừng' };
    return map[String(value || '').toLowerCase()] || value || fallback;
  }

  function marketLabel(value) {
    const map = { Vietnam: 'Việt Nam', SEA: 'Đông Nam Á', Thailand: 'Thái Lan', US: 'Hoa Kỳ' };
    return map[value] || value;
  }

  function bcStatusLabel(value) {
    const map = { active: 'Hoạt động', connecting: 'Đang kết nối', paused: 'Tạm dừng', error: 'Lỗi đồng bộ', lost: 'Mất quyền truy cập', disconnected: 'Đã ngắt kết nối' };
    return map[value] || value;
  }

  function initials(name) {
    return String(name).split(/\s+/).slice(-2).map((part) => part.charAt(0)).join('').toUpperCase();
  }

  function storageRead() {
    try {
      return JSON.parse(sessionStorage.getItem(STORE_KEY) || '{}');
    } catch (error) {
      return {};
    }
  }

  function storageWrite(state) {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({
        businessCenters: state.businessCenters,
        barems: state.barems,
        aapPrograms: state.aapPrograms,
        workflowIndex: state.workflowIndex,
        syncRevision: state.syncRevision,
        syncLogs: state.syncLogs.slice(0, 24),
        auditLogs: state.auditLogs.slice(0, 30)
      }));
    } catch (error) {
      /* Session storage is an enhancement; the demo still works without it. */
    }
  }

  const teams = [
    { id: 'TEAM-NORTH', name: 'TT4B North', leaderId: 'STF-001', target: 3400000000 },
    { id: 'TEAM-CENTRAL', name: 'TT4B Central', leaderId: 'STF-004', target: 2800000000 },
    { id: 'TEAM-SOUTH', name: 'TT4B South', leaderId: 'STF-006', target: 3000000000 }
  ];

  const staff = [
    { id: 'STF-001', name: 'Minh Trần', role: 'Team Leader', teamId: 'TEAM-NORTH', target: 1200000000 },
    { id: 'STF-002', name: 'Hoàng Nam', role: 'Account Manager', teamId: 'TEAM-NORTH', target: 1120000000 },
    { id: 'STF-003', name: 'Thu Hà', role: 'Ads Operator', teamId: 'TEAM-NORTH', target: 1080000000 },
    { id: 'STF-004', name: 'Quang Huy', role: 'Team Leader', teamId: 'TEAM-CENTRAL', target: 1450000000 },
    { id: 'STF-005', name: 'Bảo Ngọc', role: 'Account Manager', teamId: 'TEAM-CENTRAL', target: 1350000000 },
    { id: 'STF-006', name: 'Gia Linh', role: 'Team Leader', teamId: 'TEAM-SOUTH', target: 1120000000 },
    { id: 'STF-007', name: 'Đức Long', role: 'Sales Executive', teamId: 'TEAM-SOUTH', target: 980000000 },
    { id: 'STF-008', name: 'Khánh Vy', role: 'Ads Operator', teamId: 'TEAM-SOUTH', target: 900000000 }
  ];

  const baseBusinessCenters = [
    { id: 'BC-GMX-001', name: 'Stellar Commerce Asia', owner: 'GoMax Holdings', permission: 'Admin Partner', market: 'Việt Nam', timezone: 'UTC+7', currency: 'VND', managerId: 'STF-001', teamId: 'TEAM-NORTH', target: 2050000000, status: 'Hoạt động', lastSync: UPDATED_AT, warning: 'Không có' },
    { id: 'BC-GMX-002', name: 'Aurora Brand Network', owner: 'Aurora Group', permission: 'Finance Analyst', market: 'Việt Nam', timezone: 'UTC+7', currency: 'VND', managerId: 'STF-002', teamId: 'TEAM-NORTH', target: 1750000000, status: 'Hoạt động', lastSync: UPDATED_AT, warning: '1 tài khoản gần AAP' },
    { id: 'BC-GMX-003', name: 'Vertex SEA Commerce', owner: 'Vertex SEA', permission: 'Admin Partner', market: 'Thái Lan', timezone: 'UTC+7', currency: 'THB', managerId: 'STF-004', teamId: 'TEAM-CENTRAL', target: 1550000000, status: 'Hoạt động', lastSync: UPDATED_AT, warning: '1 tài khoản bị hạn chế' },
    { id: 'BC-GMX-004', name: 'Nova D2C Portfolio', owner: 'Nova Consumer', permission: 'Standard', market: 'Việt Nam', timezone: 'UTC+7', currency: 'VND', managerId: 'STF-005', teamId: 'TEAM-CENTRAL', target: 1350000000, status: 'Hoạt động', lastSync: UPDATED_AT, warning: '2 tài khoản không chi tiêu' },
    { id: 'BC-GMX-005', name: 'Kinetic Growth Hub', owner: 'Kinetic Labs', permission: 'Admin Partner', market: 'Indonesia', timezone: 'UTC+7', currency: 'IDR', managerId: 'STF-006', teamId: 'TEAM-SOUTH', target: 1300000000, status: 'Lỗi đồng bộ', lastSync: '09:12, 05/08/2026', warning: 'API timeout lúc 09:30' },
    { id: 'BC-GMX-006', name: 'Orion Cross-border', owner: 'Orion Global', permission: 'Standard', market: 'Singapore', timezone: 'UTC+8', currency: 'USD', managerId: 'STF-007', teamId: 'TEAM-SOUTH', target: 1200000000, status: 'Mất quyền truy cập', lastSync: '17:45, 04/08/2026', warning: 'Cần cấp lại quyền' }
  ];

  const accountNames = [
    'Lumière Beauty VN', 'Mellow Home Official', 'Bếp Việt Select', 'An Nhiên Skincare', 'Nori Kids',
    'Aurora Fashion', 'Kanso Living', 'TOHA Wellness', 'Urban Fit Gear', 'Mộc Nhiên House',
    'Vertex Gadget TH', 'Siam Daily Care', 'Mango Tech Store', 'Ame Beauty TH', 'Tara Active',
    'Nova Nutrition', 'Lala Beauty Mall', 'Bamboo Basics', 'Ocha Food Lab', 'Mira Pet Care',
    'Kinetic Gadget ID', 'Rasa Home ID', 'Nusa Beauty', 'Tempo Sports', 'Sora Baby ID',
    'Orion SG Market', 'Peak Outdoor SG', 'Neko Beauty SG', 'Halo Smart Home', 'Vivid Living SG'
  ];

  const spendMatrix = [
    620, 480, 350, 220, 0,
    550, 430, 310, 180, 0,
    500, 390, 270, 160, 0,
    460, 340, 230, 140, 0,
    410, 300, 210, 120, 0,
    370, 260, 190, 100, 0
  ];

  const growthMatrix = [18, 12, 8, -11, -100, 22, 14, 7, -8, -100, 16, 9, 5, -18, -100, 11, 6, -4, -13, -100, 19, 10, 3, -21, -100, 13, 8, -6, -17, -100];
  const accountStatuses = ['Đang hoạt động', 'Đang hoạt động', 'Đang hoạt động', 'Bị hạn chế', 'Không phát sinh chi tiêu'];

  const baseAAPPrograms = [
    { id: 'AAP-GROWTH-08', code: 'AAP-GR-0826', name: 'Tăng trưởng tài khoản mới', month: '08/2026', start: '01/08/2026', end: '31/08/2026', market: 'Việt Nam', audience: 'Tài khoản mới dưới 90 ngày', minSpend: 350000000, reward: '1,5% Eligible Spend', status: 'Đang áp dụng', approved: true, updatedAt: '05/08/2026', documents: [{ name: 'Thông báo chính', type: 'Text', version: 1 }, { name: 'FAQ chương trình', type: 'PDF', version: 2 }] },
    { id: 'AAP-SPEND-08', code: 'AAP-SP-0826', name: 'Thúc đẩy chi tiêu tháng 08', month: '08/2026', start: '01/08/2026', end: '31/08/2026', market: 'Đông Nam Á', audience: 'Tài khoản đang hoạt động', minSpend: 500000000, reward: 'Thưởng mốc 12 triệu', status: 'Đang áp dụng', approved: true, updatedAt: '04/08/2026', documents: [{ name: 'Chính sách thưởng', type: 'Word', version: 1 }, { name: 'Bổ sung điều kiện 05/08', type: 'Text', version: 2 }] },
    { id: 'AAP-REACT-08', code: 'AAP-RA-0826', name: 'Tái kích hoạt tài khoản', month: '08/2026', start: '05/08/2026', end: '31/08/2026', market: 'Việt Nam', audience: 'Tài khoản ngừng chi tiêu 30 ngày', minSpend: 250000000, reward: 'Tín dụng 8 triệu', status: 'Chờ duyệt', approved: false, updatedAt: '03/08/2026', documents: [{ name: 'Điều kiện tái kích hoạt', type: 'Text', version: 1 }, { name: 'Danh sách whitelist', type: 'Excel', version: 1 }] },
    { id: 'AAP-BEAUTY-07', code: 'AAP-BT-0726', name: 'Beauty Mega Growth', month: '07/2026', start: '01/07/2026', end: '31/07/2026', market: 'Đông Nam Á', audience: 'Ngành Beauty', minSpend: 300000000, reward: '2% tăng trưởng', status: 'Đã hết hạn', approved: true, updatedAt: '31/07/2026', documents: [{ name: 'Thông báo chương trình', type: 'PDF', version: 1 }, { name: 'Kết quả đối soát', type: 'Excel', version: 1 }] }
  ];

  const baseBarems = [
    {
      id: 'BRM-0826-V2', name: 'Barem BOD TT4B tháng 08', month: '08/2026', version: 2, scope: 'Toàn bộ TT4B', status: 'Đang áp dụng', creator: 'Nguyễn Anh', approverId: 'bod', approver: 'BOD · Nguyễn Anh', updatedAt: '02/08/2026',
      rules: [
        { id: 'R-ELIGIBLE', name: 'Eligible Spend', code: 'ELIGIBLE_SPEND', type: 'Tỷ lệ', source: 'eligibleSpend', target: KPI_TARGET, unit: 'VND', weight: 40, minimum: 0, cap: 120, formula: 'linear', allowOver: true },
        { id: 'R-ACTIVE', name: 'Tài khoản phát sinh chi tiêu', code: 'ACTIVE_ACCOUNTS', type: 'Số lượng', source: 'activeAccounts', target: 24, unit: 'Tài khoản', weight: 20, minimum: 18, cap: 100, formula: 'linear', allowOver: false },
        { id: 'R-GROWTH', name: 'Tăng trưởng chi tiêu', code: 'SPEND_GROWTH', type: 'Tỷ lệ', source: 'spendGrowth', target: 10, unit: '%', weight: 15, minimum: 0, cap: 120, formula: 'stepped', allowOver: true },
        { id: 'R-BC', name: 'BC vận hành ổn định', code: 'ACTIVE_BC', type: 'Số lượng', source: 'activeBC', target: 5, unit: 'BC', weight: 10, minimum: 4, cap: 100, formula: 'binary', allowOver: false },
        { id: 'R-AAP', name: 'Tài khoản đạt AAP', code: 'AAP_QUALIFIED', type: 'Số lượng', source: 'aapQualified', target: 8, unit: 'Tài khoản', weight: 15, minimum: 4, cap: 120, formula: 'stepped', allowOver: true }
      ]
    },
    {
      id: 'BRM-0726-V1', name: 'Barem BOD TT4B tháng 07', month: '07/2026', version: 1, scope: 'Toàn bộ TT4B', status: 'Đã khóa', creator: 'Nguyễn Anh', approverId: 'bod', approver: 'BOD · Nguyễn Anh', updatedAt: '02/08/2026',
      rules: [
        { id: 'R7-CONF', name: 'Confirmed Spend', code: 'CONFIRMED_SPEND', type: 'Tỷ lệ', source: 'confirmedSpend', target: 6800000000, unit: 'VND', weight: 40, minimum: 0, cap: 110, formula: 'linear', allowOver: true },
        { id: 'R7-ACTIVE', name: 'Tài khoản phát sinh chi tiêu', code: 'ACTIVE_ACCOUNTS', type: 'Số lượng', source: 'activeAccounts', target: 22, unit: 'Tài khoản', weight: 25, minimum: 17, cap: 100, formula: 'linear', allowOver: false },
        { id: 'R7-RET', name: 'Tỷ lệ giữ chân', code: 'RETENTION', type: 'Tỷ lệ', source: 'retention', target: 92, unit: '%', weight: 20, minimum: 80, cap: 100, formula: 'linear', allowOver: false },
        { id: 'R7-AAP', name: 'Tài khoản đạt AAP', code: 'AAP_QUALIFIED', type: 'Số lượng', source: 'aapQualified', target: 7, unit: 'Tài khoản', weight: 15, minimum: 3, cap: 110, formula: 'stepped', allowOver: true }
      ]
    }
  ];

  function makeAccounts(syncRevision) {
    return accountNames.map((name, index) => {
      const bc = baseBusinessCenters[Math.floor(index / 5)];
      let actual = spendMatrix[index] * 1000000;
      if (index === 0) actual += (syncRevision || 0) * 5000000;
      let status = accountStatuses[index % 5];
      if (bc.id === 'BC-GMX-005' && index % 5 === 3) status = 'Lỗi đồng bộ';
      if (bc.id === 'BC-GMX-006' && index % 5 === 3) status = 'Mất quyền truy cập';
      const eligibilityRate = /hạn chế|Lỗi|Mất quyền/i.test(status) ? 0.82 : 0.94;
      const eligible = Math.round(actual * eligibilityRate);
      const attributed = Math.round(eligible * (index % 7 === 0 ? 0.9 : 1));
      const confirmed = Math.round(attributed * (index % 6 === 0 ? 0.91 : 0.96));
      const staffMember = staff[index % staff.length];
      const program = baseAAPPrograms[index % 3];
      const target = actual ? Math.round(actual / (0.68 + (index % 5) * 0.035)) : 280000000 + (index % 4) * 40000000;
      return {
        id: 'ADV-' + String(720001 + index),
        name,
        bcId: bc.id,
        client: name.replace(/\s+(VN|TH|ID|SG|Official|Store|Mall|Market)$/i, ''),
        market: bc.market,
        timezone: bc.timezone,
        currency: bc.currency,
        staffId: staffMember.id,
        teamId: staffMember.teamId,
        actualSpend: actual,
        eligibleSpend: eligible,
        attributedSpend: attributed,
        confirmedSpend: confirmed,
        growth: growthMatrix[index],
        programId: program.id,
        target,
        status,
        lastSync: bc.lastSync,
        warning: status === 'Đang hoạt động' ? (actual < program.minSpend && actual >= program.minSpend * 0.8 ? 'Gần đạt mốc AAP' : 'Không có') : status,
        assignments: [{ staffId: staffMember.id, role: staffMember.role, contribution: index % 7 === 0 ? 90 : 100, start: '01/08/2026' }]
      };
    });
  }

  function makeDailySnapshots(accounts) {
    const start = Date.UTC(2026, 7, 1);
    return accounts.flatMap((account, accountIndex) => {
      if (!account.actualSpend) {
        return Array.from({ length: AS_OF_DAY }, (_, day) => ({
          accountId: account.id,
          date: new Date(start + day * DAY_MS).toISOString().slice(0, 10),
          actual: 0, eligible: 0, attributed: 0, confirmed: 0,
          source: 'TikTok Business API', syncedAt: account.lastSync
        }));
      }
      const weights = Array.from({ length: AS_OF_DAY }, (_, day) => 0.82 + (day % 7) * 0.045 + ((accountIndex + day) % 5) * 0.025);
      const totalWeight = sum(weights);
      const allocated = { actual: 0, eligible: 0, attributed: 0, confirmed: 0 };
      return weights.map((weight, day) => {
        const isLast = day === weights.length - 1;
        const allocate = (key, total) => {
          const value = isLast ? total - allocated[key] : Math.round(total * weight / totalWeight);
          allocated[key] += value;
          return value;
        };
        return {
          accountId: account.id,
          date: new Date(start + day * DAY_MS).toISOString().slice(0, 10),
          actual: allocate('actual', account.actualSpend),
          eligible: allocate('eligible', account.eligibleSpend),
          attributed: allocate('attributed', account.attributedSpend),
          confirmed: allocate('confirmed', account.confirmedSpend),
          source: 'TikTok Business API',
          syncedAt: account.lastSync
        };
      });
    });
  }

  function createState() {
    const saved = storageRead();
    const syncRevision = Number(saved.syncRevision) || 0;
    const accounts = makeAccounts(syncRevision);
    return {
      teams: clone(teams),
      staff: clone(staff),
      businessCenters: Array.isArray(saved.businessCenters) ? saved.businessCenters : clone(baseBusinessCenters),
      accounts,
      snapshots: makeDailySnapshots(accounts),
      barems: Array.isArray(saved.barems) ? saved.barems : clone(baseBarems),
      aapPrograms: Array.isArray(saved.aapPrograms) ? saved.aapPrograms : clone(baseAAPPrograms),
      workflowIndex: Number.isInteger(saved.workflowIndex) ? saved.workflowIndex : 2,
      syncRevision,
      reports: [
        { id: 'RPT-003', name: 'Báo cáo KPI BOD · Tháng 07', type: 'KPI BOD', createdAt: '02/08/2026', creator: 'Nguyễn Anh' },
        { id: 'RPT-002', name: 'Đối soát AAP · Tháng 07', type: 'Chương trình AAP', createdAt: '01/08/2026', creator: 'Quang Huy' },
        { id: 'RPT-001', name: 'Hiệu suất TT4B · Tuần 31', type: 'Hiệu suất team', createdAt: '31/07/2026', creator: 'TT4B AI' }
      ],
      syncLogs: Array.isArray(saved.syncLogs) ? saved.syncLogs : [
        { time: UPDATED_AT, target: '4 Business Center', records: 100, status: 'Thành công', detail: 'Actual Spend và trạng thái tài khoản đến 05/08' },
        { time: '09:30, 05/08/2026', target: 'Kinetic Growth Hub', records: 0, status: 'Lỗi', detail: 'API timeout sau 30 giây' },
        { time: '17:45, 04/08/2026', target: 'Orion Cross-border', records: 128, status: 'Cảnh báo', detail: 'Mất quyền với 1 advertiser' }
      ],
      auditLogs: Array.isArray(saved.auditLogs) ? saved.auditLogs : [
        { time: '14:05, 05/08/2026', actor: 'Quang Huy', action: 'Xác nhận Eligible Spend', object: 'Vertex SEA Commerce', before: '1,18 tỷ', after: '1,21 tỷ', reason: 'Đối soát dữ liệu hoàn tất' },
        { time: '11:20, 05/08/2026', actor: 'Nguyễn Anh', action: 'Cập nhật Barem', object: 'BRM-0826-V2', before: 'Version 1', after: 'Version 2', reason: 'Điều chỉnh mốc AAP' },
        { time: '09:32, 05/08/2026', actor: 'Hệ thống', action: 'Ghi nhận lỗi đồng bộ', object: 'BC-GMX-005', before: 'Hoạt động', after: 'Lỗi đồng bộ', reason: 'TikTok API timeout' },
        { time: '16:10, 04/08/2026', actor: 'Gia Linh', action: 'Đổi người phụ trách', object: 'ADV-720025', before: 'Đức Long', after: 'Khánh Vy', reason: 'Cân bằng tải team' }
      ]
    };
  }

  const state = createState();

  function addAudit(action, object, before, after, reason, actor) {
    state.auditLogs.unshift({
      time: '14:32, 05/08/2026', actor: actor || 'Nguyễn Anh', action, object,
      before: before || '—', after: after || '—', reason: reason || 'Thao tác demo'
    });
    storageWrite(state);
  }

  class ForecastService {
    static calculate(actual, target, daysElapsed, totalDays) {
      const elapsed = Math.max(1, Number(daysElapsed) || 20);
      const total = Math.max(elapsed, Number(totalDays) || 31);
      const current = Number(actual) || 0;
      const goal = Number(target) || 0;
      const remainingDays = Math.max(0, total - elapsed);
      const averageDaily = current / elapsed;
      const projected = averageDaily * total;
      const gap = goal - current;
      const achievement = goal ? current / goal * 100 : 0;
      const timeProgress = elapsed / total * 100;
      const projectionRate = goal ? projected / goal * 100 : 0;
      let probability = 'Không đủ dữ liệu';
      if (current > 0 && goal > 0) {
        if (projectionRate >= 110) probability = 'Khả năng đạt cao';
        else if (projectionRate >= 98) probability = 'Đang đúng tiến độ';
        else if (projectionRate >= 88) probability = 'Cần chú ý';
        else probability = 'Nguy cơ không đạt';
      }
      return {
        daysElapsed: elapsed,
        totalDays: total,
        remainingDays,
        timeProgress,
        achievement,
        averageDaily,
        neededDaily: remainingDays ? Math.max(0, gap) / remainingDays : 0,
        projected,
        gap,
        probability
      };
    }
  }

  class BaremEngine {
    static validateRules(rules) {
      const errors = [];
      const list = Array.isArray(rules) ? rules : [];
      const totalWeight = sum(list, (rule) => rule.weight);
      if (!list.length) errors.push('Barem cần ít nhất một KPI.');
      if (Math.abs(totalWeight - 100) > 0.001) errors.push('Tổng trọng số phải bằng 100%.');
      list.forEach((rule, index) => {
        if (!String(rule.name || '').trim()) errors.push('KPI #' + (index + 1) + ' chưa có tên.');
        if (!String(rule.code || '').trim()) errors.push('KPI #' + (index + 1) + ' chưa có mã.');
        if (!METRIC_SOURCES.some((source) => source.id === rule.source)) errors.push('Nguồn dữ liệu KPI #' + (index + 1) + ' không được hỗ trợ.');
        if (!(Number(rule.target) > 0)) errors.push('Mục tiêu KPI #' + (index + 1) + ' phải lớn hơn 0.');
        if (!(Number(rule.weight) > 0) || Number(rule.weight) > 100) errors.push('Trọng số KPI #' + (index + 1) + ' phải từ 1–100%.');
      });
      const codes = list.map((rule) => normalize(rule.code)).filter(Boolean);
      if (new Set(codes).size !== codes.length) errors.push('Mã KPI trong một barem không được trùng nhau.');
      return { valid: errors.length === 0, errors, totalWeight };
    }

    static calculateRule(rule, actual) {
      const target = Number(rule.target) || 0;
      const value = Number(actual) || 0;
      const rawRate = target ? value / target * 100 : 0;
      const cap = rule.allowOver ? Number(rule.cap || 120) : 100;
      let scoringRate;
      if (Number(rule.minimum) > 0 && value < Number(rule.minimum)) {
        scoringRate = 0;
      } else if (rule.formula === 'binary') {
        scoringRate = value >= target ? 100 : 0;
      } else if (rule.formula === 'stepped') {
        if (rawRate < 80) scoringRate = 0;
        else if (rawRate < 100) scoringRate = 70;
        else if (rawRate < 120) scoringRate = 100;
        else scoringRate = 120;
      } else if (rule.formula === 'range') {
        scoringRate = value < Number(rule.minimum || 0) ? 0 : Math.min(rawRate, cap);
      } else {
        scoringRate = Math.min(rawRate, cap);
      }
      scoringRate = Math.min(scoringRate, cap);
      const score = Number(rule.weight || 0) * scoringRate / 100;
      return { actual: value, target, rawRate, scoringRate, score, weight: Number(rule.weight) || 0 };
    }

    static calculate(barem, metrics) {
      const rules = (barem && barem.rules) || [];
      const results = rules.map((rule) => ({ rule, result: BaremEngine.calculateRule(rule, metrics[rule.source]) }));
      return { score: sum(results, (item) => item.result.score), results, validation: BaremEngine.validateRules(rules) };
    }
  }

  class BCService {
    constructor(appState) { this.state = appState; }
    list() { return this.state.businessCenters.map((bc) => this.summary(bc)); }
    get(id) { const bc = this.state.businessCenters.find((item) => item.id === id); return bc ? this.summary(bc) : null; }
    summary(bc) {
      const accounts = this.state.accounts.filter((account) => account.bcId === bc.id);
      const actualSpend = sum(accounts, (account) => account.actualSpend);
      const eligibleSpend = sum(accounts, (account) => account.eligibleSpend);
      const confirmedSpend = sum(accounts, (account) => account.confirmedSpend);
      const target = Number(bc.target) || 0;
      return Object.assign({}, bc, {
        accountCount: accounts.length,
        spendingAccounts: accounts.filter((account) => account.actualSpend > 0).length,
        actualSpend,
        eligibleSpend,
        confirmedSpend,
        achievement: target ? eligibleSpend / target * 100 : 0,
        forecast: ForecastService.calculate(eligibleSpend, target, AS_OF_DAY, DAYS_IN_PERIOD)
      });
    }
    create(payload) {
      if (!payload.name || !payload.id) throw new Error('Vui lòng nhập tên và BC ID.');
      if (this.state.businessCenters.some((bc) => normalize(bc.id) === normalize(payload.id))) throw new Error('BC ID đã tồn tại.');
      this.state.businessCenters.push(payload);
      addAudit('Thêm Business Center', payload.id, '—', payload.name, 'Tạo BC demo');
      storageWrite(this.state);
      return payload;
    }
  }

  class AdAccountService {
    constructor(appState) { this.state = appState; }
    list(filters) {
      const values = filters || {};
      const query = normalize(values.query);
      return this.state.accounts.filter((account) => {
        const haystack = normalize(account.name + ' ' + account.id + ' ' + account.client);
        const status = normalize(account.status);
        const requestedStatus = normalize(values.status);
        let statusMatches = !requestedStatus || status === requestedStatus;
        if (/active|hoat dong/.test(requestedStatus)) statusMatches = account.status === 'Đang hoạt động';
        if (/no.?spend|khong phat sinh/.test(requestedStatus)) statusMatches = account.actualSpend === 0;
        if (/spending|co chi tieu/.test(requestedStatus)) statusMatches = account.actualSpend > 0;
        if (/restricted|han che/.test(requestedStatus)) statusMatches = account.status === 'Bị hạn chế';
        if (/closed|da dong/.test(requestedStatus)) statusMatches = account.status === 'Đã đóng';
        if (/lost|mat quyen/.test(requestedStatus)) statusMatches = account.status === 'Mất quyền truy cập';
        if (/sync.?error|loi dong bo/.test(requestedStatus)) statusMatches = account.status === 'Lỗi đồng bộ';
        return (!query || haystack.includes(query)) && (!values.bcId || account.bcId === values.bcId) && statusMatches;
      });
    }
    byBC(id) { return this.state.accounts.filter((account) => account.bcId === id); }
  }

  class SpendService {
    constructor(appState) { this.state = appState; }
    totals(accounts) {
      const rows = accounts || this.state.accounts;
      return {
        actualSpend: sum(rows, (account) => account.actualSpend),
        eligibleSpend: sum(rows, (account) => account.eligibleSpend),
        attributedSpend: sum(rows, (account) => account.attributedSpend),
        confirmedSpend: sum(rows, (account) => account.confirmedSpend)
      };
    }
    daily(accounts) {
      const ids = new Set((accounts || this.state.accounts).map((account) => account.id));
      const map = new Map();
      this.state.snapshots.forEach((snapshot) => {
        if (!ids.has(snapshot.accountId)) return;
        const current = map.get(snapshot.date) || { date: snapshot.date, actual: 0, eligible: 0, attributed: 0, confirmed: 0 };
        current.actual += snapshot.actual;
        current.eligible += snapshot.eligible;
        current.attributed += snapshot.attributed;
        current.confirmed += snapshot.confirmed;
        map.set(snapshot.date, current);
      });
      return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
    }
  }

  class AAPService {
    constructor(appState) { this.state = appState; }
    programFor(account) { return this.state.aapPrograms.find((program) => program.id === account.programId); }
    marketMatches(programMarket, accountMarket) {
      const programValue = normalize(marketLabel(programMarket));
      const accountValue = normalize(marketLabel(accountMarket));
      if (/dong nam a|sea/.test(programValue)) return /viet nam|thai lan|indonesia|singapore|dong nam a|sea/.test(accountValue);
      return programValue === accountValue;
    }
    qualification(account) {
      const program = this.programFor(account);
      if (!program) return { status: 'Không áp dụng', remaining: 0, program: null };
      const asOf = dateFromDisplay(AS_OF_DATE);
      const start = dateFromDisplay(program.start);
      const end = dateFromDisplay(program.end);
      const isApprovedAndActive = program.approved === true && program.status === 'Đang áp dụng';
      const isInPeriod = Boolean(asOf && start && end && asOf >= start && asOf <= end);
      const isActiveAccount = account.status === 'Đang hoạt động' && account.actualSpend > 0;
      const isRightMarket = this.marketMatches(program.market, account.market);
      if (!isApprovedAndActive) return { status: 'Không áp dụng', remaining: 0, program, reason: 'Chương trình chưa được duyệt và kích hoạt.' };
      if (!isInPeriod) return { status: 'Không áp dụng', remaining: 0, program, reason: 'Ngoài thời gian hiệu lực.' };
      if (!isRightMarket) return { status: 'Không áp dụng', remaining: 0, program, reason: 'Không thuộc thị trường áp dụng.' };
      if (!isActiveAccount) return { status: 'Không áp dụng', remaining: 0, program, reason: 'Tài khoản chưa active hoặc chưa phát sinh chi tiêu.' };
      const remaining = Math.max(0, program.minSpend - account.eligibleSpend);
      return { status: remaining === 0 ? 'Đủ điều kiện' : account.eligibleSpend >= program.minSpend * 0.8 ? 'Gần đạt' : 'Chưa đạt', remaining, program };
    }
  }

  class PerformanceService {
    constructor(appState, baremEngine) { this.state = appState; this.baremEngine = baremEngine; }
    staffResults() {
      const barem = this.state.barems.find((item) => item.status === 'Đang áp dụng') || this.state.barems[0];
      const aap = new AAPService(this.state);
      return this.state.staff.map((person) => {
        const accounts = this.state.accounts.filter((account) => account.staffId === person.id);
        const actualSpend = sum(accounts, (account) => account.actualSpend);
        const eligibleSpend = sum(accounts, (account) => account.eligibleSpend);
        const attributedSpend = sum(accounts, (account) => account.attributedSpend);
        const confirmedSpend = sum(accounts, (account) => account.confirmedSpend);
        const metrics = {
          eligibleSpend,
          confirmedSpend,
          activeAccounts: accounts.filter((account) => account.actualSpend > 0).length,
          spendGrowth: accounts.length ? sum(accounts, (account) => account.growth) / accounts.length : 0,
          activeBC: new Set(accounts.filter((account) => account.actualSpend > 0).map((account) => account.bcId)).size,
          aapQualified: accounts.filter((account) => aap.qualification(account).status === 'Đủ điều kiện').length,
          retention: 92
        };
        /* Global Barem rules are allocated to each person before scoring. */
        const allocatedBarem = Object.assign({}, barem, {
          rules: barem.rules.map((rule) => {
            let allocatedTarget = rule.target;
            if (rule.source === 'eligibleSpend') allocatedTarget = Math.round(person.target * 1.06);
            if (rule.source === 'confirmedSpend') allocatedTarget = person.target;
            if (rule.source === 'activeAccounts') allocatedTarget = Math.max(1, Math.ceil(accounts.length * 0.75));
            if (rule.source === 'activeBC') allocatedTarget = Math.max(1, Math.min(3, new Set(accounts.map((account) => account.bcId)).size));
            if (rule.source === 'aapQualified') allocatedTarget = Math.max(1, Math.ceil(accounts.length * 0.25));
            return Object.assign({}, rule, { target: allocatedTarget, minimum: 0 });
          })
        });
        const calculation = this.baremEngine.calculate(allocatedBarem, metrics);
        const achievement = person.target ? confirmedSpend / person.target * 100 : 0;
        const projected = ForecastService.calculate(confirmedSpend, person.target, AS_OF_DAY, DAYS_IN_PERIOD);
        const rating = achievement >= 100 ? 'Xuất sắc' : achievement >= 85 ? 'Tốt' : achievement >= 70 ? 'Cần cải thiện' : 'Nguy cơ';
        const bonus = achievement >= 100 ? 12000000 : achievement >= 85 ? 8000000 : achievement >= 70 ? 3500000 : 0;
        return Object.assign({}, person, {
          accounts, accountCount: accounts.length, bcCount: new Set(accounts.map((account) => account.bcId)).size,
          actualSpend, eligibleSpend, attributedSpend, confirmedSpend, metrics,
          achievement, projected, score: calculation.score, calculation, rating, bonus,
          warning: projected.probability === 'Nguy cơ không đạt' ? 'Pacing dưới mục tiêu' : 'Không có'
        });
      }).sort((a, b) => b.score - a.score);
    }
  }

  class TT4BSyncService {
    constructor(appState) { this.state = appState; }
    syncAll() {
      return new Promise((resolve) => {
        setTimeout(() => {
          const failedCenters = this.state.businessCenters.filter((bc) => /Lỗi|Mất quyền/i.test(bc.status));
          const successfulCenters = this.state.businessCenters.filter((bc) => !/Lỗi|Mất quyền/i.test(bc.status));
          this.state.syncRevision += 1;
          const account = this.state.accounts[0];
          const delta = 5000000;
          account.actualSpend += delta;
          account.eligibleSpend += Math.round(delta * 0.94);
          account.attributedSpend += Math.round(delta * 0.94 * 0.9);
          account.confirmedSpend += Math.round(delta * 0.94 * 0.9 * 0.91);
          const snapshots = this.state.snapshots.filter((item) => item.accountId === account.id);
          const last = snapshots[snapshots.length - 1];
          if (last) {
            last.actual += delta;
            last.eligible += Math.round(delta * 0.94);
            last.attributed += Math.round(delta * 0.94 * 0.9);
            last.confirmed += Math.round(delta * 0.94 * 0.9 * 0.91);
          }
          successfulCenters.forEach((bc) => { bc.lastSync = UPDATED_AT; });
          const records = sum(successfulCenters, (bc) => this.state.accounts.filter((item) => item.bcId === bc.id).length * AS_OF_DAY);
          this.state.syncLogs.unshift({ time: UPDATED_AT, target: 'Toàn bộ TT4B', records, status: failedCenters.length ? 'Cảnh báo' : 'Thành công', detail: successfulCenters.length + ' BC thành công · ' + failedCenters.length + ' BC lỗi kết nối/quyền' });
          addAudit('Đồng bộ dữ liệu', 'Toàn bộ TT4B', 'Revision ' + (this.state.syncRevision - 1), 'Revision ' + this.state.syncRevision, 'Đồng bộ thủ công', 'Hệ thống');
          storageWrite(this.state);
          resolve({ success: successfulCenters.length, errors: failedCenters.length, duplicateRecords: 0, records });
        }, 900);
      });
    }
    syncBC(id) {
      return new Promise((resolve) => {
        setTimeout(() => {
          const bc = this.state.businessCenters.find((item) => item.id === id);
          const failed = bc && /Lỗi|Mất quyền/i.test(bc.status);
          const result = { id, success: !failed, records: failed ? 0 : 312, message: failed ? 'Không thể kết nối TikTok Business API.' : 'Đồng bộ BC thành công.' };
          if (bc && !failed) bc.lastSync = UPDATED_AT;
          this.state.syncLogs.unshift({ time: UPDATED_AT, target: bc ? bc.name : id, records: result.records, status: failed ? 'Lỗi' : 'Thành công', detail: result.message });
          storageWrite(this.state);
          resolve(result);
        }, 750);
      });
    }
  }

  const services = {
    bc: new BCService(state),
    accounts: new AdAccountService(state),
    spend: new SpendService(state),
    aap: new AAPService(state),
    performance: new PerformanceService(state, BaremEngine),
    sync: new TT4BSyncService(state)
  };

  function byId(collection, id) {
    return collection.find((item) => item.id === id) || {};
  }

  function setMetric(key, value, title) {
    $$('[data-tt-metric="' + key + '"]').forEach((node) => {
      node.textContent = value;
      if (title) node.title = title;
    });
  }

  function setKpiCard(filter, value) {
    $$('[data-tt-filter="' + filter + '"] .tt-kpi-value').forEach((node) => { node.textContent = value; });
  }

  function updateLabeledValue(containerSelector, label, value, valueSelector) {
    $$(containerSelector).forEach((container) => {
      const labelNode = container.querySelector('.tt-kpi-label') || container.querySelector('h2') || container.querySelector('span');
      if (!labelNode || normalize(labelNode.textContent) !== normalize(label)) return;
      const valueNode = container.querySelector(valueSelector || '.tt-kpi-value, strong');
      if (valueNode) valueNode.textContent = value;
    });
  }

  function setLoading(button, loading, loadingText) {
    if (!button) return;
    if (loading) {
      button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.classList.add('is-loading');
      button.textContent = loadingText || 'Đang xử lý…';
    } else {
      button.disabled = false;
      button.classList.remove('is-loading');
      button.textContent = button.dataset.originalText || button.textContent;
    }
  }

  function fillSelect(select, rows, labelPick, valuePick) {
    if (!select || select.dataset.ttPopulated === 'true') return;
    const existing = new Set(Array.from(select.options || []).map((option) => option.value));
    rows.forEach((row) => {
      const value = valuePick ? valuePick(row) : row.id;
      if (existing.has(value)) return;
      const option = document.createElement('option');
      option.value = value;
      option.textContent = labelPick ? labelPick(row) : row.name;
      select.appendChild(option);
    });
    select.dataset.ttPopulated = 'true';
  }

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    const first = modal.querySelector('input:not([type="hidden"]), select, textarea');
    if (first) setTimeout(() => first.focus(), 30);
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal-backdrop.open, .tt-modal.open')) document.body.classList.remove('modal-open');
  }

  function field(root, name) {
    if (!root) return null;
    const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
    return root.querySelector('[name="' + name + '"]') || root.querySelector('[data-field="' + name + '"]') || root.querySelector('#tt' + capitalized) || root.querySelector('#' + name);
  }

  function fieldValue(root, name, fallback) {
    const control = field(root, name);
    return control && String(control.value).trim() ? String(control.value).trim() : fallback;
  }

  function validateRequired(root, names) {
    const controls = names.map((name) => field(root, name));
    const missing = controls.filter((control) => !control || !String(control.value || '').trim());
    missing.filter(Boolean).forEach((control) => {
      const wrapper = control.closest('.tt-field');
      if (wrapper) wrapper.classList.add('is-invalid');
      if (!control.dataset.ttValidationBound) {
        control.dataset.ttValidationBound = 'true';
        control.addEventListener('input', () => {
          if (String(control.value || '').trim() && control.closest('.tt-field')) control.closest('.tt-field').classList.remove('is-invalid');
        });
      }
    });
    if (missing.find(Boolean)) missing.find(Boolean).focus();
    return missing.length === 0;
  }

  function bindModalDismissal() {
    document.addEventListener('click', (event) => {
      const close = event.target.closest('[data-modal-close], [data-tt-modal-close], .tt-modal-close');
      if (close) closeModal(close.closest('.modal-backdrop, .tt-modal'));
      if (event.target.classList && (event.target.classList.contains('modal-backdrop') || event.target.classList.contains('tt-modal'))) closeModal(event.target);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') $$('.modal-backdrop.open, .tt-modal.open').forEach(closeModal);
    });
  }

  function renderLineChart(root, labels, series) {
    if (!root || !labels.length) return;
    const width = 860;
    const height = 270;
    const padding = { left: 50, right: 18, top: 18, bottom: 38 };
    const values = series.flatMap((item) => item.values);
    const max = Math.max.apply(null, values.concat([1])) * 1.08;
    const x = (index) => padding.left + (width - padding.left - padding.right) * (labels.length === 1 ? 0 : index / (labels.length - 1));
    const y = (value) => padding.top + (height - padding.top - padding.bottom) * (1 - value / max);
    let svg = '<svg class="tt-chart-svg" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="img" aria-label="Biểu đồ chi tiêu TT4B">';
    for (let index = 0; index < 5; index += 1) {
      const yy = padding.top + (height - padding.top - padding.bottom) * index / 4;
      const gridValue = max * (1 - index / 4);
      svg += '<line class="tt-chart-grid" x1="' + padding.left + '" x2="' + (width - padding.right) + '" y1="' + yy + '" y2="' + yy + '"></line>';
      svg += '<text class="tt-chart-label" x="4" y="' + (yy + 4) + '">' + escapeHtml(formatNumber(gridValue)) + '</text>';
    }
    const labelStep = Math.max(1, Math.ceil(labels.length / 8));
    labels.forEach((label, index) => {
      if (index % labelStep === 0 || index === labels.length - 1) svg += '<text class="tt-chart-label" text-anchor="middle" x="' + x(index) + '" y="' + (height - 10) + '">' + escapeHtml(label) + '</text>';
    });
    series.forEach((item) => {
      const path = item.values.map((value, index) => (index ? 'L' : 'M') + x(index).toFixed(1) + ',' + y(value).toFixed(1)).join(' ');
      svg += '<path class="tt-chart-line" d="' + path + '" fill="none" stroke="' + item.color + '" stroke-width="2.5"></path>';
      item.values.forEach((value, index) => {
        if (index % labelStep === 0 || index === item.values.length - 1) svg += '<circle cx="' + x(index) + '" cy="' + y(value) + '" r="3" fill="' + item.color + '"><title>' + escapeHtml(item.name + ': ' + formatNumber(value) + ' triệu ₫') + '</title></circle>';
      });
    });
    svg += '</svg>';
    root.innerHTML = svg + '<div class="tt-chart-legend">' + series.map((item) => '<span><i style="background:' + item.color + '"></i>' + escapeHtml(item.name) + '</span>').join('') + '</div>';
  }

  function renderSpendChart(range) {
    const root = $('ttSpendChart');
    if (!root) return;
    if (range === 'previous') {
      root.innerHTML = '<div class="tt-empty"><strong>Chưa nạp snapshot tháng 07/2026</strong><small>Demo chỉ hiển thị dữ liệu đến ngày ' + AS_OF_DAY + '/08/2026.</small></div>';
      return;
    }
    const daily = services.spend.daily();
    const target = sum(state.businessCenters, (bc) => bc.target);
    let cumulativeActual = 0;
    let cumulativeEligible = 0;
    let chartRows = daily.map((item) => ({
      date: item.date,
      actual: (cumulativeActual += item.actual) / 1e6,
      eligible: (cumulativeEligible += item.eligible) / 1e6,
      pacing: target / 1e6 * Number(item.date.slice(8, 10)) / DAYS_IN_PERIOD
    }));
    if (range === '7' || range === '7d') chartRows = chartRows.slice(-7);
    renderLineChart(root, chartRows.map((item) => item.date.slice(8, 10) + '/08'), [
      { name: 'Actual Spend', values: chartRows.map((item) => item.actual), color: '#f18764' },
      { name: 'Eligible Spend', values: chartRows.map((item) => item.eligible), color: '#4f78d1' },
      { name: 'KPI Pacing', values: chartRows.map((item) => item.pacing), color: '#78a98d' }
    ]);
  }

  function renderBarChart(root, rows) {
    if (!root || !rows.length) return;
    const max = Math.max.apply(null, rows.map((row) => row.value).concat([100]));
    root.innerHTML = '<div class="tt-bars">' + rows.map((row) => {
      const width = Math.min(100, row.value / max * 100);
      return '<div class="tt-bar-row"><span>' + escapeHtml(row.label) + '</span><div class="tt-bar-track"><i style="width:' + width + '%;background:' + (row.color || '#4f78d1') + '"></i></div><strong>' + formatPercent(row.value, 0) + '</strong></div>';
    }).join('') + '</div>';
  }

  function initOverview() {
    const bcs = services.bc.list();
    const totals = services.spend.totals();
    const totalTarget = sum(state.businessCenters, (bc) => bc.target);
    const forecast = ForecastService.calculate(totals.eligibleSpend, totalTarget, AS_OF_DAY, DAYS_IN_PERIOD);
    const activeAccounts = state.accounts.filter((account) => account.actualSpend > 0).length;
    const metrics = {
      'bc-total': state.businessCenters.length,
      'bc-active': state.businessCenters.filter((bc) => bc.status === 'Hoạt động').length,
      'bc-error': state.businessCenters.filter((bc) => /Lỗi|Mất quyền/.test(bc.status)).length,
      'account-total': state.accounts.length,
      'account-spending': activeAccounts,
      'account-no-spend': state.accounts.length - activeAccounts,
      'actual-spend': formatMoney(totals.actualSpend, true),
      'eligible-spend': formatMoney(totals.eligibleSpend, true),
      'bod-target': formatMoney(totalTarget, true),
      'kpi-rate': formatPercent(forecast.achievement),
      'forecast': formatMoney(forecast.projected, true),
      'staff-total': state.staff.length
    };
    Object.keys(metrics).forEach((key) => setMetric(key, metrics[key], key.replace(/-/g, ' ')));
    const cardValues = {
      'bc-all': metrics['bc-total'], 'bc-active': metrics['bc-active'], 'bc-error': metrics['bc-error'],
      'accounts-all': metrics['account-total'], 'accounts-spending': metrics['account-spending'], 'accounts-zero': metrics['account-no-spend'],
      'actual-spend': metrics['actual-spend'], 'eligible-spend': metrics['eligible-spend'], 'bod-target': metrics['bod-target'],
      'kpi-progress': metrics['kpi-rate'], forecast: metrics.forecast, staff: metrics['staff-total']
    };
    Object.keys(cardValues).forEach((key) => setKpiCard(key, cardValues[key]));
    const ring = document.querySelector('.tt-kpi-progress .tt-progress-ring');
    if (ring) {
      ring.style.setProperty('--value', Math.min(100, forecast.achievement));
      const ringValue = ring.querySelector('strong');
      if (ringValue) ringValue.textContent = formatPercent(forecast.achievement, 0);
    }
    $$('.tt-progress-detail > div').forEach((row) => {
      const label = row.querySelector('span');
      const value = row.querySelector('strong');
      if (!label || !value) return;
      if (normalize(label.textContent) === 'muc tieu') value.textContent = formatMoney(totalTarget, true);
      if (normalize(label.textContent) === 'hien tai') value.textContent = formatMoney(totals.eligibleSpend, true);
      if (normalize(label.textContent) === 'du bao') value.textContent = formatMoney(forecast.projected, true);
      if (normalize(label.textContent) === 'con thieu') value.textContent = formatMoney(Math.max(0, forecast.gap), true);
    });
    const allocation = document.querySelector('.tt-horizontal-bars');
    if (allocation) {
      const maxBc = Math.max.apply(null, bcs.map((bc) => bc.eligibleSpend).concat([1]));
      allocation.innerHTML = bcs.map((bc) => '<div><span>' + escapeHtml(bc.name) + '</span><i><b style="width:' + (bc.eligibleSpend / maxBc * 100) + '%"></b></i><strong>' + formatMoney(bc.eligibleSpend, true) + '</strong></div>').join('');
    }
    const distribution = document.querySelector('.tt-status-distribution');
    if (distribution) {
      const statusItems = [
        ['success', 'Đang hoạt động', state.accounts.filter((account) => account.status === 'Đang hoạt động').length],
        ['warning', 'Không chi tiêu', state.accounts.filter((account) => account.actualSpend === 0).length],
        ['danger', 'Bị hạn chế', state.accounts.filter((account) => account.status === 'Bị hạn chế').length],
        ['info', 'Lỗi đồng bộ', state.accounts.filter((account) => account.status === 'Lỗi đồng bộ').length],
        ['neutral', 'Mất quyền truy cập', state.accounts.filter((account) => account.status === 'Mất quyền truy cập').length]
      ];
      distribution.innerHTML = '<div class="tt-donut" style="--a:60;--b:20;--c:13;--d:4;--e:3"><strong>' + state.accounts.length + '</strong><span>tài khoản</span></div><div class="tt-status-legend">' + statusItems.map((item) => '<div><i class="' + item[0] + '"></i><span>' + item[1] + '</span><strong>' + item[2] + '</strong></div>').join('') + '</div>';
    }
    const pacing = document.querySelector('.tt-pacing');
    if (pacing) {
      pacing.innerHTML = '<div><span>Thời gian đã qua</span><strong>' + formatPercent(forecast.timeProgress, 0) + '</strong></div><div class="progress"><span style="width:' + forecast.timeProgress + '%;background:#64748b"></span></div><div><span>Tiến độ KPI</span><strong>' + formatPercent(forecast.achievement, 0) + '</strong></div><div class="progress"><span style="width:' + Math.min(100, forecast.achievement) + '%;background:#4eb982"></span></div><small>Cần trung bình <strong>' + formatMoney(forecast.neededDaily, true) + '/ngày</strong> trong ' + forecast.remainingDays + ' ngày còn lại.</small>';
    }
    renderSpendChart('current');
    $$('[data-tt-range]').forEach((button) => button.addEventListener('click', () => {
      $$('[data-tt-range]').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      $$('[data-tt-range]').forEach((item) => item.setAttribute('aria-selected', item === button ? 'true' : 'false'));
      renderSpendChart(button.dataset.ttRange);
    }));
    const rangeSelect = $('ttSpendRange');
    if (rangeSelect) rangeSelect.addEventListener('change', () => renderSpendChart(rangeSelect.value));

    const alertRoot = $('ttAlertList');
    if (alertRoot) {
      const alerts = [
        ['danger', 'Kinetic Growth Hub lỗi đồng bộ', 'API timeout từ 09:30 · cần kết nối lại'],
        ['danger', 'Orion Cross-border mất quyền truy cập', '1 advertiser chưa thể làm mới dữ liệu'],
        ['warning', state.accounts.filter((account) => account.actualSpend === 0).length + ' tài khoản không phát sinh chi tiêu', 'Kiểm tra trong 3 ngày gần nhất'],
        ['warning', state.accounts.filter((account) => services.aap.qualification(account).status === 'Gần đạt').length + ' tài khoản gần đạt mốc AAP', 'Ưu tiên tăng ngân sách phù hợp'],
        ['info', 'Barem BOD tháng 08 đang áp dụng', 'Version 2 · chờ đối soát kỳ hiện tại']
      ];
      alertRoot.innerHTML = alerts.map((item) => '<div class="tt-alert tt-alert-' + item[0] + '"><span class="tt-alert-dot"></span><div><strong>' + escapeHtml(item[1]) + '</strong><small>' + escapeHtml(item[2]) + '</small></div><button type="button" data-tt-alert-action>›</button></div>').join('');
      $$('[data-tt-alert-action]', alertRoot).forEach((button) => button.addEventListener('click', () => toast('Đã mở dữ liệu liên quan đến cảnh báo.')));
    }

    const summary = $('ttBcSummary');
    if (summary) {
      summary.innerHTML = '<div class="tt-bc-summary-list">' + bcs.map((bc) => '<a class="tt-bc-summary-row" href="tt4b-business-centers.html"><span><strong>' + escapeHtml(bc.name) + '</strong><small>' + bc.spendingAccounts + '/' + bc.accountCount + ' tài khoản có spend</small></span><span><b>' + formatMoney(bc.eligibleSpend, true) + '</b><small>' + formatPercent(bc.achievement) + ' KPI</small></span></a>').join('') + '</div>';
    }
  }

  function initBusinessCenters() {
    const search = $('ttBcSearch');
    const status = $('ttBcStatus');
    const rowsRoot = $('ttBcRows');
    const modal = $('ttBcModal');
    const managerField = field(modal, 'managerId');
    const teamField = field(modal, 'teamId');
    if (managerField) managerField.innerHTML = '';
    if (teamField) teamField.innerHTML = '';
    fillSelect(managerField, state.staff);
    fillSelect(teamField, state.teams);
    const bcTotals = services.spend.totals();
    updateLabeledValue('.tt-mini-kpi', 'Tổng BC', String(state.businessCenters.length));
    updateLabeledValue('.tt-mini-kpi', 'Tổng Actual Spend', formatMoney(bcTotals.actualSpend, true));
    updateLabeledValue('.tt-mini-kpi', 'Eligible Spend', formatMoney(bcTotals.eligibleSpend, true));
    updateLabeledValue('.tt-mini-kpi', 'Cảnh báo kết nối', String(state.businessCenters.filter((center) => /Lỗi|Mất quyền/.test(center.status)).length));
    const totalBcCard = $$('.tt-mini-kpi').find((card) => normalize((card.querySelector('span') || {}).textContent) === 'tong bc');
    if (totalBcCard && totalBcCard.querySelector('small')) totalBcCard.querySelector('small').textContent = state.businessCenters.filter((center) => center.status === 'Hoạt động').length + ' đang hoạt động';
    const activeCenters = state.businessCenters.filter((center) => center.status === 'Hoạt động');
    const problemCenters = state.businessCenters.filter((center) => /Lỗi|Mất quyền/.test(center.status));
    const connectionSummary = $('ttConnectionSummary');
    if (connectionSummary) {
      connectionSummary.innerHTML = '<div><span><i class="tt-dot success"></i>Hoạt động</span><strong>' + activeCenters.length + ' BC</strong></div><div><span><i class="tt-dot danger"></i>Lỗi kết nối / quyền</span><strong>' + problemCenters.length + ' BC</strong></div><div><span><i class="tt-dot warning"></i>Cần xử lý</span><strong>' + escapeHtml(problemCenters.map((center) => center.name.split(' ')[0]).join(' · ')) + '</strong></div>';
    }
    const syncSummary = $('ttBcSyncSummary');
    if (syncSummary) {
      const snapshotRecords = sum(activeCenters, (center) => state.snapshots.filter((item) => state.accounts.some((account) => account.id === item.accountId && account.bcId === center.id)).length);
      syncSummary.innerHTML = badge(problemCenters.length ? 'Cảnh báo' : 'Thành công') + '<strong>' + formatNumber(snapshotRecords) + ' bản ghi snapshot</strong><small>' + UPDATED_AT + ' · dữ liệu ' + AS_OF_DAY + ' ngày</small>' + badge(problemCenters.length + ' lỗi') + '<p>' + escapeHtml(problemCenters.map((center) => center.name + ': ' + center.warning).join(' · ')) + '.</p>';
    }

    function render() {
      if (!rowsRoot) return;
      const query = normalize(search ? search.value : '');
      const selected = normalize(status ? status.value : '');
      const rows = services.bc.list().filter((bc) => {
        let statusMatch = !selected || normalize(bc.status) === selected;
        if (selected === 'active') statusMatch = bc.status === 'Hoạt động';
        if (selected === 'connecting') statusMatch = bc.status === 'Đang kết nối';
        if (selected === 'error') statusMatch = bc.status === 'Lỗi đồng bộ';
        if (selected === 'lost') statusMatch = bc.status === 'Mất quyền truy cập';
        if (selected === 'paused') statusMatch = bc.status === 'Tạm dừng';
        if (selected === 'disconnected') statusMatch = bc.status === 'Đã ngắt kết nối';
        return (!query || normalize(bc.name + ' ' + bc.id + ' ' + bc.owner).includes(query)) && statusMatch;
      });
      rowsRoot.innerHTML = rows.length ? rows.map((bc) => {
        const manager = byId(state.staff, bc.managerId);
        return '<tr><td><strong>' + escapeHtml(bc.name) + '</strong></td><td><span class="tt-mono">' + escapeHtml(bc.id) + '</span></td><td>' + escapeHtml(bc.owner) + '</td><td>' + escapeHtml(bc.permission) + '</td><td>' + escapeHtml(bc.market) + '</td><td class="num">' + bc.accountCount + '</td><td class="num">' + bc.spendingAccounts + '</td><td class="num">' + formatMoney(bc.actualSpend, true) + '</td><td class="num"><strong>' + formatMoney(bc.eligibleSpend, true) + '</strong></td><td class="num">' + formatMoney(bc.target, true) + '</td><td><div class="tt-progress"><i style="width:' + Math.min(100, bc.achievement) + '%"></i></div><small>' + formatPercent(bc.achievement) + '</small></td><td>' + escapeHtml(manager.name || 'Chưa gán') + '<small>' + escapeHtml(byId(state.teams, bc.teamId).name || '') + '</small></td><td>' + badge(bc.status) + '</td><td>' + escapeHtml(bc.lastSync) + '</td><td>' + escapeHtml(bc.warning) + '</td><td><button class="btn btn-sm" type="button" data-tt-sync-bc="' + escapeHtml(bc.id) + '">↻ Sync</button></td></tr>';
      }).join('') : '<tr><td colspan="16"><div class="tt-empty"><strong>Không tìm thấy Business Center</strong><small>Thử thay đổi bộ lọc hoặc từ khóa.</small></div></td></tr>';
      const count = $('ttBcCount');
      if (count) count.textContent = String(rows.length);
    }

    if (search) search.addEventListener('input', render);
    if (status) status.addEventListener('change', render);
    if ($('ttAddBc')) $('ttAddBc').addEventListener('click', () => openModal(modal));
    if ($('ttSaveBc')) $('ttSaveBc').addEventListener('click', () => {
      if (!validateRequired(modal, ['bcName', 'bcId', 'owner', 'market', 'managerId', 'teamId'])) {
        toast('Vui lòng hoàn tất các trường bắt buộc của Business Center.');
        return;
      }
      const nextNumber = String(state.businessCenters.length + 1).padStart(3, '0');
      const payload = {
        id: fieldValue(modal, 'bcId', 'BC-GMX-' + nextNumber),
        name: fieldValue(modal, 'bcName', fieldValue(modal, 'name', 'Business Center mới')),
        owner: fieldValue(modal, 'owner', 'GoMax Client'),
        permission: fieldValue(modal, 'permission', 'Admin Partner'),
        market: marketLabel(fieldValue(modal, 'market', 'Việt Nam')),
        timezone: fieldValue(modal, 'timezone', 'UTC+7'),
        currency: fieldValue(modal, 'currency', 'VND'),
        managerId: fieldValue(modal, 'managerId', state.staff[0].id),
        teamId: fieldValue(modal, 'teamId', state.teams[0].id),
        target: Number(fieldValue(modal, 'target', '1000000000').replace(/\D/g, '')) || 1000000000,
        status: bcStatusLabel(fieldValue(modal, 'status', 'Đang kết nối')),
        lastSync: 'Chưa đồng bộ', warning: 'Cần đồng bộ lần đầu'
      };
      try {
        services.bc.create(payload);
        closeModal(modal);
        if (modal && modal.querySelector('form')) modal.querySelector('form').reset();
        render();
        toast('Đã thêm ' + payload.name + '. Có thể đồng bộ dữ liệu ngay.');
      } catch (error) {
        toast(error.message);
      }
    });
    if (rowsRoot) rowsRoot.addEventListener('click', (event) => {
      const button = event.target.closest('[data-tt-sync-bc]');
      if (!button) return;
      setLoading(button, true, 'Đang sync…');
      services.sync.syncBC(button.dataset.ttSyncBc).then((result) => {
        setLoading(button, false);
        toast(result.message);
        render();
      });
    });
    render();
  }

  function initAccounts() {
    const search = $('ttAccountSearch');
    const status = $('ttAccountStatus');
    const bc = $('ttAccountBc');
    const staffFilter = $('ttAccountStaff');
    const programFilter = $('ttAccountProgram');
    const rowsRoot = $('ttAccountRows');
    if (bc) {
      Array.from(bc.options).slice(1).forEach((option) => option.remove());
      delete bc.dataset.ttPopulated;
      fillSelect(bc, state.businessCenters);
    }
    if (staffFilter) {
      Array.from(staffFilter.options).slice(1).forEach((option) => option.remove());
      delete staffFilter.dataset.ttPopulated;
      fillSelect(staffFilter, state.staff);
    }
    if (programFilter) {
      Array.from(programFilter.options).slice(1).forEach((option) => option.remove());
      delete programFilter.dataset.ttPopulated;
      fillSelect(programFilter, state.aapPrograms);
    }
    const accountTotals = services.spend.totals();
    updateLabeledValue('.tt-mini-kpi', 'Tổng tài khoản', String(state.accounts.length));
    updateLabeledValue('.tt-mini-kpi', 'Đang chi tiêu', String(state.accounts.filter((account) => account.actualSpend > 0).length));
    updateLabeledValue('.tt-mini-kpi', 'Không chi tiêu', String(state.accounts.filter((account) => account.actualSpend === 0).length));
    updateLabeledValue('.tt-mini-kpi', 'Cần xử lý', String(state.accounts.filter((account) => /hạn chế|Lỗi|Mất quyền/.test(account.status)).length));
    updateLabeledValue('.tt-spend-card', 'Actual Spend', formatMoney(accountTotals.actualSpend, true));
    updateLabeledValue('.tt-spend-card', 'Eligible Spend', formatMoney(accountTotals.eligibleSpend, true));
    updateLabeledValue('.tt-spend-card', 'Attributed Spend', formatMoney(accountTotals.attributedSpend, true));
    updateLabeledValue('.tt-spend-card', 'Confirmed Spend', formatMoney(accountTotals.confirmedSpend, true));
    $$('.tt-spend-card').forEach((card) => {
      const heading = card.querySelector('h2');
      const description = card.querySelector('p');
      if (!heading || !description) return;
      if (heading.textContent === 'Eligible Spend') description.textContent = 'Sau loại trừ ' + formatMoney(accountTotals.actualSpend - accountTotals.eligibleSpend, true) + ' không đủ điều kiện.';
      if (heading.textContent === 'Attributed Spend') description.textContent = formatMoney(accountTotals.eligibleSpend - accountTotals.attributedSpend, true) + ' đang chờ hoàn tất phân bổ.';
      if (heading.textContent === 'Confirmed Spend') description.textContent = formatMoney(accountTotals.attributedSpend - accountTotals.confirmedSpend, true) + ' đang chờ Leader đối soát.';
    });

    function filteredAccounts() {
      return services.accounts.list({ query: search ? search.value : '', status: status ? status.value : '', bcId: bc ? bc.value : '' }).filter((account) => (!staffFilter || !staffFilter.value || account.staffId === staffFilter.value) && (!programFilter || !programFilter.value || account.programId === programFilter.value));
    }

    function render() {
      if (!rowsRoot) return;
      const rows = filteredAccounts();
      rowsRoot.innerHTML = rows.length ? rows.map((account) => {
        const center = byId(state.businessCenters, account.bcId);
        const person = byId(state.staff, account.staffId);
        const team = byId(state.teams, account.teamId);
        const program = byId(state.aapPrograms, account.programId);
        return '<tr><td><input type="checkbox" data-tt-account-select="' + escapeHtml(account.id) + '" aria-label="Chọn ' + escapeHtml(account.name) + '"></td><td><strong>' + escapeHtml(account.name) + '</strong><small class="tt-mono">' + escapeHtml(account.id) + '</small></td><td>' + escapeHtml(center.name || account.bcId) + '</td><td>' + escapeHtml(account.client) + '</td><td>' + escapeHtml(account.market) + '</td><td>' + escapeHtml(account.timezone) + '<small>' + escapeHtml(account.currency) + '</small></td><td>' + escapeHtml(person.name) + '<small>' + escapeHtml(team.name) + '</small></td><td class="num">' + formatMoney(account.actualSpend / AS_OF_DAY, true) + '</td><td class="num"><strong>' + formatMoney(account.actualSpend, true) + '</strong></td><td class="num">' + formatMoney(account.eligibleSpend, true) + '</td><td class="num">' + formatMoney(account.attributedSpend, true) + '</td><td class="num">' + formatMoney(account.confirmedSpend, true) + '</td><td class="' + (account.growth >= 0 ? 'tt-positive' : 'tt-negative') + '">' + (account.growth > 0 ? '+' : '') + formatPercent(account.growth) + '</td><td>' + escapeHtml(program.name || 'Không áp dụng') + '<small>' + escapeHtml(services.aap.qualification(account).status) + '</small></td><td>' + badge(account.status) + '</td><td>' + escapeHtml(account.lastSync) + '</td><td>' + escapeHtml(account.warning) + '</td><td><button class="btn btn-sm" type="button" data-tt-account-detail="' + escapeHtml(account.id) + '">Xem</button></td></tr>';
      }).join('') : '<tr><td colspan="18"><div class="tt-empty"><strong>Không tìm thấy tài khoản</strong><small>Không có dữ liệu phù hợp bộ lọc.</small></div></td></tr>';
      const count = $('ttAccountCount');
      if (count) count.textContent = String(rows.length);
    }
    if (search) search.addEventListener('input', render);
    if (status) status.addEventListener('change', render);
    if (bc) bc.addEventListener('change', render);
    if (staffFilter) staffFilter.addEventListener('change', render);
    if (programFilter) programFilter.addEventListener('change', render);
    if (rowsRoot) rowsRoot.addEventListener('click', (event) => {
      if (event.target.closest('[data-tt-account-detail]')) toast('Đã mở drawer chi tiết tài khoản demo.');
    });
    $$('[data-tt-export], #ttExportAccounts').forEach((button) => button.addEventListener('click', () => {
      const rows = filteredAccounts();
      const csv = ['Tên tài khoản,Advertiser ID,Business Center,Actual Spend,Eligible Spend,Confirmed Spend,Trạng thái'].concat(rows.map((account) => [account.name, account.id, byId(state.businessCenters, account.bcId).name, account.actualSpend, account.eligibleSpend, account.confirmedSpend, account.status].map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(','))).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'tt4b-ad-accounts-08-2026.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 0);
      toast('Đã xuất ' + rows.length + ' tài khoản ra CSV.');
    }));
    render();
  }

  let draftRules = [];
  let editingBaremId = null;

  function defaultRules() {
    return [
      { id: 'DRAFT-R1', name: 'Eligible Spend', code: 'ELIGIBLE_SPEND', source: 'eligibleSpend', target: KPI_TARGET, unit: 'VND', weight: 40, formula: 'linear', cap: 120, allowOver: true },
      { id: 'DRAFT-R2', name: 'Tài khoản phát sinh chi tiêu', code: 'ACTIVE_ACCOUNTS', source: 'activeAccounts', target: 25, unit: 'Tài khoản', weight: 25, formula: 'linear', cap: 100, allowOver: false },
      { id: 'DRAFT-R3', name: 'Tăng trưởng chi tiêu', code: 'SPEND_GROWTH', source: 'spendGrowth', target: 12, unit: '%', weight: 20, formula: 'stepped', cap: 120, allowOver: true },
      { id: 'DRAFT-R4', name: 'Tài khoản đạt AAP', code: 'AAP_QUALIFIED', source: 'aapQualified', target: 8, unit: 'Tài khoản', weight: 15, formula: 'stepped', cap: 120, allowOver: true }
    ];
  }

  function metricSourceOptions(selected) {
    return METRIC_SOURCES.map((source) => '<option value="' + source.id + '"' + (source.id === selected ? ' selected' : '') + '>' + escapeHtml(source.name) + '</option>').join('');
  }

  function renderRuleBuilder() {
    const root = $('ttRuleRows');
    if (!root) return;
    const rowHtml = draftRules.map((rule, index) => '<tr><td><input class="tt-rule-input" data-rule-index="' + index + '" data-rule-field="name" value="' + escapeHtml(rule.name) + '" aria-label="Tên KPI"></td><td><input class="tt-rule-input" data-rule-index="' + index + '" data-rule-field="code" value="' + escapeHtml(rule.code) + '" aria-label="Mã KPI"></td><td><select data-rule-index="' + index + '" data-rule-field="source">' + metricSourceOptions(rule.source) + '</select></td><td><input type="number" min="0" data-rule-index="' + index + '" data-rule-field="target" value="' + Number(rule.target || 0) + '" aria-label="Mục tiêu"></td><td><input type="number" min="1" max="100" data-rule-index="' + index + '" data-rule-field="weight" value="' + Number(rule.weight || 0) + '" aria-label="Trọng số">%</td><td><select data-rule-index="' + index + '" data-rule-field="formula"><option value="linear"' + (rule.formula === 'linear' ? ' selected' : '') + '>Tuyến tính</option><option value="stepped"' + (rule.formula === 'stepped' ? ' selected' : '') + '>Theo bậc</option><option value="binary"' + (rule.formula === 'binary' ? ' selected' : '') + '>Đạt / Không đạt</option><option value="range"' + (rule.formula === 'range' ? ' selected' : '') + '>Khoảng giá trị</option></select></td><td><button type="button" class="btn btn-sm" data-delete-rule="' + index + '" aria-label="Xóa KPI">×</button></td></tr>').join('');
    if (root.tagName === 'TBODY') root.innerHTML = rowHtml;
    else root.innerHTML = '<div class="table-wrap"><table class="data-table"><thead><tr><th>KPI</th><th>Mã</th><th>Nguồn</th><th>Mục tiêu</th><th>Trọng số</th><th>Công thức</th><th></th></tr></thead><tbody>' + rowHtml + '</tbody></table></div>';
    updateWeightTotal();
  }

  function updateWeightTotal() {
    const validation = BaremEngine.validateRules(draftRules);
    const total = $('ttWeightTotal');
    if (!total) return;
    total.textContent = formatNumber(validation.totalWeight) + '% · ' + (Math.abs(validation.totalWeight - 100) < 0.001 ? 'Hợp lệ' : 'Cần đủ 100%');
    total.classList.toggle('is-valid', validation.valid);
    total.classList.toggle('is-invalid', !validation.valid);
  }

  function initBarem() {
    const rowsRoot = $('ttBaremRows');
    const modal = $('ttBaremModal');
    const approver = field(modal, 'approverId');
    if (approver) approver.innerHTML = '';
    fillSelect(approver, BAREM_APPROVERS);

    function renderList() {
      if (!rowsRoot) return;
      rowsRoot.innerHTML = state.barems.map((barem) => {
        const validation = BaremEngine.validateRules(barem.rules);
        const result = BaremEngine.calculate(barem, { eligibleSpend: services.spend.totals().eligibleSpend, confirmedSpend: services.spend.totals().confirmedSpend, activeAccounts: state.accounts.filter((account) => account.actualSpend > 0).length, spendGrowth: 8.7, activeBC: state.businessCenters.filter((bc) => bc.status === 'Hoạt động').length, aapQualified: state.accounts.filter((account) => services.aap.qualification(account).status === 'Đủ điều kiện').length, retention: 92 });
        return '<tr><td><strong>' + escapeHtml(barem.name) + '</strong><small>' + escapeHtml(barem.id) + '</small></td><td>' + escapeHtml(barem.month) + '</td><td>Version ' + escapeHtml(barem.version) + '</td><td>' + escapeHtml(barem.scope) + '</td><td class="num">' + barem.rules.length + '</td><td class="num">' + formatNumber(validation.totalWeight) + '%</td><td>' + badge(barem.status) + '</td><td>' + escapeHtml(barem.creator) + '</td><td>' + escapeHtml(barem.approver) + '</td><td>' + escapeHtml(barem.updatedAt) + '</td><td><strong>' + formatPercent(result.score) + '</strong></td><td><button type="button" class="btn btn-sm" data-tt-edit-barem="' + escapeHtml(barem.id) + '">Xem / Sửa</button></td></tr>';
      }).join('');
    }

    function openEditor(barem) {
      editingBaremId = barem ? barem.id : null;
      draftRules = clone(barem ? barem.rules : defaultRules());
      if (modal) {
        const nameInput = field(modal, 'baremName') || field(modal, 'name');
        const monthInput = field(modal, 'month');
        const versionInput = field(modal, 'version');
        if (nameInput) nameInput.value = barem ? barem.name : 'Barem BOD TT4B tháng 09';
        if (monthInput) {
          const selectedMonth = barem ? barem.month : '09/2026';
          const match = /^(\d{2})\/(\d{4})$/.exec(selectedMonth);
          monthInput.value = match ? match[2] + '-' + match[1] : selectedMonth;
        }
        if (versionInput) versionInput.value = barem ? barem.version : 1;
        if (approver) approver.value = barem && barem.approverId ? barem.approverId : 'bod';
      }
      renderRuleBuilder();
      openModal(modal);
    }

    if ($('ttCreateBarem')) $('ttCreateBarem').addEventListener('click', () => openEditor(null));
    if (rowsRoot) rowsRoot.addEventListener('click', (event) => {
      const button = event.target.closest('[data-tt-edit-barem]');
      if (button) openEditor(state.barems.find((barem) => barem.id === button.dataset.ttEditBarem));
    });
    if ($('ttRuleRows')) {
      $('ttRuleRows').addEventListener('input', (event) => {
        const control = event.target.closest('[data-rule-index][data-rule-field]');
        if (!control) return;
        const rule = draftRules[Number(control.dataset.ruleIndex)];
        if (!rule) return;
        const name = control.dataset.ruleField;
        rule[name] = /target|weight|cap/.test(name) ? Number(control.value) : control.value;
        updateWeightTotal();
      });
      $('ttRuleRows').addEventListener('change', (event) => {
        const control = event.target.closest('[data-rule-index][data-rule-field]');
        if (control) {
          const rule = draftRules[Number(control.dataset.ruleIndex)];
          if (rule) rule[control.dataset.ruleField] = control.value;
        }
      });
      $('ttRuleRows').addEventListener('click', (event) => {
        const button = event.target.closest('[data-delete-rule]');
        if (!button) return;
        draftRules.splice(Number(button.dataset.deleteRule), 1);
        renderRuleBuilder();
      });
    }
    if ($('ttAddRule')) $('ttAddRule').addEventListener('click', () => {
      draftRules.push({ id: 'DRAFT-R' + (draftRules.length + 1), name: 'KPI mới', code: 'CUSTOM_' + (draftRules.length + 1), source: 'eligibleSpend', target: 100, unit: 'Điểm', weight: 0, formula: 'linear', cap: 100, allowOver: false });
      renderRuleBuilder();
    });

    function saveBarem(approveAfterSave) {
      if (!validateRequired(modal, ['baremName', 'month', 'version', 'approverId'])) {
        toast('Vui lòng hoàn tất thông tin Barem bắt buộc.');
        return null;
      }
      const validation = BaremEngine.validateRules(draftRules);
      if (!validation.valid) {
        toast(validation.errors[0]);
        updateWeightTotal();
        return null;
      }
      const existing = editingBaremId && state.barems.find((barem) => barem.id === editingBaremId);
      const name = fieldValue(modal, 'baremName', fieldValue(modal, 'name', existing ? existing.name : 'Barem BOD mới'));
      const month = monthLabel(fieldValue(modal, 'month', existing ? existing.month : '09/2026'));
      const startDate = fieldValue(modal, 'startDate', '');
      const endDate = fieldValue(modal, 'endDate', '');
      if (startDate && endDate && !dateRangeIsValid(startDate, endDate)) {
        toast('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
        return null;
      }
      const approverId = fieldValue(modal, 'approverId', 'bod');
      const approverName = (BAREM_APPROVERS.find((item) => item.id === approverId) || BAREM_APPROVERS[0]).name;
      let requestedVersion = Number(fieldValue(modal, 'version', existing ? existing.version : 1)) || 1;
      const idExists = (version) => state.barems.some((item) => item.id !== editingBaremId && item.id === 'BRM-' + periodCode(month) + '-V' + version);
      while (idExists(requestedVersion)) requestedVersion += 1;
      const activate = (selected) => {
        if (!approveAfterSave) return;
        state.barems.forEach((item) => {
          if (item !== selected && item.month === month && item.status === 'Đang áp dụng') item.status = 'Đã thay thế';
        });
      };
      let barem;
      if (existing && /Đang áp dụng|Đã khóa/.test(existing.status)) {
        let version = Math.max(existing.version + 1, requestedVersion);
        while (idExists(version)) version += 1;
        barem = { id: 'BRM-' + periodCode(month) + '-V' + version, name, month, version, scope: fieldValue(modal, 'scope', existing.scope), status: approveAfterSave ? 'Đang áp dụng' : 'Nháp', creator: 'Nguyễn Anh', approverId, approver: approverName, updatedAt: '05/08/2026', rules: clone(draftRules) };
        if (approveAfterSave) existing.status = 'Đã thay thế';
        state.barems.unshift(barem);
        activate(barem);
        addAudit('Tạo version Barem', barem.id, 'Version ' + existing.version, 'Version ' + version, 'Không ghi đè version đang áp dụng');
      } else if (existing) {
        existing.name = name;
        existing.month = month;
        existing.rules = clone(draftRules);
        existing.status = approveAfterSave ? 'Đang áp dụng' : existing.status;
        existing.approverId = approverId;
        existing.approver = approverName;
        existing.updatedAt = '05/08/2026';
        barem = existing;
        activate(barem);
        addAudit('Cập nhật Barem', barem.id, 'Bản nháp cũ', approveAfterSave ? 'Đang áp dụng' : 'Bản nháp mới', 'Cập nhật Rule Builder');
      } else {
        barem = { id: 'BRM-' + periodCode(month) + '-V' + requestedVersion, name, month, version: requestedVersion, scope: fieldValue(modal, 'scope', 'Toàn bộ TT4B'), status: approveAfterSave ? 'Đang áp dụng' : 'Nháp', creator: 'Nguyễn Anh', approverId, approver: approverName, updatedAt: '05/08/2026', rules: clone(draftRules) };
        state.barems.unshift(barem);
        activate(barem);
        addAudit('Tạo Barem', barem.id, '—', barem.status, 'Tạo từ Rule Builder');
      }
      storageWrite(state);
      editingBaremId = barem.id;
      renderList();
      closeModal(modal);
      toast(approveAfterSave ? 'Barem hợp lệ và đã chuyển sang áp dụng.' : 'Đã lưu Barem với tổng trọng số 100%.');
      return barem;
    }

    if ($('ttSaveBarem')) $('ttSaveBarem').addEventListener('click', () => saveBarem(false));
    if ($('ttApproveBarem')) $('ttApproveBarem').addEventListener('click', () => {
      const proceed = typeof window.confirm !== 'function' || window.confirm('Duyệt và áp dụng barem này? Mọi thay đổi sau đó sẽ tạo version mới.');
      if (!proceed) return;
      if (!draftRules.length || !$('ttBaremModal').classList.contains('open')) {
        const selected = state.barems.find((barem) => /Nháp|Chờ duyệt/.test(barem.status)) || state.barems.find((barem) => barem.status === 'Đang áp dụng');
        if (selected) {
          const before = selected.status;
          state.barems.forEach((item) => {
            if (item !== selected && item.month === selected.month && item.status === 'Đang áp dụng') item.status = 'Đã thay thế';
          });
          selected.status = 'Đang áp dụng';
          addAudit('Duyệt Barem', selected.id, before, selected.status, 'BOD duyệt trên màn hình Barem');
          storageWrite(state);
          renderList();
          toast(before === 'Đang áp dụng' ? 'Barem Version ' + selected.version + ' đang được áp dụng.' : 'Đã duyệt và áp dụng Barem.');
        }
      } else saveBarem(true);
    });
    if ($('ttLockPeriod')) $('ttLockPeriod').addEventListener('click', () => {
      const proceed = typeof window.confirm !== 'function' || window.confirm('Khóa kỳ KPI tháng 08/2026? Kết quả sẽ không tự động tính lại.');
      if (!proceed) return;
      const current = state.barems.find((barem) => barem.status === 'Đang áp dụng');
      if (current) current.status = 'Đã khóa';
      state.workflowIndex = 5;
      addAudit('Khóa kỳ KPI', PERIOD, 'Chờ BOD duyệt', 'Đã khóa', 'BOD xác nhận chốt tháng');
      storageWrite(state);
      renderList();
      toast('Đã khóa kỳ KPI tháng 08/2026 và ghi Audit Log.');
    });
    renderList();
  }

  function initAAP() {
    const root = $('ttAapTimeline');
    const modal = $('ttAapModal');

    function render() {
      if (!root) return;
      const months = Array.from(new Set(state.aapPrograms.map((program) => program.month))).sort((a, b) => b.split('/').reverse().join('').localeCompare(a.split('/').reverse().join('')));
      root.innerHTML = months.map((month) => {
        const programs = state.aapPrograms.filter((program) => program.month === month);
        return '<section class="tt-aap-month"><div class="tt-aap-month-head"><div><span>Tháng</span><h3>' + escapeHtml(month) + '</h3></div><div class="tt-aap-month-stats"><span><b>' + programs.length + '</b> chương trình</span><span><b>' + sum(programs, (program) => program.documents.length) + '</b> tài liệu</span></div></div><div class="tt-aap-grid">' + programs.map((program) => '<article class="tt-aap-card"><div class="tt-aap-card-head">' + badge(program.status) + '<span>' + escapeHtml(program.code) + '</span></div><h4>' + escapeHtml(program.name) + '</h4><p>' + escapeHtml(program.audience) + '</p><dl><div><dt>Mức tối thiểu</dt><dd>' + formatMoney(program.minSpend, true) + '</dd></div><div><dt>Thưởng</dt><dd>' + escapeHtml(program.reward) + '</dd></div><div><dt>Tài liệu</dt><dd>' + program.documents.length + ' file</dd></div></dl><div class="tt-aap-docs">' + program.documents.map((documentItem) => '<span>' + escapeHtml(documentItem.type) + ' · ' + escapeHtml(documentItem.name) + '</span>').join('') + '</div><footer><small>Cập nhật ' + escapeHtml(program.updatedAt) + '</small>' + (!program.approved ? '<button class="btn btn-sm" type="button" data-tt-approve-aap="' + escapeHtml(program.id) + '">Duyệt</button>' : '<button class="btn btn-sm" type="button" data-tt-view-aap="' + escapeHtml(program.id) + '">Chi tiết</button>') + '</footer></article>').join('') + '</div></section>';
      }).join('');
    }
    if ($('ttCreateAap')) $('ttCreateAap').addEventListener('click', () => openModal(modal));
    if ($('ttSaveAap')) $('ttSaveAap').addEventListener('click', () => {
      if (!validateRequired(modal, ['programName', 'programCode', 'month', 'market', 'documentName', 'sourceText', 'minSpend', 'reward'])) {
        toast('Vui lòng hoàn tất các trường bắt buộc của chương trình AAP.');
        return;
      }
      const name = fieldValue(modal, 'programName', fieldValue(modal, 'name', 'Chương trình AAP mới'));
      const code = fieldValue(modal, 'programCode', fieldValue(modal, 'code', 'AAP-NEW-' + (state.aapPrograms.length + 1)));
      if (state.aapPrograms.some((program) => normalize(program.code) === normalize(code))) {
        toast('Mã chương trình đã tồn tại.');
        return;
      }
      const startDate = fieldValue(modal, 'startDate', '01/09/2026');
      const endDate = fieldValue(modal, 'endDate', '30/09/2026');
      if (!dateRangeIsValid(startDate, endDate)) {
        toast('Ngày kết thúc chương trình phải bằng hoặc sau ngày bắt đầu.');
        return;
      }
      const requestedStatus = localizedStatus(fieldValue(modal, 'status', 'Chờ duyệt'), 'Chờ duyệt');
      const program = {
        id: code, code, name,
        month: monthLabel(fieldValue(modal, 'month', '09/2026')),
        start: startDate, end: endDate,
        market: marketLabel(fieldValue(modal, 'market', 'Việt Nam')), audience: fieldValue(modal, 'audience', 'Tài khoản đang hoạt động'),
        minSpend: Number(fieldValue(modal, 'minSpend', '300000000').replace(/\D/g, '')) || 300000000,
        reward: fieldValue(modal, 'reward', 'Thưởng theo đối soát'), status: requestedStatus === 'Đang áp dụng' ? 'Chờ duyệt' : requestedStatus,
        approved: false, updatedAt: '05/08/2026',
        documents: [
          { name: fieldValue(modal, 'documentName', 'Nội dung chương trình'), type: 'Text', version: 1, content: fieldValue(modal, 'sourceText', 'Nội dung gốc chưa được nhập') },
          { name: fieldValue(modal, 'notes', 'Ghi chú điều kiện'), type: 'Text', version: 1, content: fieldValue(modal, 'notes', 'Ghi chú điều kiện') }
        ]
      };
      state.aapPrograms.unshift(program);
      addAudit('Tạo chương trình AAP', program.code, '—', program.status, 'Tạo chương trình và 2 tài liệu gốc');
      storageWrite(state);
      closeModal(modal);
      if (modal && modal.querySelector('form')) modal.querySelector('form').reset();
      render();
      toast('Đã tạo chương trình và lưu 2 tài liệu gốc.');
    });
    if (root) root.addEventListener('click', (event) => {
      const approve = event.target.closest('[data-tt-approve-aap]');
      if (approve) {
        const program = state.aapPrograms.find((item) => item.id === approve.dataset.ttApproveAap);
        if (program) {
          program.approved = true;
          program.status = 'Đang áp dụng';
          addAudit('Duyệt chương trình AAP', program.code, 'Chờ duyệt', 'Đang áp dụng', 'Đã duyệt dữ liệu cấu trúc');
          storageWrite(state);
          render();
          toast('Đã duyệt ' + program.name + '.');
        }
      }
      if (event.target.closest('[data-tt-view-aap]')) toast('Đã mở chi tiết tài liệu và điều kiện chương trình.');
    });
    $$('[data-tt-doc-source]').forEach((button) => button.addEventListener('click', () => {
      $$('[data-tt-doc-source]').forEach((item) => item.classList.toggle('active', item === button));
      const type = field(modal, 'documentType');
      if (type) type.value = button.dataset.ttDocSource;
      const source = field(modal, 'sourceText');
      if (source) source.placeholder = button.dataset.ttDocSource === 'Text' ? 'Dán nguyên văn nội dung chương trình tại đây…' : 'Mô tả nội dung hoặc đường dẫn tệp ' + button.dataset.ttDocSource + '…';
    }));
    render();
  }

  const workflowStages = ['Nháp', 'Đang cập nhật dữ liệu', 'Chờ đối soát', 'Chờ Leader duyệt', 'Chờ BOD duyệt', 'Đã khóa'];

  function renderWorkflow() {
    const root = $('ttWorkflow');
    if (root) {
      root.innerHTML = workflowStages.map((stage, index) => '<div class="tt-workflow-step ' + (index < state.workflowIndex ? 'is-done' : index === state.workflowIndex ? 'is-current' : '') + '"><span>' + (index < state.workflowIndex ? '✓' : index + 1) + '</span><div><strong>' + escapeHtml(stage) + '</strong><small>' + (index < state.workflowIndex ? 'Đã hoàn tất' : index === state.workflowIndex ? 'Đang xử lý' : 'Chưa bắt đầu') + '</small></div></div>').join('');
    }
    const next = $('ttWorkflowNext');
    if (next) {
      next.disabled = state.workflowIndex >= workflowStages.length - 1;
      next.textContent = state.workflowIndex >= workflowStages.length - 1 ? '✓ Kỳ đã khóa' : 'Chuyển sang: ' + workflowStages[state.workflowIndex + 1];
    }
  }

  function initPerformance() {
    const rowsRoot = $('ttPerformanceRows');
    const results = services.performance.staffResults();
    const totals = services.spend.totals();
    const staffTarget = sum(state.staff, (person) => person.target);
    const teamForecast = ForecastService.calculate(totals.confirmedSpend, staffTarget, AS_OF_DAY, DAYS_IN_PERIOD);
    const reached = results.filter((result) => result.achievement >= teamForecast.timeProgress).length;
    updateLabeledValue('.tt-kpi', 'KPI đội nhóm', formatMoney(staffTarget, true));
    updateLabeledValue('.tt-kpi', 'Hoàn thành hiện tại', formatPercent(teamForecast.achievement));
    updateLabeledValue('.tt-kpi', 'Dự báo cuối tháng', formatMoney(teamForecast.projected, true));
    updateLabeledValue('.tt-kpi', 'Nhân sự đạt KPI', reached + '/' + state.staff.length);
    updateLabeledValue('.tt-kpi', 'Chưa đạt KPI', String(state.staff.length - reached));
    updateLabeledValue('.tt-kpi', 'TK đóng góp', String(state.accounts.filter((account) => account.attributedSpend > 0).length));
    updateLabeledValue('.tt-kpi', 'Gần đạt mốc AAP', String(state.accounts.filter((account) => services.aap.qualification(account).status === 'Gần đạt').length));
    updateLabeledValue('.tt-kpi', 'Confirmed Spend', formatMoney(totals.confirmedSpend, true));
    const forecastCard = document.querySelector('.tt-forecast-card');
    if (forecastCard) forecastCard.innerHTML = '<div class="tt-progress-ring small" style="--value:' + Math.min(100, teamForecast.achievement) + '"><div><strong>' + formatPercent(teamForecast.achievement) + '</strong><span>hiện tại</span></div></div><dl><div><dt>Thời gian đã qua</dt><dd>' + formatPercent(teamForecast.timeProgress, 0) + '</dd></div><div><dt>Trung bình/ngày</dt><dd>' + formatMoney(teamForecast.averageDaily, true) + '</dd></div><div><dt>Cần đạt/ngày</dt><dd>' + formatMoney(teamForecast.neededDaily, true) + '</dd></div><div><dt>Dự báo cuối tháng</dt><dd class="good">' + formatMoney(teamForecast.projected, true) + '</dd></div><div><dt>Khoảng dự kiến</dt><dd class="' + (teamForecast.projected >= staffTarget ? 'good' : 'bad') + '">' + (teamForecast.projected >= staffTarget ? '+' : '−') + formatMoney(Math.abs(teamForecast.projected - staffTarget), true) + '</dd></div></dl>';
    const forecastPeriod = $('ttForecastPeriod');
    if (forecastPeriod) forecastPeriod.textContent = teamForecast.remainingDays + ' ngày còn lại trong kỳ';
    const programRoot = $('ttProgramPerformance');
    if (programRoot) {
      const programs = state.aapPrograms.filter((program) => program.month === PERIOD);
      programRoot.innerHTML = programs.map((program) => {
        const accounts = state.accounts.filter((account) => account.programId === program.id);
        const qualifications = accounts.map((account) => services.aap.qualification(account));
        const qualified = qualifications.filter((item) => item.status === 'Đủ điều kiện').length;
        const near = qualifications.filter((item) => item.status === 'Gần đạt').length;
        const eligible = sum(accounts, (account) => account.eligibleSpend);
        const required = program.minSpend * accounts.length;
        const progress = required ? Math.min(100, eligible / required * 100) : 0;
        return '<div><span><strong>' + escapeHtml(program.name) + '</strong><small>' + accounts.length + ' tham gia · ' + qualified + ' đạt · ' + near + ' gần đạt</small></span><b>' + formatMoney(eligible, true) + '</b><i><em style="width:' + progress + '%"></em></i></div>';
      }).join('') || '<div><span><strong>Chưa có chương trình trong kỳ</strong><small>Không có tài khoản AAP để đối soát.</small></span><b>—</b><i><em style="width:0%"></em></i></div>';
    }
    const riskRoot = $('ttPerformanceRisks');
    if (riskRoot) {
      const teamRows = state.teams.map((team) => {
        const teamResults = results.filter((result) => result.teamId === team.id);
        const confirmed = sum(teamResults, (result) => result.confirmedSpend);
        return { name: team.name, confirmed, target: team.target, achievement: team.target ? confirmed / team.target * 100 : 0 };
      }).sort((a, b) => a.achievement - b.achievement);
      const lowest = teamRows[0];
      const nearAccounts = state.accounts.map((account) => ({ account, result: services.aap.qualification(account) })).filter((item) => item.result.status === 'Gần đạt');
      const pendingConfirmation = Math.max(0, totals.attributedSpend - totals.confirmedSpend);
      riskRoot.innerHTML = '<article class="tt-alert-item danger"><i>!</i><div><strong>' + escapeHtml(lowest.name) + ' đang thấp nhất (' + formatPercent(lowest.achievement) + ')</strong><p>Cần thêm ' + formatMoney(Math.max(0, lowest.target - lowest.confirmed) / Math.max(1, teamForecast.remainingDays), true) + '/ngày để đạt target.</p></div></article><article class="tt-alert-item warning"><i>↗</i><div><strong>' + nearAccounts.length + ' tài khoản gần đạt AAP</strong><p>Tổng còn thiếu ' + formatMoney(sum(nearAccounts, (item) => item.result.remaining), true) + ' theo các chương trình đang hiệu lực.</p></div></article><article class="tt-alert-item info"><i>i</i><div><strong>' + formatMoney(pendingConfirmation, true) + ' chờ xác nhận</strong><p>Chênh lệch giữa Attributed Spend và Confirmed Spend hiện tại.</p></div></article>';
    }
    if (rowsRoot) rowsRoot.innerHTML = results.map((result, index) => '<tr><td><div class="tt-person"><span>' + escapeHtml(initials(result.name)) + '</span><div><strong>' + (index + 1) + '. ' + escapeHtml(result.name) + '</strong></div></div></td><td>' + escapeHtml(result.role) + '<small>' + escapeHtml(byId(state.teams, result.teamId).name) + '</small></td><td class="num">' + result.bcCount + '</td><td class="num">' + result.accountCount + '</td><td class="num">' + formatMoney(result.actualSpend, true) + '</td><td class="num">' + formatMoney(result.eligibleSpend, true) + '</td><td class="num">' + formatMoney(result.attributedSpend, true) + '</td><td class="num"><strong>' + formatMoney(result.confirmedSpend, true) + '</strong></td><td class="num">' + formatMoney(result.target, true) + '</td><td><div class="tt-progress"><i style="width:' + Math.min(100, result.achievement) + '%"></i></div><small>' + formatPercent(result.achievement) + '</small></td><td><strong>' + formatPercent(result.score) + '</strong></td><td>' + badge(result.rating) + '</td><td class="num">' + formatMoney(result.bonus, true) + '</td><td>' + badge(result.projected.probability) + '<small>' + formatMoney(result.projected.projected, true) + '</small></td><td>' + escapeHtml(result.warning) + '</td><td><button class="btn btn-sm" type="button" data-tt-performance-detail="' + escapeHtml(result.id) + '">Xem</button></td></tr>').join('');
    function performanceChartRows(view) {
      if (view === 'bc') return services.bc.list().map((center) => ({ label: center.name, value: center.target ? center.confirmedSpend / center.target * 100 : 0 }));
      if (view === 'aap') return state.aapPrograms.filter((program) => program.month === PERIOD).map((program) => {
        const accounts = state.accounts.filter((account) => account.programId === program.id);
        const required = program.minSpend * accounts.length;
        return { label: program.name, value: required ? sum(accounts, (account) => account.eligibleSpend) / required * 100 : 0 };
      });
      return state.teams.map((team) => {
        const people = results.filter((result) => result.teamId === team.id);
        return { label: team.name, value: team.target ? sum(people, (person) => person.confirmedSpend) / team.target * 100 : 0 };
      });
    }
    function renderPerformanceChart(view) {
      const rows = performanceChartRows(view).map((row) => Object.assign(row, { color: row.value >= 90 ? '#78a98d' : row.value >= 75 ? '#e7a95f' : '#d97777' }));
      renderBarChart($('ttPerformanceChart'), rows);
      const title = $('ttPerformanceTitle');
      if (title) title.textContent = view === 'bc' ? 'Tiến độ theo Business Center' : view === 'aap' ? 'Tiến độ theo chương trình AAP' : 'Tiến độ theo team';
    }
    renderPerformanceChart('team');
    $$('[data-tt-performance-view]').forEach((button) => button.addEventListener('click', () => {
      $$('[data-tt-performance-view]').forEach((item) => item.classList.toggle('active', item === button));
      renderPerformanceChart(button.dataset.ttPerformanceView);
    }));
    renderWorkflow();
    if (rowsRoot) rowsRoot.addEventListener('click', (event) => {
      if (event.target.closest('[data-tt-performance-detail]')) toast('Đã mở chi tiết KPI và tài khoản đóng góp.');
    });
    if ($('ttWorkflowNext')) $('ttWorkflowNext').addEventListener('click', () => {
      if (state.workflowIndex >= workflowStages.length - 1) return;
      const before = workflowStages[state.workflowIndex];
      const after = workflowStages[state.workflowIndex + 1];
      if (after === 'Đã khóa') {
        const proceed = typeof window.confirm !== 'function' || window.confirm('BOD xác nhận khóa kết quả kỳ 08/2026?');
        if (!proceed) return;
      }
      state.workflowIndex += 1;
      addAudit(after === 'Đã khóa' ? 'Khóa kết quả KPI' : 'Duyệt bước KPI', PERIOD, before, after, 'Quy trình chốt KPI hằng tháng');
      storageWrite(state);
      renderWorkflow();
      toast('Đã chuyển kỳ KPI sang “' + after + '”.');
    });
    $$('[data-tt-workflow-return]').forEach((button) => button.addEventListener('click', () => {
      if (state.workflowIndex <= 0) return;
      const before = workflowStages[state.workflowIndex];
      state.workflowIndex -= 1;
      const after = workflowStages[state.workflowIndex];
      addAudit('Trả lại bước KPI', PERIOD, before, after, 'Yêu cầu kiểm tra lại dữ liệu');
      renderWorkflow();
      toast('Đã trả kỳ KPI về bước “' + after + '”.');
    }));
  }

  function reportMarkup(type) {
    const totals = services.spend.totals();
    const target = sum(state.businessCenters, (bc) => bc.target);
    const forecast = ForecastService.calculate(totals.eligibleSpend, target, AS_OF_DAY, DAYS_IN_PERIOD);
    const bcs = services.bc.list().sort((a, b) => b.eligibleSpend - a.eligibleSpend);
    const results = services.performance.staffResults();
    const problems = state.accounts.filter((account) => account.status !== 'Đang hoạt động' || account.actualSpend === 0);
    return '<article class="tt-report-document"><header><div><span>TT4B Performance Management</span><h3>' + escapeHtml(type) + ' · ' + PERIOD + '</h3></div>' + badge('Dữ liệu đã đối soát') + '</header><section><h4>1. Tổng quan</h4><p>Actual Spend đạt <strong>' + formatMoney(totals.actualSpend, true) + '</strong>; Eligible Spend đạt <strong>' + formatMoney(totals.eligibleSpend, true) + '</strong> trên mục tiêu <strong>' + formatMoney(target, true) + '</strong>.</p></section><section><h4>2. Kết quả chính</h4><ul><li>' + state.businessCenters.length + ' Business Center, ' + state.accounts.length + ' tài khoản quảng cáo và ' + state.staff.length + ' nhân sự đang được ghi nhận.</li><li>' + state.accounts.filter((account) => account.actualSpend > 0).length + ' tài khoản phát sinh chi tiêu; ' + problems.length + ' tài khoản cần kiểm tra.</li><li>Confirmed Spend: ' + formatMoney(totals.confirmedSpend, true) + '.</li></ul></section><section><h4>3. So sánh với mục tiêu</h4><p>KPI hiện đạt <strong>' + formatPercent(forecast.achievement) + '</strong>. Còn thiếu ' + formatMoney(Math.max(0, forecast.gap), true) + '; trung bình cần ' + formatMoney(forecast.neededDaily, true) + '/ngày trong ' + forecast.remainingDays + ' ngày còn lại.</p></section><section><h4>4. Đóng góp nổi bật</h4><p>' + escapeHtml(bcs[0].name) + ' dẫn đầu với ' + formatMoney(bcs[0].eligibleSpend, true) + '. Nhân sự có điểm KPI cao nhất là ' + escapeHtml(results[0].name) + ' (' + formatPercent(results[0].score) + ').</p></section><section><h4>5. Vấn đề & hành động</h4><p>Ưu tiên khôi phục kết nối Kinetic Growth Hub và quyền truy cập Orion Cross-border; rà soát các tài khoản không phát sinh chi tiêu và tài khoản gần mốc AAP.</p></section><section><h4>6. Dự báo</h4><p>Dự báo cuối tháng: <strong>' + formatMoney(forecast.projected, true) + '</strong> · ' + escapeHtml(forecast.probability) + '.</p></section><footer>Nguồn: ' + state.businessCenters.length + ' Business Center · ' + state.accounts.length + ' ad accounts · Barem BOD 08/2026 Version 2 · Cập nhật ' + UPDATED_AT + '</footer></article>';
  }

  function renderReportHistory() {
    const root = $('ttReportHistory');
    if (!root) return;
    if (root.tagName === 'TBODY') {
      root.innerHTML = state.reports.map((report) => '<tr><td><strong>' + escapeHtml(report.name) + '</strong><small>' + escapeHtml(report.id) + '</small></td><td>' + escapeHtml(report.type) + '</td><td>' + PERIOD + '</td><td>Toàn bộ TT4B</td><td>' + escapeHtml(report.creator) + '</td><td>' + escapeHtml(report.createdAt) + '</td><td>BC + Ad Accounts · Barem v2</td><td>' + badge('Đã tạo') + '</td><td><button class="btn btn-sm" type="button" data-tt-view-report>Xem</button></td></tr>').join('');
    } else {
      root.innerHTML = state.reports.map((report) => '<div class="tt-report-row"><span class="tt-file-icon">DOC</span><div><strong>' + escapeHtml(report.name) + '</strong><small>' + escapeHtml(report.creator) + ' · ' + escapeHtml(report.createdAt) + '</small></div><button class="btn btn-sm" type="button" data-tt-view-report>Xem</button></div>').join('');
    }
    $$('[data-tt-view-report]', root).forEach((button) => button.addEventListener('click', () => toast('Đã mở bản xem trước báo cáo demo.')));
  }

  function initReports() {
    const button = $('ttGenerateReport');
    const output = $('ttReportOutput');
    if (output) output.innerHTML = reportMarkup('Báo cáo KPI BOD');
    renderReportHistory();
    if (button) button.addEventListener('click', () => {
      const reportTypeControl = document.querySelector('[name="reportType"]:checked, #ttReportType');
      let type = 'Báo cáo KPI BOD';
      if (reportTypeControl) {
        if (reportTypeControl.options && reportTypeControl.selectedIndex >= 0) type = reportTypeControl.options[reportTypeControl.selectedIndex].text;
        else {
          const strong = reportTypeControl.closest('label') && reportTypeControl.closest('label').querySelector('strong');
          type = strong ? strong.textContent.trim() : reportTypeControl.value;
        }
      }
      setLoading(button, true, 'AI đang tổng hợp…');
      if (output) output.innerHTML = '<div class="tt-skeleton"><i></i><i></i><i></i><i></i></div>';
      setTimeout(() => {
        setLoading(button, false);
        if (output) output.innerHTML = reportMarkup(type);
        state.reports.unshift({ id: 'RPT-' + String(state.reports.length + 1).padStart(3, '0'), name: type + ' · ' + PERIOD, type, createdAt: '05/08/2026', creator: 'TT4B AI' });
        renderReportHistory();
        toast('Đã tạo báo cáo từ dữ liệu TT4B hiện tại.');
      }, 850);
    });
    $$('[data-tt-report-copy]').forEach((copy) => copy.addEventListener('click', () => {
      const text = output ? output.innerText : '';
      if (navigator.clipboard && text) navigator.clipboard.writeText(text);
      toast(text ? 'Đã sao chép nội dung báo cáo.' : 'Hãy tạo báo cáo trước.');
    }));
  }

  class AIContextService {
    constructor(appState) { this.state = appState; }
    answer(question) {
      const q = normalize(question);
      const totals = services.spend.totals();
      const target = sum(this.state.businessCenters, (bc) => bc.target);
      const forecast = ForecastService.calculate(totals.eligibleSpend, target, AS_OF_DAY, DAYS_IN_PERIOD);
      const bcs = services.bc.list().sort((a, b) => b.eligibleSpend - a.eligibleSpend);
      const results = services.performance.staffResults();
      const noSpend = this.state.accounts.filter((account) => account.actualSpend === 0);
      const nearAAP = this.state.accounts.filter((account) => services.aap.qualification(account).status === 'Gần đạt');
      let title = 'KPI tháng 08 đang cần tiếp tục theo dõi.';
      let body = 'Eligible Spend đạt <strong>' + formatMoney(totals.eligibleSpend, true) + '</strong> trên mục tiêu <strong>' + formatMoney(target, true) + '</strong>, tương đương <strong>' + formatPercent(forecast.achievement) + '</strong>.';
      let related = bcs.slice(0, 3).map((bc) => bc.name);

      if (!/vi sao|nhan su/.test(q) && /dat kpi|con thieu|kpi thang|muc tieu/.test(q)) {
        title = forecast.gap > 0 ? 'Tháng 08 chưa đạt KPI BOD.' : 'Tháng 08 đã đạt KPI BOD.';
        body = 'Eligible Spend: <strong>' + formatMoney(totals.eligibleSpend, true) + '</strong><br>KPI: <strong>' + formatMoney(target, true) + '</strong><br>Còn thiếu: <strong>' + formatMoney(Math.max(0, forecast.gap), true) + '</strong><br>' + forecast.remainingDays + ' ngày còn lại · cần trung bình ' + formatMoney(forecast.neededDaily, true) + '/ngày.';
      } else if (/bc nao|business center.*cao|chi tieu cao/.test(q)) {
        title = bcs[0].name + ' có Eligible Spend cao nhất.';
        body = '<strong>' + formatMoney(bcs[0].eligibleSpend, true) + '</strong>, đạt ' + formatPercent(bcs[0].achievement) + ' KPI BC. Tiếp theo là ' + bcs.slice(1, 3).map((bc) => bc.name + ' (' + formatMoney(bc.eligibleSpend, true) + ')').join(' và ') + '.';
      } else if (/khong phat sinh|khong chi tieu|no spend/.test(q)) {
        title = 'Có ' + noSpend.length + ' tài khoản không phát sinh chi tiêu.';
        body = noSpend.map((account) => '<strong>' + escapeHtml(account.name) + '</strong> · ' + escapeHtml(byId(this.state.businessCenters, account.bcId).name)).join('<br>');
        related = noSpend.map((account) => account.id);
      } else if (/gan.*aap|moc aap|aap.*gan/.test(q)) {
        title = 'Có ' + nearAAP.length + ' tài khoản gần đạt mốc AAP.';
        body = nearAAP.length ? nearAAP.slice(0, 6).map((account) => { const result = services.aap.qualification(account); return '<strong>' + escapeHtml(account.name) + '</strong> còn thiếu ' + formatMoney(result.remaining, true) + ' để đạt ' + escapeHtml(result.program.name) + '.'; }).join('<br>') : 'Hiện không có tài khoản trong khoảng 80–100% mốc AAP.';
        related = nearAAP.map((account) => account.id);
      } else if (/nhan su.*cao|ai dat|hieu suat.*cao/.test(q)) {
        title = results[0].name + ' đang có điểm KPI cao nhất.';
        body = 'Điểm KPI <strong>' + formatPercent(results[0].score) + '</strong>; Confirmed Spend ' + formatMoney(results[0].confirmedSpend, true) + '; quản lý ' + results[0].accountCount + ' tài khoản thuộc ' + results[0].bcCount + ' BC.';
        related = results.slice(0, 3).map((result) => result.name);
      } else if (/vi sao.*chua dat|nhan su.*chua dat/.test(q)) {
        const lowest = results.find((result) => q.includes(normalize(result.name))) || results[results.length - 1];
        title = lowest.name + ' chưa đạt KPI do pacing Confirmed Spend thấp.';
        body = 'Hiện đạt <strong>' + formatPercent(lowest.achievement) + '</strong> mục tiêu cá nhân. Confirmed Spend là ' + formatMoney(lowest.confirmedSpend, true) + ' trên mục tiêu ' + formatMoney(lowest.target, true) + '. Đề xuất rà soát ' + lowest.accounts.filter((account) => account.actualSpend === 0).length + ' tài khoản không chi tiêu và phân bổ lại nguồn đóng góp.';
        related = lowest.accounts.map((account) => account.id);
      } else if (/barem|rule|kpi nao/.test(q)) {
        const barem = this.state.barems.find((item) => item.status === 'Đang áp dụng') || this.state.barems[0];
        title = barem.name + ' · Version ' + barem.version + '.';
        body = barem.rules.map((rule) => '<strong>' + escapeHtml(rule.name) + '</strong>: ' + formatNumber(rule.weight) + '% · mục tiêu ' + (rule.unit === 'VND' ? formatMoney(rule.target, true) : formatNumber(rule.target) + ' ' + escapeHtml(rule.unit))).join('<br>');
        related = [barem.id];
      } else if (/chuong trinh|dieu kien.*aap|aap thang/.test(q)) {
        const active = this.state.aapPrograms.filter((program) => program.month === PERIOD && program.status === 'Đang áp dụng');
        title = 'Tháng 08 có ' + active.length + ' chương trình AAP đang áp dụng.';
        body = active.map((program) => '<strong>' + escapeHtml(program.name) + '</strong>: tối thiểu ' + formatMoney(program.minSpend, true) + ' · ' + escapeHtml(program.audience) + ' · ' + escapeHtml(program.reward)).join('<br>');
        related = active.map((program) => program.code);
      } else if (/tai khoan|advertiser/.test(q)) {
        const account = this.state.accounts.find((item) => q.includes(normalize(item.name)) || q.includes(normalize(item.id))) || this.state.accounts[0];
        const aap = services.aap.qualification(account);
        title = account.name + ' · ' + account.id + '.';
        body = 'Actual Spend <strong>' + formatMoney(account.actualSpend, true) + '</strong>; Eligible Spend ' + formatMoney(account.eligibleSpend, true) + '; Confirmed Spend ' + formatMoney(account.confirmedSpend, true) + '.<br>Trạng thái: ' + escapeHtml(account.status) + ' · AAP: ' + escapeHtml(aap.status) + '.';
        related = [account.id, account.bcId];
      } else if (/bao cao|report/.test(q)) {
        title = 'Đã chuẩn bị báo cáo hiệu suất tháng 08.';
        body = 'KPI hiện đạt <strong>' + formatPercent(forecast.achievement) + '</strong>; dự báo ' + formatMoney(forecast.projected, true) + '. ' + bcs[0].name + ' đóng góp cao nhất. Cần ưu tiên 2 BC có lỗi kết nối/quyền và ' + noSpend.length + ' tài khoản không chi tiêu.';
      }
      return { title, body, related, forecast };
    }
  }

  const aiContext = new AIContextService(state);

  function renderAIAnswer(question) {
    const root = $('ttAiAnswer');
    if (!root) return;
    const result = aiContext.answer(question);
    root.innerHTML = '<div class="tt-ai-response"><div class="tt-ai-mark">✦</div><div><h3>' + escapeHtml(result.title) + '</h3><p>' + result.body + '</p><div class="tt-ai-meta"><span><b>Barem áp dụng</b>Barem BOD tháng 08/2026 · Version 2</span><span><b>Nguồn dữ liệu</b>' + state.businessCenters.length + ' BC · ' + state.accounts.length + ' tài khoản · ' + state.staff.length + ' nhân sự</span><span><b>Cập nhật</b>' + UPDATED_AT + '</span></div><div class="tt-ai-related"><b>Liên quan:</b> ' + result.related.map(escapeHtml).join(' · ') + '</div><small>TT4B AI chỉ đọc và phân tích dữ liệu; không tự sửa số liệu, barem hoặc trạng thái duyệt.</small></div></div>';
  }

  function initAI() {
    const input = $('ttAiQuestion');
    const button = $('ttAskAi');
    function ask(question) {
      const value = String(question || '').trim();
      if (!value) {
        toast('Nhập câu hỏi về dữ liệu TT4B.');
        if (input) input.focus();
        return;
      }
      if (button) setLoading(button, true, 'Đang phân tích…');
      const root = $('ttAiAnswer');
      if (root) root.innerHTML = '<div class="tt-skeleton"><i></i><i></i><i></i></div>';
      setTimeout(() => {
        if (button) setLoading(button, false);
        renderAIAnswer(value);
      }, 550);
    }
    if (button) button.addEventListener('click', () => ask(input ? input.value : 'Tháng này đã đạt KPI chưa?'));
    if (input) input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        ask(input.value);
      }
    });
    $$('[data-tt-prompt]').forEach((prompt) => prompt.addEventListener('click', () => {
      const value = prompt.dataset.ttPrompt || prompt.textContent;
      if (input) input.value = value;
      ask(value);
    }));
  }

  function renderSyncLogs() {
    const root = $('ttSyncLog');
    if (!root) return;
    const rows = state.syncLogs.map((log) => '<tr><td>' + escapeHtml(log.time) + '</td><td><strong>' + escapeHtml(log.target) + '</strong><small>' + escapeHtml(log.detail) + '</small></td><td class="num">' + formatNumber(log.records) + '</td><td>' + badge(log.status) + '</td></tr>').join('');
    if (root.tagName === 'TBODY') root.innerHTML = rows;
    else root.innerHTML = state.syncLogs.map((log) => '<article><span class="tt-sync-icon">↻</span><div><strong>' + escapeHtml(log.target) + ' · ' + formatNumber(log.records) + ' bản ghi</strong><small>' + escapeHtml(log.time) + ' · ' + escapeHtml(log.detail) + '</small></div>' + badge(log.status) + '</article>').join('');
  }

  function renderAuditLogs() {
    const root = $('ttAuditRows');
    if (!root) return;
    root.innerHTML = state.auditLogs.map((log) => '<tr><td>' + escapeHtml(log.time) + '</td><td>' + escapeHtml(log.actor) + '</td><td><strong>' + escapeHtml(log.action) + '</strong></td><td>' + escapeHtml(log.object) + '</td><td>' + escapeHtml(log.before) + '</td><td>' + escapeHtml(log.after) + '</td><td>' + escapeHtml(log.reason) + '</td><td>GoMax OS · Web</td></tr>').join('');
  }

  function initSettings() {
    const button = $('ttSyncNow');
    renderSyncLogs();
    renderAuditLogs();
    if (button) button.addEventListener('click', () => {
      setLoading(button, true, 'Đang đồng bộ 6 BC…');
      services.sync.syncAll().then((result) => {
        setLoading(button, false);
        renderSyncLogs();
        renderAuditLogs();
        toast('Đồng bộ xong: ' + result.success + ' BC thành công, ' + result.errors + ' BC lỗi, ' + result.duplicateRecords + ' bản ghi trùng đã bỏ qua.');
      });
    });
    $$('[data-tt-sync-scenario]').forEach((control) => control.addEventListener('change', () => toast('Đã chọn kịch bản mô phỏng: ' + control.value + '.')));
  }

  function bindCommonActions() {
    bindModalDismissal();
    $$('[data-tt-toast]').forEach((button) => button.addEventListener('click', () => toast(button.dataset.ttToast)));
    $$('[data-tt-sync]').forEach((button) => button.addEventListener('click', () => {
      setLoading(button, true, 'Đang đồng bộ…');
      services.sync.syncAll().then((result) => {
        setLoading(button, false);
        toast('Đồng bộ hoàn tất: ' + result.success + ' BC thành công, ' + result.errors + ' BC cần xử lý.');
        if (typeof window.CustomEvent === 'function') document.dispatchEvent(new CustomEvent('tt4b:synced', { detail: result }));
        setTimeout(() => window.location.reload(), 650);
      }).catch((error) => {
        setLoading(button, false);
        toast('Đồng bộ thất bại: ' + (error && error.message ? error.message : 'không xác định'));
      });
    }));
    $$('[data-tt-filter]').forEach((card) => card.addEventListener('click', () => {
      const value = card.dataset.ttFilter;
      if (/^bc-/.test(value)) window.location.href = 'tt4b-business-centers.html';
      else if (/^accounts-/.test(value)) window.location.href = 'tt4b-ad-accounts.html';
      else toast('Đã chọn bộ lọc “' + value.replace(/-/g, ' ') + '”.');
    }));
    $$('[data-tt-refresh]').forEach((button) => button.addEventListener('click', () => {
      setLoading(button, true, 'Đang làm mới…');
      services.sync.syncAll().then(() => {
        setLoading(button, false);
        toast('Dữ liệu TT4B đã được làm mới.');
        setTimeout(() => window.location.reload(), 650);
      }).catch((error) => {
        setLoading(button, false);
        toast('Không thể làm mới: ' + (error && error.message ? error.message : 'không xác định'));
      });
    }));
  }

  const handlers = {
    'tt4b-overview': initOverview,
    'tt4b-bc': initBusinessCenters,
    'tt4b-accounts': initAccounts,
    'tt4b-barem': initBarem,
    'tt4b-aap': initAAP,
    'tt4b-performance': initPerformance,
    'tt4b-reports': initReports,
    'tt4b-ai': initAI,
    'tt4b-settings': initSettings
  };

  window.TT4B = {
    state,
    data: state,
    services,
    ForecastService,
    BaremEngine,
    TT4BSyncService,
    BCService,
    AdAccountService,
    SpendService,
    PerformanceService,
    AAPService,
    AIContextService,
    utils: { formatMoney, formatPercent, formatNumber, normalize, escapeHtml, badge },
    recalculate: () => services.performance.staffResults(),
    persist: () => storageWrite(state)
  };

  bindCommonActions();
  const page = document.body && document.body.dataset ? document.body.dataset.page : '';
  if (handlers[page]) handlers[page]();
})();
