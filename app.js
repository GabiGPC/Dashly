var S = {
  perp: JSON.parse(localStorage.getItem('dashly_perp') || '[]'),
  lanc: JSON.parse(localStorage.getItem('dashly_lanc') || '[]'),
  plan: JSON.parse(localStorage.getItem('dashly_plan') || '{}')
};
var currentYear = new Date().getFullYear();

function save() {
  localStorage.setItem('dashly_perp', JSON.stringify(S.perp));
  localStorage.setItem('dashly_lanc', JSON.stringify(S.lanc));
  localStorage.setItem('dashly_plan', JSON.stringify(S.plan));
}

// ── UTILS ──
function fmt(n) { return 'R$ ' + Math.round(+n||0).toLocaleString('pt-BR'); }
function fmtPct(n) { return ((+n||0)*100).toFixed(1) + '%'; }
function fmtX(n) { return (+n||0).toFixed(2) + 'x'; }
function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function calcPerp(p) {
  var inv=+p.investimento||0, cl=+p.cliques||0, v=+p.vendas||0, t=+p.ticket||0;
  var fat=v*t, lucro=fat-inv;
  return { fat, lucro,
    cpc:  cl>0 ? inv/cl : 0,
    taxa: cl>0 ? v/cl   : 0,
    cpa:  v>0  ? inv/v  : 0,
    roas: inv>0 ? fat/inv : 0,
    margem: fat>0 ? lucro/fat : 0
  };
}
function calcLanc(l) {
  var inv=+l.investimento||0, v=+l.vendas||0, t=+l.ticket||0, ins=+l.inscritos||0;
  var fat=v*t, lucro=fat-inv;
  return { fat, lucro,
    cpl:  ins>0 ? inv/ins : 0,
    cpa:  v>0   ? inv/v   : 0,
    roas: inv>0 ? fat/inv : 0
  };
}

// ── NAV ──
function showPage(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  if (btn) btn.classList.add('active');
  if (id === 'dashboard')   renderDash();
  if (id === 'perpetuo')    renderPerp();
  if (id === 'lancamento')  renderLanc();
  if (id === 'financeiro')  renderFin();
  if (id === 'planejamento') renderPlan();
}

// ── DASHBOARD ──
function renderDash() {
  var tFat=0, tLucro=0, tInv=0;
  S.perp.forEach(p => { var c=calcPerp(p); tFat+=c.fat; tLucro+=c.lucro; tInv+=+p.investimento||0; });
  S.lanc.forEach(l => { var c=calcLanc(l); tFat+=c.fat; tLucro+=c.lucro; tInv+=+l.investimento||0; });
  var margem = tFat>0 ? tLucro/tFat : 0;
  var roas   = tInv>0 ? tFat/tInv   : 0;

  var hasData = S.perp.length || S.lanc.length;
  document.getElementById('dash-onboard').style.display = hasData ? 'none' : 'block';

  document.getElementById('dash-metrics').innerHTML =
    mcard('Faturamento total', fmt(tFat), 'todos os produtos', '') +
    mcard('Lucro total', fmt(tLucro), 'consolidado', tLucro>=0 ? 'green' : 'red') +
    mcard('Investimento total', fmt(tInv), 'em tráfego', '') +
    mcard('Margem geral', fmtPct(margem), 'lucro / faturamento', margem>=0 ? 'green' : 'red') +
    mcard('ROAS geral', fmtX(roas), 'retorno sobre anúncio', roas>=1 ? 'purple' : '');

  var dp = document.getElementById('dash-perp');
  dp.innerHTML = S.perp.length
    ? S.perp.map(p => {
        var c=calcPerp(p);
        return '<div class="card" style="margin-bottom:10px"><div class="card-head"><h3>'+esc(p.nome)+'</h3><span class="badge '+(c.lucro>=0?'green':'red')+'">'+(c.lucro>=0?'Lucrativo':'Atenção')+'</span></div><div class="card-body" style="padding:14px 16px"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">'+cpill('Fat./mês',fmt(c.fat),'')+cpill('Lucro',fmt(c.lucro),c.lucro>=0?'green':'red')+cpill('ROAS',fmtX(c.roas),'')+'</div></div></div>';
      }).join('')
    : '<div style="padding:20px;text-align:center;color:var(--text3);font-size:13px;background:var(--surface);border:1.5px dashed var(--border2);border-radius:var(--radius)">Nenhum produto perpétuo</div>';

  var dl = document.getElementById('dash-lanc');
  dl.innerHTML = S.lanc.length
    ? S.lanc.map(l => {
        var c=calcLanc(l);
        return '<div class="card" style="margin-bottom:10px"><div class="card-head"><h3>'+esc(l.nome)+'</h3><span class="badge '+(c.lucro>=0?'green':'red')+'">'+(c.lucro>=0?'Positivo':'Negativo')+'</span></div><div class="card-body" style="padding:14px 16px"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">'+cpill('Faturamento',fmt(c.fat),'')+cpill('Lucro',fmt(c.lucro),c.lucro>=0?'green':'red')+cpill('ROAS',fmtX(c.roas),'')+'</div></div></div>';
      }).join('')
    : '<div style="padding:20px;text-align:center;color:var(--text3);font-size:13px;background:var(--surface);border:1.5px dashed var(--border2);border-radius:var(--radius)">Nenhum lançamento</div>';
}

