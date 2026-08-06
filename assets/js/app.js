(function(){
  const D = window.GOMAX_DATA;
  const page = document.body.dataset.page || 'overview';
  const iconPaths = {
    home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M9.5 20v-6h5v6"/>',
    database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    shield:'<path d="M12 3 20 6v5c0 5.2-3.4 8.5-8 10-4.6-1.5-8-4.8-8-10V6z"/><path d="m9 12 2 2 4-4"/>',
    trend:'<path d="m3 17 6-6 4 4 7-8"/><path d="M14 7h6v6"/>',
    store:'<path d="M4 10v10h16V10"/><path d="M3 4h18l-2 6H5z"/><path d="M9 20v-6h6v6"/>',
    report:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 17v-3M12 17v-6M15 17v-2"/>',
    sparkles:'<path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2z"/><path d="m18 14 .8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8zM5 14l.6 1.4L7 16l-1.4.6L5 18l-.6-1.4L3 16l1.4-.6z"/>',
    projects:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4V2M16 4V2M3 9h18M8 13h3M8 17h6"/>',
    list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    check:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
    chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    wallet:'<path d="M4 6h14a2 2 0 0 1 2 2v11H4a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h12"/><path d="M20 11h-5a2 2 0 0 0 0 4h5"/>',
    building:'<path d="M4 21V4h11v17M15 9h5v12M8 8h3M8 12h3M8 16h3M18 13v2M2 21h20"/>',
    megaphone:'<path d="m3 11 14-6v14L3 13z"/><path d="M7 14v5a2 2 0 0 0 2 2h2l-1-7M20 9v6"/>',
    gauge:'<path d="M4.2 18a9 9 0 1 1 15.6 0"/><path d="m12 13 4-4"/><circle cx="12" cy="13" r="1"/>',
    book:'<path d="M4 4h6a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h6z"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1z"/>',
    operations:'<path d="M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4"/>',
    tsp:'<path d="M5 19 19 5M9 5h10v10"/>',
    tt4b:'<path d="M12 3 21 12 12 21 3 12z"/><path d="m9 12 2 2 4-4"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    download:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
    lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    chevronLeft:'<path d="m15 18-6-6 6-6"/>',
    chevronRight:'<path d="m9 18 6-6-6-6"/>',
    close:'<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function icon(name,size=16){return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]||iconPaths.list}</svg>`}
  const pages = [
    ['overview','index.html','home','Tổng quan'],
    ['data','data-hub.html','database','Data Hub'],
    ['scorecard','scorecard.html','target','Barem BOD'],
    ['policies','policies.html','shield','TikTok Policy'],
    ['kpi','kpi-okr.html','trend','KPI & OKR'],
    ['shops','shops-team.html','store','Shop & Team'],
    ['reports','reports.html','report','Báo cáo'],
    ['ai','ai-assistant.html','sparkles','AI Assistant']
  ];
  const operationsPages = [
    ['ops-overview','operations.html','home','Tổng quan vận hành'],
    ['ops-projects','operations-projects.html','projects','Danh sách dự án'],
    ['ops-detail','operations-project-detail.html','building','Chi tiết dự án'],
    ['ops-tasks','operations-tasks.html','check','Công việc vận hành'],
    ['ops-daily','operations-daily.html','calendar','Nhật ký hằng ngày'],
    ['ops-performance','operations-performance.html','chart','Hiệu suất dự án'],
    ['ops-payments','operations-payments.html','wallet','Thanh toán & Commission'],
    ['ops-reports','operations-reports.html','report','Báo cáo dự án']
  ];
  const tt4bPages = [
    ['tt4b-overview','tt4b.html','home','Tổng quan'],
    ['tt4b-bc','tt4b-business-centers.html','building','Business Center'],
    ['tt4b-accounts','tt4b-ad-accounts.html','megaphone','Tài khoản quảng cáo'],
    ['tt4b-barem','tt4b-barem.html','target','Barem BOD'],
    ['tt4b-aap','tt4b-aap.html','book','Chương trình AAP'],
    ['tt4b-performance','tt4b-performance.html','gauge','Hiệu suất'],
    ['tt4b-reports','tt4b-reports.html','report','Báo cáo'],
    ['tt4b-ai','tt4b-ai.html','sparkles','TT4B AI'],
    ['tt4b-settings','tt4b-settings.html','settings','Cấu hình']
  ];
  const isOperations = page.startsWith('ops-');
  const isTT4B = page.startsWith('tt4b-');
  const titles = {
    overview:['Tổng quan TSP','Hiệu suất shop, GMV và KPI đối tác • Đồng bộ 14:10'],
    data:['Data Hub','Chuẩn hóa dữ liệu TikTok Partner và dữ liệu nội bộ'],
    scorecard:['Barem BOD','Thiết lập trọng số và tiêu chuẩn đánh giá nhân sự'],
    policies:['TikTok Policy Center','Quản lý chính sách làm cơ sở xây dựng KPI'],
    kpi:['KPI & OKR Intelligence','AI đề xuất target dựa trên dữ liệu và chính sách'],
    shops:['Shop & Team','Quản lý shop, phân công và hiệu suất nhân sự'],
    reports:['Báo cáo quản trị','Tạo báo cáo phục vụ BOD và trưởng bộ phận'],
    ai:['AI Performance Assistant','Hỏi dữ liệu từ toàn bộ hệ thống GoMax OS'],
    'ops-overview':['Tổng quan vận hành','Theo dõi sức khỏe dự án và công việc cần xử lý'],
    'ops-projects':['Danh sách dự án','Quản lý danh mục dự án E-commerce'],
    'ops-detail':['Chi tiết dự án','TOHA Official Store • Dữ liệu cập nhật 14:10'],
    'ops-tasks':['Công việc vận hành','Kanban và tiến độ công việc toàn bộ dự án'],
    'ops-daily':['Nhật ký hằng ngày','Cập nhật bắt buộc và lịch sử vận hành'],
    'ops-performance':['Hiệu suất dự án','Kết quả dự án và hiệu suất nhân sự'],
    'ops-payments':['Thanh toán & Commission','Công nợ, lịch thu tiền và đối soát'],
    'ops-reports':['Báo cáo dự án','Tạo và quản lý báo cáo bằng AI'],
    'tt4b-overview':['TT4B Performance Management','Business Center, chi tiêu và tiến độ KPI BOD'],
    'tt4b-bc':['Business Center','Quản lý kết nối, tài khoản và đồng bộ dữ liệu'],
    'tt4b-accounts':['Tài khoản quảng cáo','Actual, Eligible, Attributed và Confirmed Spend'],
    'tt4b-barem':['Barem BOD','Rule Engine KPI nội bộ theo tháng và version'],
    'tt4b-aap':['Chương trình AAP','Thư viện chương trình, tài liệu và điều kiện'],
    'tt4b-performance':['Hiệu suất TT4B','KPI cá nhân, đội nhóm và chương trình'],
    'tt4b-reports':['Báo cáo TT4B','Báo cáo BOD, đối soát và hiệu suất'],
    'tt4b-ai':['TT4B AI','Hỏi dữ liệu, phân tích và tạo báo cáo'],
    'tt4b-settings':['Cấu hình TT4B','Đồng bộ, workflow, phân quyền và audit log']
  };

  function renderChrome(){
    const sidebar = document.getElementById('appSidebar');
    const topbar = document.getElementById('appTopbar');
    if(sidebar){
      const teamSidebar = document.createElement('aside');
      teamSidebar.className = 'team-sidebar';
      teamSidebar.id = 'teamSidebar';
      teamSidebar.setAttribute('aria-label', 'Chọn team');
      teamSidebar.innerHTML = `
        <div class="team-sidebar-head"><span class="team-sidebar-title">Teams</span><button class="sidebar-collapse team-collapse" type="button" data-collapse="team" aria-label="Thu gọn sidebar team" aria-expanded="true">${icon('chevronLeft',15)}</button></div>
        <nav class="team-list">
          <button class="team-switch ${isOperations?'active':''}" type="button" data-team="operations" ${isOperations?'aria-current="page"':''}><span class="team-avatar">${icon('operations',15)}</span><span class="team-name">Vận hành</span></button>
          <button class="team-switch ${!isOperations&&!isTT4B?'active':''}" type="button" data-team="tsp" ${!isOperations&&!isTT4B?'aria-current="page"':''}><span class="team-avatar">${icon('tsp',15)}</span><span class="team-name">TSP</span></button>
          <button class="team-switch ${isTT4B?'active':''}" type="button" data-team="tt4b" ${isTT4B?'aria-current="page"':''}><span class="team-avatar">${icon('tt4b',15)}</span><span class="team-name">TT4B</span></button>
        </nav>`;
      sidebar.before(teamSidebar);
      const navPages = isTT4B ? tt4bPages : isOperations ? operationsPages : pages;
      const navSplit = isTT4B ? 6 : isOperations ? 5 : 6;
      const workspace = isTT4B ? 'TT4B' : isOperations ? 'Vận hành' : 'TSP';
      sidebar.innerHTML = `
        <div class="sidebar-head"><a class="brand" href="index.html"><span class="brand-mark">G</span><span class="brand-text">GoMax OS <small>Beta</small></span></a><button class="sidebar-collapse nav-collapse" type="button" data-collapse="nav" aria-label="Thu gọn sidebar chức năng" aria-expanded="true">${icon('chevronLeft',15)}</button></div>
        <div class="workspace-label"><span class="workspace-dot"></span><span><small>Workspace</small><strong>${workspace}</strong></span></div>
        <div class="nav-section">${isTT4B?'Dữ liệu & KPI':isOperations?'Quản lý dự án':'Quản trị TSP'}</div>
        <nav class="nav-list">${navPages.slice(0,navSplit).map(([id,url,iconName,label])=>`<a class="nav-link ${page===id?'active':''}" href="${url}" title="${label}"><span class="nav-icon">${icon(iconName,16)}</span><span class="nav-label">${label}</span></a>`).join('')}</nav>
        <div class="nav-section">${isTT4B?'Báo cáo & Hệ thống':isOperations?'Tài chính & Báo cáo':'Phân tích'}</div>
        <nav class="nav-list">${navPages.slice(navSplit).map(([id,url,iconName,label])=>`<a class="nav-link ${page===id?'active':''}" href="${url}" title="${label}"><span class="nav-icon">${icon(iconName,16)}</span><span class="nav-label">${label}</span>${id==='ai'||id==='tt4b-ai'?'<span class="nav-badge">AI</span>':''}</a>`).join('')}</nav>
        <div class="sidebar-status"><div class="status-row"><span class="status-dot"></span>${isTT4B?'4/6 BC đồng bộ ổn định':isOperations?'8 dự án đang đồng bộ':'API & Data Sync ổn định'}</div><p>${isTT4B?'30 tài khoản · Cập nhật lúc 14:30.':isOperations?'Google Sheet và dữ liệu task được cập nhật lúc 14:10.':'Seller, Orders và Analytics đang đồng bộ bằng dữ liệu demo.'}</p></div>`;
    }
    if(topbar){
      const t=titles[page]||titles.overview;
      const searchPlaceholder=isTT4B?'Tìm BC, tài khoản, chương trình...':isOperations?'Tìm dự án, công việc, nhân sự...':'Tìm shop, nhân sự, chính sách...';
      topbar.innerHTML=`<div class="top-left"><button class="icon-btn mobile-menu" data-toggle-sidebar aria-label="Mở menu" aria-expanded="false" aria-controls="teamSidebar appSidebar">${icon('menu',18)}</button><div><div class="page-heading">${t[0]}</div><div class="page-sub">${t[1]}</div></div></div>
      <div class="top-actions"><label class="searchbox">${icon('search',15)}<input id="globalSearch" placeholder="${searchPlaceholder}"><span class="kbd">⌘K</span></label><button class="icon-btn" data-toast="Không có cảnh báo nghiêm trọng" aria-label="Thông báo">${icon('bell',17)}</button><div class="user-chip"><span class="avatar">NA</span><span class="user-meta"><strong>Nguyễn Anh</strong><span>Administrator</span></span></div></div>`;
    }
    if(sidebar&&!document.getElementById('navBackdrop')){
      const backdrop=document.createElement('button');
      backdrop.id='navBackdrop';
      backdrop.className='nav-backdrop';
      backdrop.type='button';
      backdrop.setAttribute('data-close-sidebar','');
      backdrop.setAttribute('aria-label','Đóng menu');
      backdrop.setAttribute('aria-hidden','true');
      document.body.appendChild(backdrop);
    }
  }

  function upgradeLegacyIcons(){
    const names={'▦':'store','＋':'plus','+':'plus','◉':'wallet','◎':'target','♙':'users','↗':'trend','▤':'database','♪':'shield','✓':'check','!':'shield','↻':'database','◇':'building','₫':'wallet','%':'gauge','☑':'check','☷':'calendar','◫':'report','✦':'sparkles'};
    document.querySelectorAll('.kpi-icon,.ops-kpi-label i').forEach(node=>{
      if(node.querySelector('svg'))return;
      const name=names[node.textContent.trim()];
      if(name){node.innerHTML=icon(name,16);node.setAttribute('aria-hidden','true')}
    });
    const actions={'＋':'plus','↻':'refresh','✦':'sparkles','⚙':'settings','⇩':'download','▣':'lock'};
    document.querySelectorAll('.btn').forEach(node=>{
      if(node.querySelector('.ui-icon'))return;
      const textNode=Array.from(node.childNodes).find(child=>child.nodeType===3&&child.textContent.trim());
      if(!textNode)return;
      const symbol=textNode.textContent.trim().charAt(0),name=actions[symbol];
      if(!name)return;
      textNode.textContent=textNode.textContent.replace(symbol,'').trimStart();
      node.insertAdjacentHTML('afterbegin',icon(name,14));
    });
  }

  function fmtMoney(v){return new Intl.NumberFormat('vi-VN').format(v)+' ₫'}
  function fmtBillion(v){return String(v).replace('.',',')+' tỷ'}
  function badge(text){
    const c = /Đang|Ổn định|Đầy đủ|Realtime|Áp dụng/.test(text)?'badge-green':/Cần|Thiếu|Sắp|Bản nháp/.test(text)?'badge-orange':/Nguy|Hết/.test(text)?'badge-red':'badge-gray';
    return `<span class="badge ${c}">${text}</span>`
  }
  function escapeHtml(str){return String(str).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
  function toast(msg){
    let el=document.getElementById('toast');
    if(!el){el=document.createElement('div');el.id='toast';el.className='toast';document.body.appendChild(el)}
    el.textContent=msg;el.classList.add('show');clearTimeout(window.__toast);window.__toast=setTimeout(()=>el.classList.remove('show'),2200)
  }

  function drawLineChart(id, series, labels, opts={}){
    const root=document.getElementById(id); if(!root) return;
    const W=760,H=260,hasRightAxis=series.some(s=>s.axis==='right'),p={l:42,r:hasRightAxis?52:18,t:18,b:34};
    const leftValues=series.filter(s=>s.axis!=='right').flatMap(s=>s.data);
    const rightValues=series.filter(s=>s.axis==='right').flatMap(s=>s.data);
    const min=opts.min??Math.min(...leftValues)*.88;
    const max=opts.max??Math.max(...leftValues)*1.08;
    const rightMin=opts.rightMin??(rightValues.length?Math.min(...rightValues)*.88:0);
    const rightMax=opts.rightMax??(rightValues.length?Math.max(...rightValues)*1.08:1);
    const x=i=>p.l+(W-p.l-p.r)*(i/(labels.length-1));
    const y=(v,axis='left')=>{const lo=axis==='right'?rightMin:min,hi=axis==='right'?rightMax:max;return p.t+(H-p.t-p.b)*(1-(v-lo)/(hi-lo||1))};
    let svg=`<svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">`;
    for(let i=0;i<5;i++){
      const yy=p.t+(H-p.t-p.b)*(i/4),val=max-(max-min)*(i/4);
      svg+=`<line class="chart-grid-line" x1="${p.l}" y1="${yy}" x2="${W-p.r}" y2="${yy}"/><text class="chart-axis-label" x="4" y="${yy+3}">${opts.formatY?opts.formatY(val):val.toFixed(0)}</text>`;
      if(hasRightAxis){const rightVal=rightMax-(rightMax-rightMin)*(i/4);svg+=`<text class="chart-axis-label chart-axis-right" text-anchor="end" x="${W-3}" y="${yy+3}">${opts.formatRight?opts.formatRight(rightVal):rightVal.toFixed(0)}</text>`}
    }
    labels.forEach((l,i)=>{if(labels.length<10||i%2===0||i===labels.length-1)svg+=`<text class="chart-axis-label" text-anchor="middle" x="${x(i)}" y="${H-8}">${l}</text>`});
    series.forEach((s,si)=>{
      const axis=s.axis==='right'?'right':'left';
      const pts=s.data.map((v,i)=>[x(i),y(v,axis)]); const path=pts.map((pt,i)=>(i?'L':'M')+pt[0].toFixed(1)+','+pt[1].toFixed(1)).join(' ');
      if(si===0){const area=path+` L ${x(labels.length-1)},${H-p.b} L ${x(0)},${H-p.b} Z`;svg+=`<path class="chart-area" fill="${s.color}" d="${area}"/>`}
      svg+=`<path class="chart-path" stroke="${s.color}" d="${path}"/>`;
      pts.forEach((pt,i)=>{const value=s.formatValue?s.formatValue(s.data[i]):s.data[i];svg+=`<circle class="chart-point" cx="${pt[0]}" cy="${pt[1]}" r="3.5" fill="${s.color}"><title>${labels[i]} · ${s.name}: ${value}</title></circle>`})
    });
    svg+='</svg>';
    root.innerHTML=svg+`<div class="chart-legend">${series.map(s=>`<span class="legend-item"><span class="legend-dot" style="background:${s.color}"></span>${s.name}</span>`).join('')}</div>`;
  }

  function drawBars(id, items, opts={}){
    const root=document.getElementById(id);if(!root)return; const W=720,H=260,p={l:46,r:18,t:18,b:38}; const max=Math.max(...items.map(i=>i.value))*1.15; const band=(W-p.l-p.r)/items.length; const bw=Math.min(48,band*.58);
    let svg=`<svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">`;
    for(let i=0;i<5;i++){const yy=p.t+(H-p.t-p.b)*(i/4);svg+=`<line class="chart-grid-line" x1="${p.l}" y1="${yy}" x2="${W-p.r}" y2="${yy}"/>`}
    items.forEach((it,i)=>{const h=(it.value/max)*(H-p.t-p.b);const xx=p.l+i*band+(band-bw)/2;const yy=H-p.b-h;svg+=`<rect x="${xx}" y="${yy}" width="${bw}" height="${h}" rx="8" fill="${it.color||'#6478ff'}"><title>${it.label}: ${it.value}</title></rect><text class="chart-axis-label" text-anchor="middle" x="${xx+bw/2}" y="${H-12}">${it.label}</text>`});
    root.innerHTML=svg+'</svg>';
  }

  function drawDonut(id, items, centerTop='286',centerBottom='shop'){
    const root=document.getElementById(id);if(!root)return; let acc=0;const stops=[];items.forEach(i=>{stops.push(`${i.color} ${acc}% ${acc+i.value}%`);acc+=i.value});
    root.innerHTML=`<div class="donut-layout"><div class="donut" style="background:conic-gradient(${stops.join(',')})"><div class="donut-center"><div><strong>${centerTop}</strong><span>${centerBottom}</span></div></div></div><div class="donut-legend">${items.map(i=>`<div class="donut-row"><span class="legend-dot" style="background:${i.color}"></span><span><strong>${i.name}</strong><small>${i.shops||''}${i.shops?' shop':''}</small></span><b>${i.value}%</b></div>`).join('')}</div></div>`
  }

  function initOverview(){
    drawLineChart('overviewGrowth',[
      {name:'GMV · trục trái',data:D.gmv,color:'#6478ff',formatValue:v=>v.toFixed(1).replace('.',',')+' tỷ đồng'},
      {name:'Shop Active · trục phải',data:D.activeShops,color:'#4eb982',axis:'right',formatValue:v=>v+' shop'}
    ],D.months,{min:0,max:14,rightMin:0,rightMax:350,formatY:v=>v.toFixed(0)+' tỷ',formatRight:v=>Math.round(v)+' shop'});
    drawDonut('industryDonut',D.industries);
    drawBars('teamBars',D.teams.map(t=>({label:t.name.replace('Team ',''),value:t.gmv,color:t.color})));
  }

  function initData(){
    const tbody=document.getElementById('sourceRows');if(tbody)tbody.innerHTML=D.rawSources.map(r=>`<tr><td><strong>${r.name}</strong></td><td>${r.source}</td><td class="num">${r.rows}</td><td>${r.sync}</td><td>${badge(r.status)}</td><td><div class="progress" style="width:110px"><span style="width:${r.quality}%;background:${r.quality>95?'#4eb982':r.quality>90?'#f3a35e':'#df6b6b'}"></span></div><small class="muted">${r.quality}%</small></td></tr>`).join('');
    drawLineChart('syncChart',[{name:'Bản ghi đồng bộ',data:[8,9,10,11,10,13,16,15,18,20,21,24],color:'#6478ff'}],D.months,{min:0,max:26,formatY:v=>v.toFixed(0)+'k'});
  }

  function initShops(){
    const tbody=document.getElementById('shopRows'), search=document.getElementById('shopSearch'), team=document.getElementById('teamFilter'), status=document.getElementById('statusFilter');
    function render(){let rows=D.shops.filter(s=>(!search.value||`${s.name} ${s.id} ${s.owner}`.toLowerCase().includes(search.value.toLowerCase()))&&(!team.value||s.team===team.value)&&(!status.value||s.status===status.value));tbody.innerHTML=rows.map(s=>`<tr><td><div><strong>${s.name}</strong><div class="muted">${s.id}</div></div></td><td>${s.industry}</td><td>${s.owner}<div class="muted">${s.team}</div></td><td>${s.added}</td><td class="num"><strong>${fmtMoney(s.gmv)}</strong></td><td class="${s.growth>=0?'status-good':'status-bad'}">${s.growth>=0?'+':''}${s.growth}%</td><td>${badge(s.status)}</td><td>${badge(s.auth)}</td></tr>`).join('');document.getElementById('shopCount').textContent=rows.length}
    [search,team,status].forEach(el=>el&&el.addEventListener(el.tagName==='INPUT'?'input':'change',render));render();
    const employeeBody=document.getElementById('employeeRows');if(employeeBody)employeeBody.innerHTML=D.employees.map(e=>`<tr><td><div class="person"><span class="avatar">${e.initials}</span><div><strong>${e.name}</strong><div class="muted">${e.role}</div></div></div></td><td>${e.team}</td><td>${e.newShops}</td><td>${e.active}</td><td>${fmtBillion(e.gmv)}</td><td>${e.retention}%</td><td class="${e.kpi>=90?'status-good':e.kpi>=75?'status-warn':'status-bad'}">${e.kpi}%</td></tr>`).join('');
    drawBars('employeeBars',D.employees.slice(0,6).map(e=>({label:e.initials,value:e.kpi,color:e.kpi>=90?'#4eb982':e.kpi>=75?'#f3a35e':'#df6b6b'})));
  }

  function initPolicies(){
    const list=document.getElementById('policyList'),search=document.getElementById('policySearch'),tabs=[...document.querySelectorAll('[data-policy-tab]')];let active='Tất cả';
    function render(){let rows=D.policies.filter(p=>(active==='Tất cả'||p.status===active)&&(!search.value||`${p.title} ${p.category} ${p.summary}`.toLowerCase().includes(search.value.toLowerCase())));list.innerHTML=rows.map(p=>`<article class="policy-item" data-policy-id="${p.id}"><div><h3>${p.title}</h3><p>${p.summary}</p><div class="policy-meta"><span class="badge badge-gray">${p.category}</span>${badge(p.status)}<span class="badge badge-gray">${p.effective}</span></div></div><span>›</span></article>`).join('');list.querySelectorAll('[data-policy-id]').forEach(el=>el.addEventListener('click',()=>openPolicy(el.dataset.policyId)))}
    tabs.forEach(t=>t.addEventListener('click',()=>{tabs.forEach(x=>x.classList.remove('active'));t.classList.add('active');active=t.dataset.policyTab;render()}));search.addEventListener('input',render);render();
    function openPolicy(id){const p=D.policies.find(x=>x.id===id);document.getElementById('policyModalTitle').textContent=p.title;document.getElementById('policyModalBody').innerHTML=`<p>${p.summary}</p><h3>Thông tin áp dụng</h3><p><strong>Mã:</strong> ${p.id}<br><strong>Đơn vị ban hành:</strong> ${p.owner}<br><strong>Thời gian:</strong> ${p.effective}<br><strong>Trạng thái:</strong> ${p.status}</p><h3>Tiêu chuẩn chính</h3><ul>${p.targets.map(x=>`<li>${x}</li>`).join('')}</ul><p class="muted">Dữ liệu trong trang là dữ liệu demo phục vụ mô phỏng.</p>`;document.getElementById('policyModal').classList.add('open')}
  }

  function initScorecard(){
    const inputs=[...document.querySelectorAll('[data-weight]')];
    function update(){let total=inputs.reduce((s,i)=>s+(Number(i.value)||0),0);document.getElementById('weightTotal').textContent=total+'%';document.getElementById('weightTotal').className=total===100?'status-good':'status-bad';const actual={add:86,retention:91,gmv:78,growth:82,quality:94};let score=0;inputs.forEach(i=>score+=actual[i.dataset.weight]*(Number(i.value)||0)/100);score=Math.round(score);const ring=document.getElementById('scoreRing');ring.style.background=`conic-gradient(#222 ${score}%,#ececea ${score}% 100%)`;document.getElementById('scoreValue').textContent=score;document.getElementById('scoreStatus').textContent=score>=90?'Xuất sắc':score>=80?'Đạt tốt':score>=70?'Đạt':'Cần cải thiện'}
    inputs.forEach(i=>i.addEventListener('input',update));update();
  }

  function initKpi(){
    const sliders=[...document.querySelectorAll('[data-kpi-slider]')];
    function allocateTotal(total,people){
      if(!people.length||total<=0)return people.map(()=>0);
      const weights=people.map(person=>Math.max(0,Number(person.kpi)||0));
      const weightTotal=weights.reduce((sum,value)=>sum+value,0)||people.length;
      const exact=weights.map(value=>total*(weightTotal===people.length&&weights.every(weight=>weight===0)?1:value)/weightTotal);
      const allocated=exact.map(Math.floor);
      let remainder=total-allocated.reduce((sum,value)=>sum+value,0);
      const priority=exact.map((value,index)=>({index,fraction:value-allocated[index],kpi:weights[index]})).sort((a,b)=>b.fraction-a.fraction||b.kpi-a.kpi||a.index-b.index);
      for(let i=0;i<remainder;i++)allocated[priority[i%priority.length].index]++;
      return allocated;
    }
    function update(){
      sliders.forEach(s=>document.querySelector(`[data-value-for="${s.id}"]`).textContent=s.value+(s.dataset.unit||''));
      const current=+document.getElementById('currentShops').value,target=+document.getElementById('targetShops').value,ret=+document.getElementById('retention').value,conv=+document.getElementById('conversion').value,staff=+document.getElementById('staff').value;
      const churn=Math.round(current*(1-ret/100)),gross=Math.max(0,target-current+churn),people=D.employees.slice(0,staff);
      const leads=conv>0?Math.ceil(gross/(conv/100)):0,per=people.length?Math.ceil(gross/people.length):0,allocations=allocateTotal(gross,people);
      document.getElementById('aiRecommendation').innerHTML=`Để đạt <strong>${target} active shop</strong>, hệ thống dự kiến cần bù <strong>${churn} shop rời</strong> và add tối thiểu <strong>${gross} shop đủ điều kiện</strong>. Với tỷ lệ chuyển đổi ${conv}%, team cần khoảng <strong>${leads} lead</strong>. Bình quân giao <strong>${per} shop/người</strong> cho ${people.length} nhân sự.`;
      document.getElementById('targetRows').innerHTML=people.map((e,i)=>{const assigned=allocations[i];return `<tr><td>${e.name}</td><td>${e.team}</td><td>${assigned}</td><td>${Math.round(assigned*ret/100)}</td><td>${(e.gmv*1.08).toFixed(2).replace('.',',')} tỷ</td></tr>`}).join('');
    }
    sliders.forEach(s=>s.addEventListener('input',update));document.getElementById('generateTarget').addEventListener('click',()=>{update();toast('AI đã tạo lại phương án target demo')});update();
  }

  function initReports(){
    drawLineChart('reportChart',[{name:'GMV',data:D.gmv.slice(6),color:'#6478ff'}],D.months.slice(6),{min:0,max:14,formatY:v=>v.toFixed(0)+' tỷ'});
    document.querySelectorAll('[data-report]').forEach(b=>b.addEventListener('click',()=>{const type=b.dataset.report;document.getElementById('reportTitle').textContent=type;toast('Đã tải mẫu báo cáo: '+type)}));
  }

  function initAI(){
    const textarea=document.getElementById('chatQuestion'),messages=document.getElementById('chatMessages');
    const canned=[
      {match:/hiệu suất|team/i,html:`<h4>Tổng quan hiệu suất tháng 8</h4><ul><li>Team A đạt 92% KPI, dẫn đầu về GMV và retention.</li><li>Team B đạt 78%, cần tăng tốc add shop.</li><li>Team C đạt 65%, nên ưu tiên giữ shop có nguy cơ rời.</li></ul><strong>Đề xuất:</strong> phân bổ thêm lead cho Team B và lập danh sách chăm sóc 12 shop giảm GMV cho Team C.`},
      {match:/shop mới|add shop/i,html:`Tháng này hệ thống ghi nhận <strong>42 shop mới</strong>. Mục tiêu demo là 55 shop, còn thiếu 13 shop. Với tốc độ hiện tại, dự báo cuối tháng đạt khoảng 51–53 shop.`},
      {match:/gmv|doanh thu/i,html:`GMV tháng hiện tại là <strong>12,8 tỷ đồng</strong>, tăng 18% so với tháng trước. Nhóm Mỹ phẩm đóng góp tỷ trọng lớn nhất trong danh mục shop demo.`},
      {match:/kpi|target/i,html:`Tỷ lệ hoàn thành KPI toàn team là <strong>84%</strong>. Có 9/14 nhân sự đang vượt tiến độ. AI khuyến nghị không chỉ chấm theo số shop mới mà kết hợp retention, GMV và chất lượng authorization.`},
      {match:/chính sách|tiktok/i,html:`Policy Center đang có 3 chính sách hoạt động cần theo dõi: target active shop tháng 8, cơ chế GMV hợp lệ và điều kiện duy trì quyền dữ liệu shop. Đây là dữ liệu demo.`}
    ];
    function send(q){q=q.trim();if(!q)return;messages.insertAdjacentHTML('beforeend',`<div class="message message-user"><div class="message-body">${escapeHtml(q)}</div></div>`);const hit=canned.find(c=>c.match.test(q));setTimeout(()=>{messages.insertAdjacentHTML('beforeend',`<div class="message"><div class="message-avatar">AI</div><div class="message-body">${hit?hit.html:'Tôi đã truy vấn 4 module dữ liệu demo. Hiện chưa có câu trả lời chuyên biệt cho câu hỏi này, nhưng có thể lọc theo Shop, Team, KPI hoặc Chính sách.'}</div></div>`);messages.scrollTop=messages.scrollHeight},250);textarea.value='';messages.scrollTop=messages.scrollHeight}
    document.getElementById('sendChat').addEventListener('click',()=>send(textarea.value));textarea.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(textarea.value)}});document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>send(b.dataset.prompt)));
  }

  renderChrome();
  upgradeLegacyIcons();
  const mobileNavigation=window.matchMedia('(max-width: 1000px)');
  function restoreDesktopCollapseControls(){
    const shell=document.querySelector('.app-shell');
    document.querySelectorAll('[data-collapse]').forEach(button=>{
      const type=button.dataset.collapse,collapsed=shell?.classList.contains(type+'-collapsed');
      button.innerHTML=icon(collapsed?'chevronRight':'chevronLeft',15);
      button.setAttribute('aria-expanded',String(!collapsed));
      button.setAttribute('aria-label',(collapsed?'Mở rộng ':'Thu gọn ')+(type==='team'?'sidebar team':'sidebar chức năng'));
    });
  }
  function setMobileNavigation(open,{restoreFocus=false,focusClose=false}={}){
    const appSidebar=document.getElementById('appSidebar'),teamSidebar=document.getElementById('teamSidebar'),backdrop=document.getElementById('navBackdrop'),menuButton=document.querySelector('[data-toggle-sidebar]');
    if(!appSidebar||!teamSidebar)return;
    appSidebar.classList.toggle('open',open);
    teamSidebar.classList.toggle('open',open);
    backdrop?.classList.toggle('open',open);
    document.body.classList.toggle('nav-open',open);
    menuButton?.setAttribute('aria-expanded',String(open));
    [appSidebar,teamSidebar].forEach(sidebar=>{
      sidebar.setAttribute('aria-hidden',String(!open));
      if(open)sidebar.removeAttribute('inert');else sidebar.setAttribute('inert','');
    });
    if(backdrop){backdrop.setAttribute('aria-hidden',String(!open));backdrop.tabIndex=open?0:-1}
    document.querySelectorAll('[data-collapse]').forEach(button=>{
      button.innerHTML=icon('close',15);
      button.setAttribute('aria-expanded',String(open));
      button.setAttribute('aria-label','Đóng menu');
    });
    if(open&&focusClose)requestAnimationFrame(()=>teamSidebar.querySelector('[data-collapse]')?.focus());
    if(!open&&restoreFocus)menuButton?.focus();
  }
  function syncNavigationViewport(){
    if(mobileNavigation.matches)setMobileNavigation(false);
    else{
      document.getElementById('appSidebar')?.classList.remove('open');
      document.getElementById('teamSidebar')?.classList.remove('open');
      document.getElementById('navBackdrop')?.classList.remove('open');
      document.body.classList.remove('nav-open');
      document.querySelector('[data-toggle-sidebar]')?.setAttribute('aria-expanded','false');
      [document.getElementById('appSidebar'),document.getElementById('teamSidebar')].forEach(sidebar=>{sidebar?.removeAttribute('aria-hidden');sidebar?.removeAttribute('inert')});
      restoreDesktopCollapseControls();
    }
  }
  if(mobileNavigation.addEventListener)mobileNavigation.addEventListener('change',syncNavigationViewport);else mobileNavigation.addListener(syncNavigationViewport);
  syncNavigationViewport();
  document.addEventListener('click',e=>{
    const toggle=e.target.closest('[data-toggle-sidebar]');
    if(toggle&&mobileNavigation.matches){
      const open=!document.getElementById('appSidebar')?.classList.contains('open');
      setMobileNavigation(open,{restoreFocus:!open,focusClose:open});
    }
    if(e.target.closest('[data-close-sidebar]')&&mobileNavigation.matches)setMobileNavigation(false,{restoreFocus:true});
    const collapse=e.target.closest('[data-collapse]');
    if(collapse){
      if(mobileNavigation.matches)setMobileNavigation(false,{restoreFocus:true});
      else{
        const shell=document.querySelector('.app-shell'),type=collapse.dataset.collapse,collapsed=shell.classList.toggle(type+'-collapsed');
        collapse.innerHTML=icon(collapsed?'chevronRight':'chevronLeft',15);
        collapse.setAttribute('aria-expanded',String(!collapsed));
        collapse.setAttribute('aria-label',(collapsed?'Mở rộng ':'Thu gọn ')+(type==='team'?'sidebar team':'sidebar chức năng'));
      }
    }
    const team=e.target.closest('[data-team]');
    if(team){if(team.dataset.team==='operations'&&!isOperations)location.href='operations.html';else if(team.dataset.team==='tsp'&&(isOperations||isTT4B))location.href='index.html';else if(team.dataset.team==='tt4b'&&!isTT4B)location.href='tt4b.html';if(mobileNavigation.matches)setMobileNavigation(false)}
    if(e.target.closest('.nav-link')&&mobileNavigation.matches)setMobileNavigation(false);
    const t=e.target.closest('[data-toast]');if(t)toast(t.dataset.toast);
    const close=e.target.closest('[data-modal-close]');if(close)close.closest('.modal-backdrop').classList.remove('open');
  });
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();document.getElementById('globalSearch')?.focus()}
    if(e.key==='Escape'){
      document.querySelectorAll('.modal-backdrop.open').forEach(m=>m.classList.remove('open'));
      if(mobileNavigation.matches&&document.getElementById('appSidebar')?.classList.contains('open'))setMobileNavigation(false,{restoreFocus:true});
    }
  });
  const handlers={overview:initOverview,data:initData,shops:initShops,policies:initPolicies,scorecard:initScorecard,kpi:initKpi,reports:initReports,ai:initAI};
  if(handlers[page])handlers[page]();
  window.GoMax={toast,fmtMoney,badge,icon};
})();