function mcard(l,v,s,cls) {
  return '<div class="mcard"><div class="ml">'+l+'</div><div class="mv '+(cls||'')+'">'+v+'</div>'+(s?'<div class="ms">'+s+'</div>':'')+'</div>';
}
function cpill(l,v,cls) {
  return '<div class="calc-pill"><div class="cp-label">'+l+'</div><div class="cp-val '+(cls||'')+'">'+v+'</div></div>';
}
function fi(label, id, val, type, cb, hint) {
  return '<div class="field"><label>'+label+'</label>'+(hint?'<span class="hint">'+hint+'</span>':'')+'<input type="'+type+'" id="'+id+'" value="'+esc(val||'')+'" oninput="'+cb+'" placeholder="0"></div>';
}
function assetRowHtml(iconClass, iconEmoji, label, inputId, url, cb) {
  var u=(url||'').trim();
  var linkHtml = u
    ? '<a class="asset-btn active" href="'+esc(u)+'" target="_blank" rel="noopener">Abrir ↗</a>'
    : '<span class="asset-btn empty">—</span>';
  return '<div class="asset-row"><div class="asset-icon '+iconClass+'">'+iconEmoji+'</div><span class="ar-label">'+label+'</span><input type="text" id="'+inputId+'" value="'+esc(u)+'" placeholder="Cole o link..." oninput="'+cb+'"><span id="'+inputId+'_link">'+linkHtml+'</span></div>';
}

// ── PERPÉTUO ──
function renderPerp() {
  var el = document.getElementById('perp-list');
  if (!S.perp.length) {
    el.innerHTML = '<div class="empty-state" onclick="openModal(\'perp\')"><div class="es-icon">♾️</div><h3>Nenhum produto perpétuo ainda</h3><p>Produtos em funil contínuo geram receita todos os meses. Clique para adicionar o primeiro.</p><button class="es-cta">+ Novo produto</button></div>';
    return;
  }
  el.innerHTML = S.perp.map((p,i) => perpItem(p,i)).join('');
}

function perpItem(p, i) {
  var c = calcPerp(p), pfx = 'pp_'+i;
  var lucroClass = c.lucro>=0 ? 'green' : 'red';
  return `<div class="product-item" id="pi_${i}">
    <div class="pi-head" onclick="toggleItem('pi_${i}')">
      <div class="pi-head-left">
        <div class="pi-index">${i+1}</div>
        <div>
          <div class="pi-name">${esc(p.nome)}</div>
          <div class="pi-ticket">Ticket: ${fmt(p.ticket)} · Fat: ${fmt(c.fat)}/mês</div>
        </div>
      </div>
      <div class="pi-head-right">
        <span class="badge ${lucroClass}">${c.lucro>=0?'Lucrativo':'Atenção'}</span>
        <button class="btn-icon" onclick="event.stopPropagation();delItem('perp',${i})" title="Remover">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
        <span class="pi-chevron">⌄</span>
      </div>
    </div>
    <div class="pi-body">
      <div class="section-label">Dados de entrada</div>
      <div class="help-chip">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
        Preencha os campos abaixo — o sistema calcula o restante automaticamente
      </div>
      <div class="field-grid four">
        ${fi('Cliques / mês', pfx+'_cliques', p.cliques, 'number', 'updatePerp('+i+')', 'Visitas na página de vendas')}
        ${fi('Investimento (R$)', pfx+'_inv', p.investimento, 'number', 'updatePerp('+i+')', 'Gasto mensal em tráfego')}
        ${fi('Ticket (R$)', pfx+'_ticket', p.ticket, 'number', 'updatePerp('+i+')', 'Preço do produto')}
        ${fi('Vendas / mês', pfx+'_vendas', p.vendas, 'number', 'updatePerp('+i+')', 'Nº de vendas realizadas')}
      </div>
      <div class="section-label">Resultados calculados</div>
      <div class="calc-grid">
        ${cpill('CPC', fmt(c.cpc), '')}
        ${cpill('Taxa de conversão', fmtPct(c.taxa), '')}
        ${cpill('CPA / CAC', fmt(c.cpa), '')}
        ${cpill('ROAS', fmtX(c.roas), c.roas>=2?'green':c.roas<1?'red':'')}
        ${cpill('Faturamento / mês', fmt(c.fat), 'purple')}
        ${cpill('Lucro / mês', fmt(c.lucro), c.lucro>=0?'green':'red')}
        ${cpill('Margem', fmtPct(c.margem), c.margem>=0?'green':'red')}
      </div>
      <div class="assets-block">
        <div class="section-label">Ativos do projeto</div>
        ${assetRowHtml('vsl','🎬','Vídeo de vendas (VSL)', pfx+'_vsl', p.assets&&p.assets.vsl, 'updatePerpAssets('+i+')')}
        ${assetRowHtml('cap','📄','Página de captura', pfx+'_cap', p.assets&&p.assets.captura, 'updatePerpAssets('+i+')')}
        ${assetRowHtml('cri','🎨','Criativos / pasta', pfx+'_cri', p.assets&&p.assets.criativos, 'updatePerpAssets('+i+')')}
      </div>
    </div>
  </div>`;
}

function toggleItem(id) {
  var el = document.getElementById(id);
  if (el) el.classList.toggle('open');
}

function updatePerp(i) {
  var pfx = 'pp_'+i;
  S.perp[i].cliques      = +document.getElementById(pfx+'_cliques').value || 0;
  S.perp[i].investimento = +document.getElementById(pfx+'_inv').value || 0;
  S.perp[i].ticket       = +document.getElementById(pfx+'_ticket').value || 0;
  S.perp[i].vendas       = +document.getElementById(pfx+'_vendas').value || 0;
  save();
  // update just the header and calc results without closing
  var c = calcPerp(S.perp[i]);
  var head = document.querySelector('#pi_'+i+' .pi-ticket');
  if (head) head.textContent = 'Ticket: '+fmt(S.perp[i].ticket)+' · Fat: '+fmt(c.fat)+'/mês';
  var badge = document.querySelector('#pi_'+i+' .pi-head .badge');
  if (badge) { badge.className = 'badge '+(c.lucro>=0?'green':'red'); badge.textContent = c.lucro>=0?'Lucrativo':'Atenção'; }
  // re-render calc pills
  var cg = document.querySelector('#pi_'+i+' .calc-grid');
  if (cg) cg.innerHTML =
    cpill('CPC',fmt(c.cpc),'')+cpill('Taxa de conversão',fmtPct(c.taxa),'')+cpill('CPA / CAC',fmt(c.cpa),'')+
    cpill('ROAS',fmtX(c.roas),c.roas>=2?'green':c.roas<1?'red':'')+
    cpill('Faturamento / mês',fmt(c.fat),'purple')+
    cpill('Lucro / mês',fmt(c.lucro),c.lucro>=0?'green':'red')+
    cpill('Margem',fmtPct(c.margem),c.margem>=0?'green':'red');
}

function updatePerpAssets(i) {
  var pfx = 'pp_'+i;
  if (!S.perp[i].assets) S.perp[i].assets = {};
  var fields = [{k:'vsl',id:pfx+'_vsl'},{k:'captura',id:pfx+'_cap'},{k:'criativos',id:pfx+'_cri'}];
  fields.forEach(f => {
    var val = document.getElementById(f.id).value;
    S.perp[i].assets[f.k] = val;
    var linkEl = document.getElementById(f.id+'_link');
    if (linkEl) linkEl.innerHTML = val.trim()
      ? '<a class="asset-btn active" href="'+esc(val)+'" target="_blank" rel="noopener">Abrir ↗</a>'
      : '<span class="asset-btn empty">—</span>';
  });
  save();
}

function delItem(type, i) {
  if (!confirm('Remover este item?')) return;
  if (type === 'perp') { S.perp.splice(i,1); save(); renderPerp(); }
  else { S.lanc.splice(i,1); save(); renderLanc(); }
}

// ── MODAL (add) ──
function openModal(type) {
  var areaId = type === 'perp' ? 'perp-modal-area' : 'lanc-modal-area';
  var isPerp = type === 'perp';
  document.getElementById(areaId).innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal('${type}')">
      <div class="modal">
        <h3>${isPerp ? 'Novo produto perpétuo' : 'Novo lançamento'}</h3>
        <p class="modal-sub">${isPerp ? 'Produtos em funil contínuo geram receita mês a mês.' : 'Lançamentos têm data, fases e janela de vendas definida.'}</p>
        <div class="field-grid">
          <div class="field"><label>Nome ${isPerp?'do produto':'do lançamento'}</label><input type="text" id="mn_nome" placeholder="${isPerp?'Ex: Curso de Tráfego Pago':'Ex: Lançamento Abr/2026'}" autofocus></div>
          <div class="field"><label>Ticket (R$)</label><input type="number" id="mn_ticket" placeholder="${isPerp?'497':'997'}"></div>
        </div>
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeModal('${type}')">Cancelar</button>
          <button class="btn-primary" onclick="saveNew('${type}')">Criar ${isPerp?'produto':'lançamento'}</button>
        </div>
      </div>
    </div>`;
  setTimeout(() => { var el = document.getElementById('mn_nome'); if(el) el.focus(); }, 50);
}

function saveNew(type) {
  var nome = (document.getElementById('mn_nome').value || '').trim();
  var ticket = +document.getElementById('mn_ticket').value || 0;
  if (!nome) { document.getElementById('mn_nome').style.borderColor='var(--red)'; return; }
  if (type === 'perp') {
    S.perp.push({ nome, ticket, cliques:0, investimento:0, vendas:0, assets:{vsl:'',captura:'',criativos:''} });
  } else {
    S.lanc.push({ nome, ticket, inscritos:0, investimento:0, vendas:0, cpl1:0, cpl2:0, cpl3:0, assets:{vsl:'',captura:'',criativos:''} });
  }
  save(); closeModal(type);
  if (type === 'perp') renderPerp(); else renderLanc();
  // auto-open the new item
  setTimeout(() => {
    var idx = type==='perp' ? S.perp.length-1 : S.lanc.length-1;
    var el = document.getElementById((type==='perp'?'pi':'li')+'_'+idx);
    if (el) el.classList.add('open');
  }, 100);
}

function closeModal(type) {
  var areaId = type === 'perp' ? 'perp-modal-area' : type === 'lanc' ? 'lanc-modal-area' : 'plan-modal-area';
  document.getElementById(areaId).innerHTML = '';
}

// ── LANÇAMENTO ──
function renderLanc() {
  var el = document.getElementById('lanc-list');
  if (!S.lanc.length) {
    el.innerHTML = '<div class="empty-state" onclick="openModal(\'lanc\')"><div class="es-icon">⚡</div><h3>Nenhum lançamento ainda</h3><p>Lançamentos têm captação, CPLs e janela de vendas. Clique para registrar o primeiro.</p><button class="es-cta">+ Novo lançamento</button></div>';
    return;
  }
  el.innerHTML = S.lanc.map((l,i) => lancItem(l,i)).join('');
}

function lancItem(l, i) {
  var c = calcLanc(l), pfx = 'lp_'+i;
  return `<div class="product-item" id="li_${i}">
    <div class="pi-head" onclick="toggleItem('li_${i}')">
      <div class="pi-head-left">
        <div class="pi-index" style="background:var(--purple-light);color:var(--purple-dark)">${i+1}</div>
        <div>
          <div class="pi-name">${esc(l.nome)}</div>
          <div class="pi-ticket">Ticket: ${fmt(l.ticket)} · ${l.inscritos||0} inscritos · ${l.vendas||0} vendas</div>
        </div>
      </div>
      <div class="pi-head-right">
        <span class="badge ${c.lucro>=0?'green':'red'}">${c.lucro>=0?'Lucrativo':'Prejuízo'}</span>
        <button class="btn-icon" onclick="event.stopPropagation();delItem('lanc',${i})" title="Remover">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
        <span class="pi-chevron">⌄</span>
      </div>
    </div>
    <div class="pi-body">
      <div class="section-label">Captação</div>
      <div class="help-chip">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
        Preencha os dados de cada fase — o sistema calcula CPL, CPA, ROAS e lucro
      </div>
      <div class="field-grid three">
        ${fi('Inscritos na lista', pfx+'_ins', l.inscritos, 'number', 'updateLanc('+i+')', 'Total de leads captados')}
        ${fi('Investimento total (R$)', pfx+'_inv', l.investimento, 'number', 'updateLanc('+i+')', 'Gasto total no lançamento')}
        ${fi('Ticket do produto (R$)', pfx+'_ticket', l.ticket, 'number', 'updateLanc('+i+')', 'Preço de venda')}
      </div>
      <div class="section-label">CPLs — espectadores por aula</div>
      <div class="field-grid three">
        ${fi('CPL 1', pfx+'_cpl1', l.cpl1, 'number', 'updateLanc('+i+')', 'Espectadores da aula 1')}
        ${fi('CPL 2', pfx+'_cpl2', l.cpl2, 'number', 'updateLanc('+i+')', 'Espectadores da aula 2')}
        ${fi('CPL 3', pfx+'_cpl3', l.cpl3, 'number', 'updateLanc('+i+')', 'Espectadores da aula 3')}
      </div>
      <div class="section-label">Vendas</div>
      <div class="field-grid">
        ${fi('Vendas realizadas', pfx+'_vendas', l.vendas, 'number', 'updateLanc('+i+')', 'Nº de vendas no carrinho aberto')}
      </div>
      <div class="section-label">Resultados calculados</div>
      <div class="calc-grid" id="lc_${i}">
        ${lcPills(c)}
      </div>
      <div class="assets-block">
        <div class="section-label">Ativos do projeto</div>
        ${assetRowHtml('vsl','🎬','Vídeo de vendas (VSL)', pfx+'_vsl', l.assets&&l.assets.vsl, 'updateLancAssets('+i+')')}
        ${assetRowHtml('cap','📄','Página de captura', pfx+'_cap', l.assets&&l.assets.captura, 'updateLancAssets('+i+')')}
        ${assetRowHtml('cri','🎨','Criativos / pasta', pfx+'_cri', l.assets&&l.assets.criativos, 'updateLancAssets('+i+')')}
      </div>
    </div>
  </div>`;
}

function lcPills(c) {
  return cpill('CPL (custo/lead)',fmt(c.cpl),'')+cpill('CPA / CAC',fmt(c.cpa),'')+cpill('ROAS',fmtX(c.roas),c.roas>=2?'green':c.roas<1?'red':'')+cpill('Faturamento',fmt(c.fat),'purple')+cpill('Lucro',fmt(c.lucro),c.lucro>=0?'green':'red');
}

function updateLanc(i) {
  var pfx = 'lp_'+i;
  S.lanc[i].inscritos    = +document.getElementById(pfx+'_ins').value||0;
  S.lanc[i].investimento = +document.getElementById(pfx+'_inv').value||0;
  S.lanc[i].ticket       = +document.getElementById(pfx+'_ticket').value||0;
  S.lanc[i].cpl1         = +document.getElementById(pfx+'_cpl1').value||0;
  S.lanc[i].cpl2         = +document.getElementById(pfx+'_cpl2').value||0;
  S.lanc[i].cpl3         = +document.getElementById(pfx+'_cpl3').value||0;
  S.lanc[i].vendas       = +document.getElementById(pfx+'_vendas').value||0;
  save();
  var c = calcLanc(S.lanc[i]);
  var cg = document.getElementById('lc_'+i);
  if (cg) cg.innerHTML = lcPills(c);
  var badge = document.querySelector('#li_'+i+' .pi-head .badge');
  if (badge) { badge.className='badge '+(c.lucro>=0?'green':'red'); badge.textContent=c.lucro>=0?'Lucrativo':'Prejuízo'; }
  var sub = document.querySelector('#li_'+i+' .pi-ticket');
  if (sub) sub.textContent = 'Ticket: '+fmt(S.lanc[i].ticket)+' · '+S.lanc[i].inscritos+' inscritos · '+S.lanc[i].vendas+' vendas';
}

function updateLancAssets(i) {
  var pfx = 'lp_'+i;
  if (!S.lanc[i].assets) S.lanc[i].assets = {};
  [{k:'vsl',id:pfx+'_vsl'},{k:'captura',id:pfx+'_cap'},{k:'criativos',id:pfx+'_cri'}].forEach(f => {
    var val = document.getElementById(f.id).value;
    S.lanc[i].assets[f.k] = val;
    var linkEl = document.getElementById(f.id+'_link');
    if (linkEl) linkEl.innerHTML = val.trim()
      ? '<a class="asset-btn active" href="'+esc(val)+'" target="_blank" rel="noopener">Abrir ↗</a>'
      : '<span class="asset-btn empty">—</span>';
  });
  save();
}

// ── FINANCEIRO ──
function changeYear(d) {
  currentYear += d;
  document.getElementById('year-display').textContent = currentYear;
  renderFin();
}

function renderFin() {
  var meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  var el = document.getElementById('fin-content');

  if (!S.perp.length && !S.lanc.length) {
    el.innerHTML = '<div class="empty-state"><div class="es-icon">💰</div><h3>Sem dados para projetar</h3><p>Adicione produtos em Perpétuo ou Lançamento. A projeção financeira é gerada automaticamente.</p></div>';
    return;
  }

  var pFat=0, pLucro=0, pInv=0;
  S.perp.forEach(p => { var c=calcPerp(p); pFat+=c.fat; pLucro+=c.lucro; pInv+=+p.investimento||0; });
  var lFat=0, lLucro=0;
  S.lanc.forEach(l => { var c=calcLanc(l); lFat+=c.fat; lLucro+=c.lucro; });

  var rows = meses.map(m => {
    var fat=pFat+lFat/12, lucro=pLucro+lLucro/12, inv=pInv;
    return { m, fat, lucro, inv, margem: fat>0?lucro/fat:0 };
  });
  var tFat=rows.reduce((a,r)=>a+r.fat,0), tLucro=rows.reduce((a,r)=>a+r.lucro,0), tInv=rows.reduce((a,r)=>a+r.inv,0), tMarg=tFat>0?tLucro/tFat:0;
  var maxFat = Math.max(...rows.map(r=>r.fat),1);

  el.innerHTML =
    '<div class="metric-grid">'+
    mcard('Faturamento '+currentYear, fmt(tFat), 'projetado', 'purple')+
    mcard('Lucro '+currentYear, fmt(tLucro), 'após investimento', tLucro>=0?'green':'red')+
    mcard('Investimento '+currentYear, fmt(tInv), 'em tráfego', '')+
    mcard('Margem média', fmtPct(tMarg), 'anual', tMarg>=0?'green':'red')+
    '</div>'+
    '<div class="card"><div class="card-head"><h3>Faturamento mensal — '+currentYear+'</h3></div><div class="card-body">'+
    '<div class="bar-chart-wrap">'+rows.map(r=>'<div class="bar" style="height:'+Math.round((r.fat/maxFat)*76)+'px;background:'+(r.lucro>=0?'var(--green)':'var(--red)')+'"></div>').join('')+'</div>'+
    '<div class="bar-labels">'+rows.map(r=>'<span>'+r.m+'</span>').join('')+'</div>'+
    '</div></div>'+
    '<div class="card"><div class="card-head"><h3>Projeção mês a mês</h3></div><div class="card-body"><div class="proj-wrap">'+
    '<table class="proj-table"><thead><tr><th>Mês</th><th>Faturamento</th><th>Investimento</th><th>Lucro</th><th>Margem</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><td>'+r.m+' / '+currentYear+'</td><td>'+fmt(r.fat)+'</td><td>'+fmt(r.inv)+'</td><td class="'+(r.lucro>=0?'pos':'neg')+'">'+fmt(r.lucro)+'</td><td class="'+(r.margem>=0?'pos':'neg')+'">'+fmtPct(r.margem)+'</td></tr>').join('')+
    '<tr class="total-row"><td>Total '+currentYear+'</td><td>'+fmt(tFat)+'</td><td>'+fmt(tInv)+'</td><td class="'+(tLucro>=0?'pos':'neg')+'">'+fmt(tLucro)+'</td><td class="'+(tMarg>=0?'pos':'neg')+'">'+fmtPct(tMarg)+'</td></tr>'+
    '</tbody></table></div></div></div>';
}

// ── PLANEJAMENTO ──
var MESES_FULL = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
var MESES_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
var EVENT_TYPES = [
  { key:'launch',  label:'Lançamento',       cls:'ep-launch',   color:'var(--purple)', dotColor:'#7C3AED' },
  { key:'perpetuo',label:'Pico de perpétuo', cls:'ep-perpetuo', color:'var(--green)',  dotColor:'#059669' },
  { key:'special', label:'Data especial',    cls:'ep-special',  color:'var(--amber)',  dotColor:'#D97706' },
  { key:'product', label:'Novo produto',     cls:'ep-product',  color:'var(--blue)',   dotColor:'#2563EB' }
];

var SPECIAL_DATES = {
  '10': [{ type:'special', name:'Black Friday', fixed:true }],
  '11': [{ type:'special', name:'Natal / Fim de ano', fixed:true }]
};

function planKey(year) { return 'y'+year; }
function getPlanEvents(year, month) {
  var k = planKey(year);
  if (!S.plan[k]) S.plan[k] = {};
  if (!S.plan[k][month]) {
    S.plan[k][month] = (SPECIAL_DATES[month] || []).map(e => ({...e}));
  }
  return S.plan[k][month];
}

function renderPlan() {
  var grid = document.getElementById('plan-grid');
  grid.innerHTML = MESES_FULL.map((m, idx) => {
    var mi = String(idx).padStart(2,'0');
    var events = getPlanEvents(currentYear, mi);
    var pills = events.map((ev, ei) => {
      var t = EVENT_TYPES.find(x => x.key === ev.type) || EVENT_TYPES[0];
      return `<div class="event-pill ${t.cls}"><div class="ep-dot"></div><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(ev.name)}</span>${!ev.fixed?'<span class="ep-del" onclick="delPlanEvent('+currentYear+',\''+mi+'\','+ei+')">×</span>':''}</div>`;
    }).join('');
    return `<div class="month-card">
      <div class="mc-name">
        ${MESES_SHORT[idx]}
        <button class="mc-add" onclick="openAddEvent(${currentYear},'${mi}','${m}')">+</button>
      </div>
      <div id="month_${mi}">${pills}</div>
    </div>`;
  }).join('');
}

function openAddEvent(year, month, monthName) {
  var typeButtons = EVENT_TYPES.map(t =>
    `<button class="event-type-btn" onclick="selectEventType('${t.key}')" id="etb_${t.key}">
      <div class="ep-dot" style="background:${t.dotColor}"></div>${t.label}
    </button>`
  ).join('');
  document.getElementById('plan-modal-area').innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)closeModal('plan')">
      <div class="modal">
        <h3>Novo evento — ${monthName}</h3>
        <p class="modal-sub">O que acontece neste mês?</p>
        <div class="event-type-grid">${typeButtons}</div>
        <div class="field"><label>Descrição</label><input type="text" id="ev_name" placeholder="Ex: Lançamento Método X, Black Friday..."></div>
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeModal('plan')">Cancelar</button>
          <button class="btn-primary" onclick="savePlanEvent(${year},'${month}')">Adicionar</button>
        </div>
      </div>
    </div>`;
  window._selectedEventType = 'launch';
  document.getElementById('etb_launch').classList.add('selected');
  setTimeout(() => { var el = document.getElementById('ev_name'); if(el) el.focus(); }, 50);
}

function selectEventType(key) {
  window._selectedEventType = key;
  document.querySelectorAll('.event-type-btn').forEach(b => b.classList.remove('selected'));
  var el = document.getElementById('etb_'+key);
  if (el) el.classList.add('selected');
}

function savePlanEvent(year, month) {
  var name = (document.getElementById('ev_name').value || '').trim();
  if (!name) { document.getElementById('ev_name').style.borderColor='var(--red)'; return; }
  var k = planKey(year);
  if (!S.plan[k]) S.plan[k] = {};
  if (!S.plan[k][month]) S.plan[k][month] = (SPECIAL_DATES[month]||[]).map(e=>({...e}));
  S.plan[k][month].push({ type: window._selectedEventType || 'launch', name });
  save(); closeModal('plan'); renderPlan();
}

function delPlanEvent(year, month, idx) {
  var k = planKey(year);
  if (S.plan[k] && S.plan[k][month]) {
    S.plan[k][month].splice(idx, 1);
    save(); renderPlan();
  }
}

// ── INIT ──
renderDash();
