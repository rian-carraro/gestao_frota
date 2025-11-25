  // --- Modal de detalhes do usuário ---
// ...existing code...
(function(){
  window.showUserDetails = async function(user){
    const old=document.querySelector('.modal.user-details'); if(old) old.remove();
    const modal=document.createElement('div'); modal.className='modal user-details';
    modal.innerHTML = `<div class="modal-content" style="max-width:760px;width:95%">
      <h3 style="margin-top:0">${escapeHtml(user.name||'')}</h3>
      <div class="details-grid">
        <div class="details-section"><h3>Dados</h3>
          <div class="details-row"><span>Telefone</span><strong>${escapeHtml(user.phone||'-')}</strong></div>
          <div class="details-row"><span>CPF</span><strong>${escapeHtml(user.cpf||'-')}</strong></div>
          <div class="details-row"><span>Número da carta</span><strong>${escapeHtml(user.carta||'-')}</strong></div>
          <div class="details-row"><span>Data de nascimento</span><strong>${user.nasc?new Date(user.nasc).toLocaleDateString():'-'}</strong></div>
          <div class="details-row"><span>Expedição da carta</span><strong>${user.expedicao?new Date(user.expedicao).toLocaleDateString():'-'}</strong></div>
          <div class="details-row"><span>Vencimento da carta</span><strong>${user.vencimento?new Date(user.vencimento).toLocaleDateString():'-'}</strong></div>
          <div class="details-row"><span>Setor</span><strong>${escapeHtml(user.setor||'-')}</strong></div>
        </div>
        <div class="details-section"><h3>Foto do Usuário</h3>${ user.fotoUser? `<img src="${user.fotoUser}" style="width:100%;border-radius:12px;object-fit:cover;max-height:220px">` : '<span class="small">Sem foto</span>'}</div>
        <div class="details-section"><h3>Foto da carta</h3>${ user.fotoCarta? `<img src="${user.fotoCarta}" style="width:100%;border-radius:12px;object-fit:cover;max-height:220px">` : '<span class="small">Sem foto</span>'}</div>
        <div class="details-section"><h3>Vínculo a veículo</h3><span>${user.veiculoId?escapeHtml(user.veiculoId):'Nenhum'}</span></div>
      </div>
      <div class="actions" style="margin-top:12px">
        <button id="edit-user" class="btn">Editar</button>
        <button id="close-user" class="btn btn-danger">Fechar</button>
      </div>
    </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#close-user').onclick=()=>modal.remove();
    modal.querySelector('#edit-user').onclick=()=>{
      modal.remove();
      renderAddUser(document.getElementById('main'), user);
    };
  }
})();
// app.js - limpeza e reconstrução
(async function(){
  // espera inicialização do DB
  await new Promise(res=>{ if(window.FleetDB) return res(); const i=setInterval(()=>{ if(window.FleetDB){ clearInterval(i); res(); } },100); });

  const state = { user:null };

  // ---- Autenticação ----
  document.getElementById('login-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const u = document.getElementById('login-username').value.trim();
    const p = document.getElementById('login-password').value;
    const user = await FleetDB.getByIndex('users','username',u);
    if(user && user.password===p){
      state.user=user; closeLogin(); renderUserArea();
      // Se o usuário tem permissões, entra direto na primeira tela permitida
      if(Array.isArray(user.permissions) && user.permissions.length > 0){
        navigate(user.permissions[0]);
      }else if(user.role==='employee'){
        navigate('checklist');
      }else{
        navigate('dashboard');
      }
    } else {
      showToast('Credenciais inválidas',3000);
    }
  });
  function showLogin(){ document.getElementById('login-modal').classList.remove('hidden'); }
  function closeLogin(){ document.getElementById('login-modal').classList.add('hidden'); }
  function renderUserArea(){
    const ua=document.getElementById('user-area');
    ua.innerHTML = state.user ? `${escapeHtml(state.user.name||state.user.username)} <button id="logout" class="btn" style="margin-left:8px">Sair</button>` : '';
    const lg=ua.querySelector('#logout');
    if(lg) lg.onclick=()=>{ state.user=null; showLogin(); renderUserArea(); };
    // Atualizar notificações
    checkRevisionNotifications();
  }
  
  // Função para verificar revisões próximas
  async function checkRevisionNotifications(){
    if(!state.user) return;
    const vehicles = await FleetDB.getAll('vehicles');
    const today = new Date();
    const pendingRevisions = vehicles.filter(v => {
      if(!v.nextRevision || v.revisionDone) return false;
      const nextDate = new Date(v.nextRevision);
      const daysUntil = Math.ceil((nextDate - today) / (1000 * 60 * 60 * 24));
      return daysUntil <= 7 && daysUntil >= 0; // 7 dias ou menos
    });
    
    const overdueRevisions = vehicles.filter(v => {
      if(!v.nextRevision || v.revisionDone) return false;
      const nextDate = new Date(v.nextRevision);
      return nextDate < today;
    });
    
    const totalPending = pendingRevisions.length + overdueRevisions.length;
    const badge = document.getElementById('notifications-badge');
    
    if(totalPending > 0){
      badge.textContent = totalPending;
      badge.style.display = 'flex';
      badge.onclick = () => showNotificationsModal(pendingRevisions, overdueRevisions);
    } else {
      badge.style.display = 'none';
    }
  }
  
  function showNotificationsModal(pending, overdue){
    const modal = document.createElement('div');
    modal.className = 'modal notifications-modal';
    let content = '<h3>🔔 Notificações de Revisões</h3>';
    
    if(overdue.length > 0){
      content += '<div style="margin-bottom:20px"><h4 style="color:#e74c3c;margin:8px 0">⚠️ Revisões Vencidas</h4>';
      overdue.forEach(v => {
        const daysOverdue = Math.ceil((new Date() - new Date(v.nextRevision)) / (1000 * 60 * 60 * 24));
        content += `<div class="notification-item notification-overdue">
          <div style="font-weight:700">${escapeHtml(v.brand)} ${escapeHtml(v.model)} - ${escapeHtml(v.plate)}</div>
          <div class="small">Vencida há <b>${daysOverdue} dia(s)</b> • Data: ${new Date(v.nextRevision).toLocaleDateString()}</div>
        </div>`;
      });
      content += '</div>';
    }
    
    if(pending.length > 0){
      content += '<div><h4 style="color:#e67e22;margin:8px 0">⏰ Revisões Próximas (7 dias)</h4>';
      pending.forEach(v => {
        const daysUntil = Math.ceil((new Date(v.nextRevision) - new Date()) / (1000 * 60 * 60 * 24));
        content += `<div class="notification-item notification-pending">
          <div style="font-weight:700">${escapeHtml(v.brand)} ${escapeHtml(v.model)} - ${escapeHtml(v.plate)}</div>
          <div class="small">Vence em <b>${daysUntil} dia(s)</b> • Data: ${new Date(v.nextRevision).toLocaleDateString()}</div>
        </div>`;
      });
      content += '</div>';
    }
    
    modal.innerHTML = `<div class="modal-content" style="max-width:600px;width:95%;max-height:80vh;overflow-y:auto">
      ${content}
      <div class="actions" style="margin-top:16px"><button class="btn" id="close-notif">Fechar</button></div>
    </div>`;
    
    document.body.appendChild(modal);
    modal.querySelector('#close-notif').onclick = () => modal.remove();
  }
  
  showLogin();

  // ---- Tema claro/escuro ----
  function applyTheme(t){
    if(t==='dark'){ document.body.classList.add('dark'); } else { document.body.classList.remove('dark'); }
    localStorage.setItem('theme', t);
    // Atualiza estado visual dos botões
    const btnLight=document.getElementById('theme-light');
    const btnDark=document.getElementById('theme-dark');
    if(btnLight&&btnDark){
      btnLight.classList.toggle('active', t==='light');
      btnDark.classList.toggle('active', t==='dark');
    }
    // Dispara evento para componentes ouvirem
    document.dispatchEvent(new CustomEvent('themechange',{detail:{theme:t}}));
  }
  const savedTheme = localStorage.getItem('theme') || 'light';
  applyTheme(savedTheme);
  function updateToggleIcons(theme){
    document.querySelectorAll('.theme-toggle-btn').forEach(btn=>{
      btn.textContent = theme==='dark' ? '☀' : '🌙';
      btn.classList.toggle('active', true); // mantém estilo ativo sempre
    });
  }
  updateToggleIcons(savedTheme);
  document.querySelectorAll('.theme-toggle-btn').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const newTheme = document.body.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(newTheme);
      updateToggleIcons(newTheme);
    });
  });
  document.addEventListener('themechange', e=>updateToggleIcons(e.detail.theme));

  // ---- Geração de Dados Automáticos ----
  async function generateSeedData(){
    if(!confirm('Deseja gerar dados de exemplo automaticamente?\n\nIsso criará:\n- 5 veículos\n- 5 usuários\n- 10 checklists\n- Logs de auditoria\n\n⚠️ Os dados serão adicionados aos existentes.')){
      return;
    }
    
    try{
      showToast('Gerando dados... Por favor aguarde.');
      
      // Gerar veículos variados
      const vehicles = [
        {brand:'Volvo', model:'FH 540', motorization:'13L D13K 540cv', plate:'ABC-1234', year:2020, km:45000, type:'caminhão', color:'Branco', renavam:'12345678901', chassi:'9BW3B81VXLT123456', lastRevision:'2025-06-15', nextRevision:'2025-12-15', revisionDone:false, image:null},
        {brand:'Ford', model:'Ka Sedan', motorization:'1.0 Flex', plate:'XYZ-5678', year:2019, km:32000, type:'carro', color:'Prata', renavam:'23456789012', chassi:'9BFZE14K2KB987654', lastRevision:'2025-05-20', nextRevision:'2025-11-20', revisionDone:false, image:null},
        {brand:'Volkswagen', model:'Constellation', motorization:'9L 370cv', plate:'DEF-9012', year:2021, km:28000, type:'caminhão', color:'Azul', renavam:'34567890123', chassi:'9532682W0LR456789', lastRevision:'2025-08-10', nextRevision:'2026-02-10', revisionDone:true, revisionDoneDate:'2025-08-10', image:null},
        {brand:'Fiat', model:'Toro', motorization:'2.0 Diesel', plate:'GHI-3456', year:2022, km:15000, type:'carro', color:'Preto', renavam:'45678901234', chassi:'9BD27165LM0123456', lastRevision:'2025-07-01', nextRevision:'2026-01-01', revisionDone:true, revisionDoneDate:'2025-07-01', image:null},
        {brand:'Mercedes-Benz', model:'Sprinter', motorization:'2.2 CDI', plate:'JKL-7890', year:2018, km:87000, type:'van', color:'Branco', renavam:'56789012345', chassi:'8AC9036651A234567', lastRevision:'2025-04-15', nextRevision:'2025-10-15', revisionDone:false, image:null}
      ];
      
      const vehicleIds = [];
      for(const v of vehicles){
        v.createdBy = state.user?.username || 'admin';
        v.createdAt = Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000; // Últimos 30 dias
        const id = await FleetDB.add('vehicles', v);
        vehicleIds.push(id);
        await addAuditLog('create', 'vehicle', id, {plate: v.plate, brand: v.brand, model: v.model});
      }
      
      // Gerar usuários
      const users = [
        {name:'João Silva', phone:'(11) 98765-4321', cpf:'123.456.789-00', carta:'12345678900', nasc:'1985-03-15', expedicao:'2010-05-20', vencimento:'2030-05-20', setor:'Operacional', username:'joao.silva', password:'123456', role:'employee', permissions:['checklist'], veiculoId:vehicleIds[0]},
        {name:'Maria Santos', phone:'(11) 98765-4322', cpf:'234.567.890-11', carta:'23456789011', nasc:'1990-07-22', expedicao:'2015-08-10', vencimento:'2030-08-10', setor:'Logística', username:'maria.santos', password:'123456', role:'employee', permissions:['checklist'], veiculoId:vehicleIds[1]},
        {name:'Pedro Costa', phone:'(11) 98765-4323', cpf:'345.678.901-22', carta:'34567890122', nasc:'1988-11-05', expedicao:'2012-03-15', vencimento:'2027-03-15', setor:'Transporte', username:'pedro.costa', password:'123456', role:'employee', permissions:['checklist','vehicles'], veiculoId:vehicleIds[2]},
        {name:'Ana Paula', phone:'(11) 98765-4324', cpf:'456.789.012-33', carta:'45678901233', nasc:'1992-01-30', expedicao:'2016-09-20', vencimento:'2031-09-20', setor:'Manutenção', username:'ana.paula', password:'123456', role:'employee', permissions:['checklist','vehicles'], veiculoId:vehicleIds[3]},
        {name:'Carlos Oliveira', phone:'(11) 98765-4325', cpf:'567.890.123-44', carta:'56789012344', nasc:'1987-06-12', expedicao:'2011-11-05', vencimento:'2026-11-05', setor:'Administrativo', username:'carlos.oliveira', password:'123456', role:'employee', permissions:['dashboard','vehicles','users','checklist','vizualizador'], veiculoId:vehicleIds[4]}
      ];
      
      const userIds = [];
      for(const u of users){
        u.createdAt = Date.now() - Math.random() * 25 * 24 * 60 * 60 * 1000;
        try{
          const id = await FleetDB.add('users', u);
          userIds.push(id);
          await addAuditLog('create', 'user', id, {name: u.name, cpf: u.cpf, username: u.username});
        }catch(err){
          console.warn('Usuário já existe:', u.username);
        }
      }
      
      // Gerar checklists variados
      const checklistData = [
        {vehicleId:vehicleIds[0], km:45200, problems:['Pneu Traseiro Direito', 'Farol Dianteiro Esquerdo'], userId:userIds[0] || 1},
        {vehicleId:vehicleIds[0], km:45800, problems:[], userId:userIds[0] || 1},
        {vehicleId:vehicleIds[1], km:32150, problems:['Sensor de Ré'], userId:userIds[1] || 1},
        {vehicleId:vehicleIds[1], km:32500, problems:[], userId:userIds[1] || 1},
        {vehicleId:vehicleIds[2], km:28300, problems:[], userId:userIds[2] || 1},
        {vehicleId:vehicleIds[2], km:28700, problems:['Lanterna Traseira Direita'], userId:userIds[2] || 1},
        {vehicleId:vehicleIds[3], km:15200, problems:['Pneu Frente Esquerdo', 'Câmera de Ré'], userId:userIds[3] || 1},
        {vehicleId:vehicleIds[3], km:15600, problems:[], userId:userIds[3] || 1},
        {vehicleId:vehicleIds[4], km:87400, problems:['Rádio', 'Seta Traseira Esquerda'], userId:userIds[4] || 1},
        {vehicleId:vehicleIds[4], km:87800, problems:[], userId:userIds[4] || 1}
      ];
      
      const allItems = ['Pneu Frente Esquerdo','Pneu Frente Direito','Pneu Traseiro Esquerdo','Pneu Traseiro Direito','Farol Dianteiro Direito','Farol Dianteiro Esquerdo','Seta Dianteira Direita','Seta Dianteira Esquerda','Lanterna Traseira Esquerda','Lanterna Traseira Direita','Seta Traseira Direita','Seta Traseira Esquerda','Sensor de Ré','Câmera de Ré','Rádio'];
      
      for(const c of checklistData){
        const statuses = allItems.map(item => ({
          item,
          status: c.problems.includes(item) ? 'problem' : 'ok'
        }));
        
        const obj = {
          vehicleId: c.vehicleId,
          km: c.km,
          images: [],
          statuses,
          userId: c.userId,
          maintenanceDone: c.problems.length === 0,
          createdAt: Date.now() - Math.random() * 20 * 24 * 60 * 60 * 1000
        };
        
        const checkId = await FleetDB.add('checklists', obj);
        await addAuditLog('create', 'checklist', checkId, {vehicleId: c.vehicleId, km: c.km, problems: c.problems.length});
        
        // Atualizar KM do veículo
        const veh = await FleetDB.get('vehicles', c.vehicleId);
        if(veh && c.km > (veh.km || 0)){
          veh.km = c.km;
          await FleetDB.put('vehicles', veh);
        }
      }
      
      showToast('✅ Dados gerados com sucesso! ' + vehicleIds.length + ' veículos, ' + userIds.length + ' usuários e ' + checklistData.length + ' checklists criados.', 4000);
      
      // Atualizar notificações e recarregar página atual
      await checkRevisionNotifications();
      
      // Recarregar página atual se for veículos ou usuários
      const currentPage = Array.from(menu.querySelectorAll('button')).find(b => b.classList.contains('active'))?.dataset.page;
      if(currentPage && (currentPage === 'vehicles' || currentPage === 'users' || currentPage === 'dashboard' || currentPage === 'vizualizador')){
        navigate(currentPage);
      }
      
    }catch(err){
      showToast('❌ Erro ao gerar dados: ' + (err.message || err), 5000);
      console.error('Erro ao gerar dados:', err);
    }
  }

  // ---- Navegação ----
  const pages = { dashboard:renderDashboard, vehicles:renderVehicles, 'add-vehicle':renderAddVehicle, users:renderUsers, 'add-user':renderAddUser, checklist:renderChecklist, vizualizador:renderVizualizador, 'audit-trail':renderAuditTrail };
  const menu = document.getElementById('menu');
  menu.addEventListener('click', e=>{ if(e.target.matches('button')) navigate(e.target.dataset.page); });
  function navigate(page){
    if(!state.user){ showLogin(); return }
    // Se o usuário tem permissões, só pode acessar a primeira tela permitida
    if(Array.isArray(state.user.permissions) && state.user.permissions.length > 0){
      page = state.user.permissions[0];
    }else if(state.user.role==='employee'){
      page = 'checklist';
    }else if(!pages[page]){
      page = 'dashboard';
    }
    // Filtra menu conforme permissões do usuário
    if(Array.isArray(state.user.permissions)){
      Array.from(menu.querySelectorAll('button')).forEach(b=>{
        b.style.display = state.user.permissions.includes(b.dataset.page) ? 'inline-block' : 'none';
      });
    }else if(state.user.role==='employee'){
      Array.from(menu.querySelectorAll('button')).forEach(b=>{
        b.style.display = b.dataset.page==='checklist' ? 'inline-block':'none';
      });
    }else{
      Array.from(menu.querySelectorAll('button')).forEach(b=>b.style.display='inline-block');
    }
    Array.from(menu.querySelectorAll('button')).forEach(b=>b.classList.toggle('active',b.dataset.page===page));
    const main=document.getElementById('main');
    main.innerHTML='';
    pages[page](main);
  }

  // ---- Dashboard ----
  async function renderDashboard(root){
    const wrap=document.createElement('div');
    wrap.className='card';
    wrap.innerHTML='<h2>Dashboard</h2><p class="small">Resumo rápido.</p>';
    root.appendChild(wrap);
    const v=await FleetDB.getAll('vehicles');
    const u=await FleetDB.getAll('users');
    const stats=document.createElement('div');
    stats.className='card';
    stats.innerHTML=`<strong>Veículos:</strong> ${v.length}<br><strong>Usuários:</strong> ${u.length}`;
    root.appendChild(stats);
    // Acesso rápido: veículos com problemas
    const checklists = await FleetDB.getAll('checklists');
    const vehiclesWithProblems = v.filter(veh => {
      // pega todos os checklists com problema
      const checksWithProblem = checklists.filter(c => c.vehicleId == veh.id && Array.isArray(c.statuses) && c.statuses.some(s => s.status === 'problem'));
      if(checksWithProblem.length === 0) return false;
      // pega o último checklist com problema
      const last = checksWithProblem.sort((a,b)=>b.createdAt-a.createdAt)[0];
      // só mostra se o último checklist com problema NÃO foi resolvido
      return !(last.maintenanceDone);
    });
    const quickDiv = document.createElement('div');
    quickDiv.className = 'card';
    quickDiv.innerHTML = '<h3 style="margin-top:24px">Veículos com problemas</h3>';
    if(vehiclesWithProblems.length === 0){
      quickDiv.innerHTML += '<p class="small">Nenhum veículo com problema registrado.</p>';
    }else{
      quickDiv.innerHTML += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px;margin-top:16px">' + vehiclesWithProblems.map(veh => {
        const vincUser = u.find(user => user.veiculoId == veh.id);
        const lastChecklist = checklists.filter(c => c.vehicleId == veh.id && Array.isArray(c.statuses) && c.statuses.some(s => s.status === 'problem')).sort((a,b)=>b.createdAt-a.createdAt)[0];
        const problemItems = lastChecklist ? lastChecklist.statuses.filter(s => s.status === 'problem') : [];
        return `<div class='problem-vehicle-card' style='border:2px solid #e74c3c;background:#fff3f3;border-radius:12px;padding:16px;box-shadow:0 4px 12px rgba(231,76,60,.15);transition:all .3s ease'>
          <div style='display:flex;align-items:center;gap:8px;margin-bottom:12px'>
            <i class='fa fa-exclamation-triangle' style='color:#e74c3c;font-size:1.4em'></i>
            <div style='flex:1'>
              <div style='font-weight:700;font-size:1.1rem;color:#1a1a1a'>${escapeHtml(veh.brand||'')} ${escapeHtml(veh.model||'')}</div>
              <div style='font-size:0.9rem;color:#333'>Placa: <b style='color:#000'>${escapeHtml(veh.plate||'')}</b></div>
            </div>
          </div>
          <div style='background:#fff;border-radius:8px;padding:10px 12px;margin-bottom:10px'>
            <div style='font-size:0.9rem;margin-bottom:6px;color:#333'><span style='color:#555'>Vinculado a:</span> <b style='color:#000'>${vincUser ? escapeHtml(vincUser.name) : 'Nenhum'}</b></div>
            <div style='font-size:0.9rem;color:#333'><span style='color:#555'>Último registro:</span> <b style='color:#000'>${lastChecklist ? new Date(lastChecklist.createdAt).toLocaleDateString() : '-'}</b></div>
          </div>
          <div style='background:#ffe5e5;border-radius:8px;padding:10px 12px'>
            <div style='font-weight:600;margin-bottom:6px;color:#c0392b'>⚠️ Itens com problema:</div>
            <ul style='margin:0;padding-left:20px;font-size:0.9rem;color:#000'>
              ${problemItems.length > 0 ? problemItems.map(s => `<li style='margin-bottom:4px;color:#000'><b>${escapeHtml(s.item)}</b></li>`).join('') : '<li style="color:#666">Nenhum problema registrado</li>'}
            </ul>
          </div>
        </div>`;
      }).join('') + '</div>';
    }
    root.appendChild(quickDiv);

    // Gráfico de problemas por veículo
    const chartDiv = document.createElement('div');
    chartDiv.className = 'card';
  chartDiv.innerHTML = `<h3 style='margin-top:24px'>Gráfico de problemas por veículo</h3><div style='width:700px;max-width:100%;margin:auto'><canvas id='chart-problemas' width='700' height='400'></canvas></div><div id='chart-media' style='margin-top:12px'></div>`;
    root.appendChild(chartDiv);
    // Dados para o gráfico
    const problemCounts = v.map(veh => checklists.filter(c => c.vehicleId == veh.id && Array.isArray(c.statuses) && c.statuses.some(s => s.status === 'problem')).length);
    const chartData = {
      labels: v.map(veh => `${veh.brand||''} ${veh.model||''}`),
      values: problemCounts
    };
    renderProblemaChart('chart-problemas', chartData);
    // Média de problemas
    const totalProblems = problemCounts.reduce((a,b)=>a+b,0);
    const media = v.length ? (totalProblems/v.length).toFixed(2) : '0';
    document.getElementById('chart-media').innerHTML = `<b>Média de problemas por veículo:</b> ${media}`;
  }

  // ---- Lista de Veículos ----
  async function renderVehicles(root){
  const wrap=document.createElement('div'); wrap.className='card'; 
  wrap.innerHTML=`<h2>Veículos</h2>
    <div class="filters" style="margin-bottom:16px;display:flex;gap:8px;flex-wrap:wrap">
      <input type="text" id="search-vehicle" placeholder="Buscar por marca, modelo ou placa..." style="flex:1;min-width:250px">
      <select id="filter-type"><option value="">Todos os tipos</option><option value="carro">Carro</option><option value="caminhão">Caminhão</option><option value="trator">Trator</option><option value="van">Van</option><option value="ônibus">Ônibus</option></select>
      <select id="filter-status"><option value="">Todos status</option><option value="ok">Sem problemas</option><option value="problem">Com problemas</option></select>
      <button id="btn-search-vehicle" class="btn">Buscar</button>
      <button id="btn-clear-filters" class="btn" style="background:#888;color:#fff">Limpar</button>
      <button id="btn-export-vehicles-pdf" class="btn" style="background:linear-gradient(180deg,#ff6b6b,#e64545);color:#fff">Exportar PDF</button>
    </div>`;
  // Grid responsivo para os cards
  const list=document.createElement('div');
  list.className='vehicle-list vehicle-grid';
  wrap.appendChild(list);
  root.appendChild(wrap);
    async function load(){
      list.innerHTML = '<div class="small">Carregando...</div>';
      const searchTerm = document.getElementById('search-vehicle')?.value.toLowerCase() || '';
      const filterType = document.getElementById('filter-type')?.value || '';
      const filterStatus = document.getElementById('filter-status')?.value || '';
      
      // Se for admin, mostra todos os veículos
      if(state.user && state.user.role === 'admin'){
        let vehicles = await FleetDB.getAll('vehicles');
        
        // Aplicar filtros
        vehicles = vehicles.filter(v => {
          const matchSearch = !searchTerm || 
            (v.brand && v.brand.toLowerCase().includes(searchTerm)) ||
            (v.model && v.model.toLowerCase().includes(searchTerm)) ||
            (v.plate && v.plate.toLowerCase().includes(searchTerm));
          const matchType = !filterType || v.type === filterType;
          return matchSearch && matchType;
        });
        
        // Filtro de status (com/sem problemas)
        if(filterStatus){
          const checklists = await FleetDB.getAll('checklists');
          vehicles = vehicles.filter(v => {
            const vChecks = checklists.filter(c => c.vehicleId === v.id);
            if(vChecks.length === 0) return filterStatus === 'ok';
            vChecks.sort((a,b) => b.createdAt - a.createdAt);
            const last = vChecks[0];
            const hasProblems = last.statuses && last.statuses.some(s => s.status === 'problem');
            const hasPendingProblems = hasProblems && !last.maintenanceDone;
            return filterStatus === 'problem' ? hasPendingProblems : !hasPendingProblems;
          });
        }
        
        list.innerHTML = '';
        if(vehicles.length === 0){
          list.innerHTML = '<div class="card">Nenhum veículo encontrado com os filtros aplicados.</div>';
          return;
        }
        for(const v of vehicles){
          const el=document.createElement('div'); el.className='vehicle-card user-card';
          el.style.display = 'flex';
          el.style.flexDirection = 'column';
          el.style.alignItems = 'center';
          el.style.justifyContent = 'flex-start';
          el.style.background = '#f7f7f7';
          el.style.borderRadius = '10px';
          el.style.padding = '16px';
          el.style.margin = '0';
          el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)';
          el.style.minWidth = '220px';
          el.style.maxWidth = '260px';
          el.style.flex = '1 1 220px';
          el.style.position = 'relative';
          const thumb=document.createElement('div'); thumb.className='thumb'; thumb.innerHTML=`<img src="${v.image||'https://via.placeholder.com/180x120?text=Veículo'}" style="width:100%;max-width:180px;height:120px;object-fit:cover;border-radius:8px">`;
          el.appendChild(thumb);
          const info=document.createElement('div'); info.className='info';
          info.style.textAlign = 'center';
          info.innerHTML=`<h3 style="margin:8px 0 4px 0;font-size:1.1rem">${escapeHtml(v.brand||'')} ${escapeHtml(v.model||'')}</h3><div class="meta" style="font-size:.95rem;color:#555">${escapeHtml(v.type||'')} • Placa: ${escapeHtml(v.plate||'')}</div><div class="meta" style="font-size:.95rem;color:#555">km ${escapeHtml(String(v.km||'0'))} • ${escapeHtml(v.color||'')}</div>`;
          el.appendChild(info);
          const allChecks = await FleetDB.query('checklists', c=>c.vehicleId===v.id);
          let showAttention=false;
          if(allChecks.length){ allChecks.sort((a,b)=>b.createdAt-a.createdAt); const last=allChecks[0]; const hasProblems=last.statuses && last.statuses.some(s=>s.status==='problem'); if(hasProblems && !last.maintenanceDone){ showAttention=true; } }
          if(showAttention){ const ic=document.createElement('div'); ic.className='attention-icon'; ic.innerHTML='<i class="fa fa-exclamation-triangle" style="color:#d00;font-size:1.3em"></i>'; ic.style.position='absolute'; ic.style.top='10px'; ic.style.right='10px'; el.appendChild(ic); }
          const action=document.createElement('div'); action.className='action';
          action.style.marginTop = '10px';
          const more=document.createElement('button'); more.className='btn-ghost'; more.textContent='VER MAIS'; more.addEventListener('click',()=>showVehicleDetails(v));
          action.appendChild(more);
          el.appendChild(action);
          list.appendChild(el);
        }
        // Estilo grid responsivo
        list.style.display = 'grid';
        list.style.gridTemplateColumns = 'repeat(auto-fit, minmax(220px, 1fr))';
        list.style.gap = '18px 24px';
        list.style.marginTop = '18px';
        return;
      }
      // Funcionário: só mostra o veículo vinculado
      const userVehicleId = state.user && state.user.veiculoId ? parseInt(state.user.veiculoId) : null;
      if(!userVehicleId){
        list.innerHTML = '<div class="card">Nenhum veículo designado para você.</div>';
        return;
      }
      const v = await FleetDB.get('vehicles', userVehicleId);
      if(!v){
        list.innerHTML = '<div class="card">Veículo não encontrado.</div>';
        return;
      }
  const el=document.createElement('div'); el.className='vehicle-card user-card';
  el.style.display = 'flex';
  el.style.flexDirection = 'column';
  el.style.alignItems = 'center';
  el.style.justifyContent = 'flex-start';
  el.style.background = '#f7f7f7';
  el.style.borderRadius = '10px';
  el.style.padding = '16px';
  el.style.margin = '0';
  el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)';
  el.style.minWidth = '220px';
  el.style.maxWidth = '260px';
  el.style.flex = '1 1 220px';
  el.style.position = 'relative';
  const thumb=document.createElement('div'); thumb.className='thumb'; thumb.innerHTML=`<img src="${v.image||'https://via.placeholder.com/180x120?text=Veículo'}" style="width:100%;max-width:180px;height:120px;object-fit:cover;border-radius:8px">`;
  el.appendChild(thumb);
  const info=document.createElement('div'); info.className='info';
  info.style.textAlign = 'center';
  info.innerHTML=`<h3 style="margin:8px 0 4px 0;font-size:1.1rem">${escapeHtml(v.brand||'')} ${escapeHtml(v.model||'')}</h3><div class="meta" style="font-size:.95rem;color:#555">${escapeHtml(v.type||'')} • Placa: ${escapeHtml(v.plate||'')}</div><div class="meta" style="font-size:.95rem;color:#555">km ${escapeHtml(String(v.km||'0'))} • ${escapeHtml(v.color||'')}</div>`;
  el.appendChild(info);
  const allChecks = await FleetDB.query('checklists', c=>c.vehicleId===v.id);
  let showAttention=false;
  if(allChecks.length){ allChecks.sort((a,b)=>b.createdAt-a.createdAt); const last=allChecks[0]; const hasProblems=last.statuses && last.statuses.some(s=>s.status==='problem'); if(hasProblems && !last.maintenanceDone){ showAttention=true; } }
  if(showAttention){ const ic=document.createElement('div'); ic.className='attention-icon'; ic.innerHTML='<i class="fa fa-exclamation-triangle" style="color:#d00;font-size:1.3em"></i>'; ic.style.position='absolute'; ic.style.top='10px'; ic.style.right='10px'; el.appendChild(ic); }
  const action=document.createElement('div'); action.className='action';
  action.style.marginTop = '10px';
  const more=document.createElement('button'); more.className='btn-ghost'; more.textContent='VER MAIS'; more.addEventListener('click',()=>showVehicleDetails(v));
  action.appendChild(more);
  el.appendChild(action);
  list.appendChild(el);
    }
    
    // Event listeners para filtros
    const btnSearch = document.getElementById('btn-search-vehicle');
    const btnClear = document.getElementById('btn-clear-filters');
    const btnExportPDF = document.getElementById('btn-export-vehicles-pdf');
    if(btnSearch) btnSearch.onclick = load;
    if(btnClear) btnClear.onclick = () => {
      document.getElementById('search-vehicle').value = '';
      document.getElementById('filter-type').value = '';
      document.getElementById('filter-status').value = '';
      load();
    };
    if(btnExportPDF) btnExportPDF.onclick = exportVehiclesPDF;
    
    load();
  }

  // --- Modal de detalhes do veículo e checklists (restaurado) ---
  async function showVehicleDetails(vehicle){
    const old=document.querySelector('.modal.vehicle-details'); if(old) old.remove();
    const modal=document.createElement('div'); modal.className='modal vehicle-details';
    // --- Revisão ---
    const today = new Date();
    let revisionStatus = '';
    let revisionAlert = '';
    let lastRevision = vehicle.lastRevision || '';
    let nextRevision = vehicle.nextRevision || '';
    let revisionDone = vehicle.revisionDone || false;
    let revisionDoneDate = vehicle.revisionDoneDate || '';
    // status visual
    if(nextRevision){
      const nextDate = new Date(nextRevision);
      if(!revisionDone && nextDate < today){
        revisionAlert = `<div class='revision-alert' style='color:#e74c3c;font-weight:700;margin-bottom:8px'>⚠️ Revisão vencida em ${nextDate.toLocaleDateString()}</div>`;
      } else if(!revisionDone && (nextDate-today)/(1000*60*60*24)<7 && nextDate>today){
        revisionAlert = `<div class='revision-alert' style='color:#e67e22;font-weight:700;margin-bottom:8px'>⚠️ Revisão próxima (${nextDate.toLocaleDateString()})</div>`;
      }
    }
    revisionStatus = `<div class='revision-info' style='margin-bottom:10px'>
      <strong>Última revisão:</strong> <span>${lastRevision?new Date(lastRevision).toLocaleDateString():'-'}</span><br>
      <strong>Próxima revisão:</strong> <span>${nextRevision?new Date(nextRevision).toLocaleDateString():'-'}</span><br>
      <strong>Status:</strong> <span>${revisionDone?`<span style='color:#2ecc40;font-weight:600'>OK</span> (${revisionDoneDate?new Date(revisionDoneDate).toLocaleDateString():''})`:`<span style='color:#e74c3c;font-weight:600'>Pendente</span>`}</span>
      <br><label style='margin-top:8px;display:inline-flex;align-items:center;gap:8px'><input type='checkbox' id='revision-ok' ${revisionDone?'checked':''}> Revisão feita</label>
      <span id='revision-date-input' style='display:${revisionDone?'inline':'none'};margin-left:12px'>Data realizada: <input type='date' id='revision-done-date' value='${revisionDoneDate?revisionDoneDate:''}'></span>
    </div>`;
    modal.innerHTML=`<div class="modal-content" style="max-width:760px;width:95%">
      <h3 style="margin-top:0">${escapeHtml(vehicle.brand||'')} ${escapeHtml(vehicle.model||'')}</h3>
      <div class="details-grid">
        <div class="details-section"><h3>Dados</h3>
          ${detailRow('Placa',vehicle.plate)}
          ${detailRow('Tipo',vehicle.type)}
          ${detailRow('Ano',vehicle.year)}
          ${detailRow('KM',vehicle.km)}
          ${detailRow('Cor',vehicle.color)}
          ${detailRow('Renavam',vehicle.renavam)}
          ${detailRow('Nº Chassi',vehicle.chassi)}
        </div>
        <div class="details-section"><h3>Imagem</h3>${ vehicle.image? `<img src="${vehicle.image}" style="width:100%;border-radius:12px;object-fit:cover;max-height:220px">` : '<span class="small">Sem imagem</span>'}</div>
        <div class="details-section" style="grid-column:1/-1">
          <h3>Revisão</h3>
          ${revisionAlert}
          ${revisionStatus}
        </div>
        <div class="details-section" style="grid-column:1/-1"><h3>Últimos Checklists</h3><div id="vehicle-checklists"><span class="small">Carregando...</span></div></div>
      </div>
      <div class="actions" style="margin-top:12px"><button id="close-vd" class="btn">Fechar</button></div>
    </div>`;
    // --- Eventos revisão ---
    const revisionOk = modal.querySelector('#revision-ok');
    const revisionDateInput = modal.querySelector('#revision-date-input');
    const revisionDoneDateInput = modal.querySelector('#revision-done-date');
    if(revisionOk){
      revisionOk.addEventListener('change', async ()=>{
        vehicle.revisionDone = revisionOk.checked;
        if(revisionOk.checked){
          revisionDateInput.style.display='inline';
          // Se não tinha data, sugere hoje
          if(!vehicle.revisionDoneDate){
            const todayStr = new Date().toISOString().slice(0,10);
            revisionDoneDateInput.value = todayStr;
            vehicle.revisionDoneDate = todayStr;
          }
        }else{
          revisionDateInput.style.display='none';
          vehicle.revisionDoneDate = '';
        }
        await FleetDB.put('vehicles',vehicle);
        await addAuditLog('update', 'vehicle', vehicle.id, {revision: revisionOk.checked ? 'Revisão concluída' : 'Revisão pendente'});
        showToast('Revisão atualizada');
        checkRevisionNotifications(); // Atualiza o badge
      });
    }
    if(revisionDoneDateInput){
      revisionDoneDateInput.addEventListener('change', async ()=>{
        vehicle.revisionDoneDate = revisionDoneDateInput.value;
        // Salva como última revisão
        vehicle.lastRevision = revisionDoneDateInput.value;
        await FleetDB.put('vehicles',vehicle);
        await addAuditLog('update', 'vehicle', vehicle.id, {lastRevision: vehicle.lastRevision, reason: 'Data de revisão atualizada'});
        showToast('Data de revisão salva');
        checkRevisionNotifications(); // Atualiza o badge
        // Pergunta próxima revisão
        let next = prompt('Qual a data da próxima revisão? (AAAA-MM-DD)', vehicle.nextRevision||'');
        if(next){
          vehicle.nextRevision = next;
          vehicle.revisionDone = false; // Reset para nova revisão
          await FleetDB.put('vehicles',vehicle);
          await addAuditLog('update', 'vehicle', vehicle.id, {nextRevision: next, reason: 'Nova data de revisão programada'});
          showToast('Próxima revisão salva');
          checkRevisionNotifications(); // Atualiza o badge novamente
          // Atualiza visual na modal
          showVehicleDetails(vehicle);
        }
      });
    }
    document.body.appendChild(modal);
    modal.querySelector('#close-vd').onclick=()=>modal.remove();
    function detailRow(label,val){ return `<div class=\"details-row\"><span>${escapeHtml(label)}</span><strong>${escapeHtml(val||'')}</strong></div>`; }
    const container=modal.querySelector('#vehicle-checklists');
    const checks=await FleetDB.query('checklists', c=>c.vehicleId===vehicle.id);
    checks.sort((a,b)=>b.createdAt-a.createdAt);
    const subset=checks.slice(0,5);
    if(subset.length===0){ container.innerHTML='<span class="small">Nenhum checklist</span>'; return; }
    container.innerHTML='';
    subset.forEach(ch=>{
      const problems=(ch.statuses||[]).filter(s=>s.status==='problem');
      const div=document.createElement('div'); div.className='card checklist-card'; div.style.margin='8px 0';
      const hasImages = (ch.images||[]).length>0;
      const maint = !!ch.maintenanceDone;
      div.innerHTML=`<div class='ck-head'><strong>${new Date(ch.createdAt).toLocaleDateString()} • KM ${ch.km||0}</strong></div>
        <div class='ck-info'><span class="small">${(ch.images||[]).length} imagens • ${problems.length} problemas</span>${problems.length? `<div class='ck-problems'>${problems.map(p=>escapeHtml(p.item)).join(', ')}</div>`:''}</div>
        <div class='ck-actions'>${hasImages? `<button class='btn btn-images' data-id='${ch.id}'>Ver imagens</button>`:''} ${problems.length? `<label class='maint-row'><input type='checkbox' data-id='${ch.id}' class='maint-done' ${maint?'checked':''}> Manutenção feita</label>`:''}</div>`;
      container.appendChild(div);
    });
    // eventos ver imagens
    container.querySelectorAll('button.btn-images').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const id=parseInt(btn.dataset.id);
        const ck=checks.find(c=>c.id===id); if(!ck) return;
        openChecklistImagesModal(ck);
      });
    });
    // eventos manutenção (toggle)
    container.querySelectorAll('input.maint-done').forEach(chk=>{
      chk.addEventListener('change', async ()=>{
        const id=parseInt(chk.dataset.id);
        const ck=checks.find(c=>c.id===id); if(!ck) return;
        ck.maintenanceDone = chk.checked;
        await FleetDB.put('checklists', ck);
        showToast('Atualizado');
        // Atualiza apenas o ícone do card correspondente, sem recarregar toda a lista
        const main=document.getElementById('main');
        if(main){
          const cards=main.querySelectorAll('.vehicle-card');
          for(const card of cards){
            const placa=card.querySelector('.meta')?.textContent||'';
            if(placa.includes(vehicle.plate)){
              const att=card.querySelector('.attention-icon');
              // Recalcula se deve mostrar ou remover ícone
              const allChecks = await FleetDB.query('checklists', c=>c.vehicleId===vehicle.id);
              allChecks.sort((a,b)=>b.createdAt-a.createdAt);
              const last=allChecks[0];
              const hasProblems=last.statuses && last.statuses.some(s=>s.status==='problem');
              if(hasProblems && !last.maintenanceDone){
                if(!att){ const ic=document.createElement('div'); ic.className='attention-icon'; ic.innerHTML='<i class="fa fa-exclamation-triangle"></i>'; card.appendChild(ic); }
              }else{
                if(att) att.remove();
              }
            }
          }
        }
      });
    });
  }

  function openChecklistImagesModal(checklist){
    const m=document.createElement('div'); m.className='modal images';
    m.innerHTML=`<div class='modal-content' style='max-width:800px;width:95%'><h3>Imagens Checklist ${new Date(checklist.createdAt).toLocaleDateString()}</h3><div class='image-preview-grid' id='gallery-grid'></div><div class='actions'><button class='btn' id='close-gallery'>Fechar</button></div></div>`;
    document.body.appendChild(m);
    const grid=m.querySelector('#gallery-grid');
    const imgs=checklist.images||[];
    if(imgs.length===0){ grid.innerHTML='<span class="small">Sem imagens neste checklist</span>'; }
    imgs.forEach((im)=>{ const d=document.createElement('div'); d.className='preview-item'; d.innerHTML=`<img src='${im.src}' alt='${escapeHtml(im.label)}'><span class='img-label'>${escapeHtml(im.label)}</span>`; d.addEventListener('click',()=>openImageFullscreen(im)); grid.appendChild(d); });
    m.querySelector('#close-gallery').onclick=()=>m.remove();
  }
  function openImageFullscreen(im){
    const o=document.createElement('div'); o.className='modal fullscreen-image';
    o.innerHTML=`<div class='modal-content' style='width:95%;max-width:900px'><button class='btn btn-danger' style='position:absolute;right:12px;top:12px' id='close-full'>Fechar</button><img src='${im.src}' alt='${escapeHtml(im.label)}' style='width:100%;max-height:80vh;object-fit:contain'><div style='margin-top:8px;font-weight:600'>${escapeHtml(im.label)}</div></div>`;
    document.body.appendChild(o); o.querySelector('#close-full').onclick=()=>o.remove();
  }

  // ---- Cadastro de Veículo ----
  async function renderAddVehicle(root){
    if(state.user.role!=='admin'){ root.innerHTML='<div class="card">Acesso negado</div>'; return }
    const wrap=document.createElement('div'); wrap.className='card';
    wrap.innerHTML=`<h2>Cadastrar Veículo</h2>
      <form id="fv" class="vehicle-form">
        <fieldset><legend>Informações</legend>
          <label>Marca<input id="v-brand" required></label>
          <label>Modelo<input id="v-model" required></label>
          <label>Motorização<input id="v-motorization"></label>
          <label>Placa<input id="v-plate" required></label>
          <label>Ano<input id="v-year" type="number" required></label>
          <label>KM Atual<input id="v-km" type="number" min="0"></label>
          <label>Tipo<select id="v-type"><option>carro</option><option>caminhão</option><option>trator</option><option>van</option><option>ônibus</option></select></label>
          <label>Cor<input id="v-color"></label>
          <label>Renavam<input id="v-renavam" maxlength="11"></label>
          <label>Nº Chassi<input id="v-chassi" maxlength="20"></label>
          <label>Última revisão<input id="v-last-revision" type="date"></label>
          <label>Próxima revisão<input id="v-next-revision" type="date"></label>
          <label>Imagem<input id="v-image" type="file" accept="image/*"></label>
        </fieldset>
        <div class="actions"><button type="submit" class="btn">Salvar</button></div>
      </form>`;
    root.appendChild(wrap);
    document.getElementById('fv').addEventListener('submit', async e=>{
      e.preventDefault();
      const f=document.getElementById('v-image').files[0];
      let img=null;
      if(f) img=await fileToDataURL(f);
      const obj={
        brand:val('v-brand'),
        model:val('v-model'),
        motorization:val('v-motorization'),
        plate:val('v-plate'),
        year:val('v-year'),
        km:parseFloat(val('v-km'))||0,
        type:val('v-type'),
        color:val('v-color'),
        renavam:val('v-renavam'),
        chassi:val('v-chassi'),
        lastRevision:val('v-last-revision'),
        nextRevision:val('v-next-revision'),
        revisionDone:false,
        revisionDoneDate:null,
        image:img,
        createdBy:state.user.username,
        createdAt:Date.now()
      };
      function val(id){return document.getElementById(id).value;}
      await FleetDB.add('vehicles',obj);
      await addAuditLog('create', 'vehicle', null, {plate: obj.plate, brand: obj.brand, model: obj.model});
      showToast('Veículo salvo');
      navigate('vehicles');
    });
  }

  // ---- Funcionários ----
  async function renderUsers(root){
    const wrap=document.createElement('div'); wrap.className='card'; 
    wrap.innerHTML=`<h2>Usuários</h2>
      <div class="filters" style="margin-bottom:16px;display:flex;gap:8px;flex-wrap:wrap">
        <input type="text" id="search-user" placeholder="Buscar por nome, CPF ou setor..." style="flex:1;min-width:250px">
        <select id="filter-vinculo"><option value="">Todos vínculos</option><option value="vinculado">Com veículo</option><option value="sem-vinculo">Sem veículo</option></select>
        <button id="btn-search-user" class="btn">🔍 Buscar</button>
        <button id="btn-clear-user-filters" class="btn" style="background:#888;color:#fff">Limpar</button>
      </div>`;
    // Grid responsivo para os cards
    const list=document.createElement('div');
    list.className='vehicle-list vehicle-grid';
    wrap.appendChild(list); root.appendChild(wrap);
    
    async function loadUsers(){
      list.innerHTML = '<div class="small">Carregando...</div>';
      const searchTerm = document.getElementById('search-user')?.value.toLowerCase() || '';
      const filterVinculo = document.getElementById('filter-vinculo')?.value || '';
      
      let users=await FleetDB.getAll('users');
      
      // Aplicar filtros
      users = users.filter(u => {
        const matchSearch = !searchTerm || 
          (u.name && u.name.toLowerCase().includes(searchTerm)) ||
          (u.cpf && u.cpf.toLowerCase().includes(searchTerm)) ||
          (u.setor && u.setor.toLowerCase().includes(searchTerm));
        
        let matchVinculo = true;
        if(filterVinculo === 'vinculado') matchVinculo = !!u.veiculoId;
        if(filterVinculo === 'sem-vinculo') matchVinculo = !u.veiculoId;
        
        return matchSearch && matchVinculo;
      });
      
      list.innerHTML = '';
      if(users.length === 0){
        list.innerHTML = '<div class="card">Nenhum usuário encontrado com os filtros aplicados.</div>';
        return;
      }
      
      for(const u of users){
      const el=document.createElement('div'); el.className='vehicle-card user-card';
      el.style.display = 'flex';
      el.style.flexDirection = 'column';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'flex-start';
      el.style.background = '#f7f7f7';
      el.style.borderRadius = '10px';
      el.style.padding = '16px';
      el.style.margin = '0';
      el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)';
      el.style.minWidth = '220px';
      el.style.maxWidth = '260px';
      el.style.flex = '1 1 220px';
      el.style.position = 'relative';
      const thumb=document.createElement('div'); thumb.className='thumb';
      thumb.innerHTML = u.fotoUser ? `<img src="${u.fotoUser}" style="width:100%;max-width:180px;height:120px;object-fit:cover;border-radius:8px">` : '<img src="https://via.placeholder.com/180x120?text=Usuário" style="width:100%;max-width:180px;height:120px;object-fit:cover;border-radius:8px">';
      el.appendChild(thumb);
      const info=document.createElement('div'); info.className='info';
      info.style.textAlign = 'center';
      info.innerHTML = `<h3 style="margin:8px 0 4px 0;font-size:1.1rem">${escapeHtml(u.name||'')}</h3><div class="meta" style="font-size:.95rem;color:#555">CPF: ${escapeHtml(u.cpf||'')}</div><div class="meta" style="font-size:.95rem;color:#555">Setor: ${escapeHtml(u.setor||'-')}</div>`;
      el.appendChild(info);
      const action=document.createElement('div'); action.className='action';
      action.style.marginTop = '10px';
      const more=document.createElement('button');
      more.className='btn-ghost';
      more.textContent='VER MAIS';
      more.onclick = function() {
        const old=document.querySelector('.modal.user-details'); if(old) old.remove();
        const modal=document.createElement('div'); modal.className='modal user-details';
        (async () => {
          let vehicleCardHtml = '<span class="small">Nenhum veículo vinculado</span>';
          if(u.veiculoId){
            const v = await FleetDB.get('vehicles', parseInt(u.veiculoId));
            if(v){
              vehicleCardHtml = `<div class='vehicle-card' style='margin:0 0 8px 0;padding:12px;background:#f7f7f7;border-radius:10px'>
                <div style='display:flex;align-items:center;'>
                  ${v.image ? `<img src='${v.image}' style='width:80px;height:60px;object-fit:cover;border-radius:8px;margin-right:12px'>` : ''}
                  <div style='flex:1'>
                    <div><strong>${escapeHtml(v.brand||'')} ${escapeHtml(v.model||'')}</strong></div>
                    <div>Placa: <b>${escapeHtml(v.plate||'')}</b></div>
                    <div>Ano: ${v.year||'-'} | Cor: ${escapeHtml(v.color||'-')}</div>
                  </div>
                </div>
              </div>`;
            }
          }
          modal.innerHTML = `<div class='modal-content' style='max-width:760px;width:95%'>
            <h3 style='margin-top:0'>${escapeHtml(u.name||'')}</h3>
            <div class='details-grid'>
              <div class='details-section'><h3>Dados</h3>
                <div class='details-row'><span>Telefone</span><strong>${escapeHtml(u.phone||'-')}</strong></div>
                <div class='details-row'><span>CPF</span><strong>${escapeHtml(u.cpf||'-')}</strong></div>
                <div class='details-row'><span>Número da carta</span><strong>${escapeHtml(u.carta||'-')}</strong></div>
                <div class='details-row'><span>Data de nascimento</span><strong>${u.nasc?new Date(u.nasc).toLocaleDateString():'-'}</strong></div>
                <div class='details-row'><span>Expedição da carta</span><strong>${u.expedicao?new Date(u.expedicao).toLocaleDateString():'-'}</strong></div>
                <div class='details-row'><span>Vencimento da carta</span><strong>${u.vencimento?new Date(u.vencimento).toLocaleDateString():'-'}</strong></div>
                <div class='details-row'><span>Setor</span><strong>${escapeHtml(u.setor||'-')}</strong></div>
              </div>
              <div class='details-section'><h3>Foto do Usuário</h3>${ u.fotoUser? `<img src='${u.fotoUser}' style='width:100%;border-radius:12px;object-fit:cover;max-height:220px'>` : '<span class="small">Sem foto</span>'}</div>
              <div class='details-section'><h3>Foto da carta</h3>${ u.fotoCarta? `<img src='${u.fotoCarta}' style='width:100%;border-radius:12px;object-fit:cover;max-height:220px'>` : '<span class="small">Sem foto</span>'}</div>
              <div class='details-section'><h3>Veículo vinculado</h3>${vehicleCardHtml}</div>
            </div>
            <div class='actions' style='margin-top:12px'>
              <button id='edit-user' class='btn'>Editar</button>
              <button id='close-user' class='btn btn-danger'>Fechar</button>
            </div>
          </div>`;
          document.body.appendChild(modal);
          modal.querySelector('#close-user').onclick=()=>modal.remove();
          modal.querySelector('#edit-user').onclick=()=>{
            modal.remove();
            renderAddUser(document.getElementById('main'), u);
          };
        })();
      };
      action.appendChild(more);
      el.appendChild(action);
      list.appendChild(el);
    }
    // Estilo grid responsivo
    list.style.display = 'grid';
    list.style.gridTemplateColumns = 'repeat(auto-fit, minmax(220px, 1fr))';
    list.style.gap = '18px 24px';
    list.style.marginTop = '18px';
    }
    
    // Event listeners
    const btnSearch = document.getElementById('btn-search-user');
    const btnClear = document.getElementById('btn-clear-user-filters');
    if(btnSearch) btnSearch.onclick = loadUsers;
    if(btnClear) btnClear.onclick = () => {
      document.getElementById('search-user').value = '';
      document.getElementById('filter-vinculo').value = '';
      loadUsers();
    };
    
    loadUsers();
  }
  async function renderAddUser(root, user = null){
    if(state.user.role!=='admin'){ root.innerHTML='<div class="card">Acesso negado</div>'; return }
    const vehicles = await FleetDB.getAll('vehicles');
    // Permissões disponíveis
    const permissions = [
      { key: 'dashboard', label: 'Dashboard' },
      { key: 'vehicles', label: 'Veículos' },
      { key: 'add-vehicle', label: 'Cadastrar Veículo' },
      { key: 'users', label: 'Usuários' },
      { key: 'add-user', label: 'Cadastrar Usuário' },
      { key: 'checklist', label: 'Checklist' },
      { key: 'vizualizador', label: 'Vizualizador' }
    ];
    // Permissões do usuário (edição)
    const userPerms = user && user.permissions ? user.permissions : [];
    const wrap=document.createElement('div'); wrap.className='card';
    wrap.innerHTML=`<h2>${user ? 'Editar Usuário' : 'Cadastrar Usuário'}</h2>
      <form id="fu" class="vehicle-form">
        <fieldset><legend>Informações</legend>
          <label>Nome do Usuário<input id="u-name" required value="${user ? escapeHtml(user.name) : ''}"></label>
          <label>Telefone<input id="u-phone" required value="${user ? escapeHtml(user.phone) : ''}"></label>
          <label>CPF<input id="u-cpf" required maxlength="14" value="${user ? escapeHtml(user.cpf) : ''}"></label>
          <label>Número da carta<input id="u-carta" required value="${user ? escapeHtml(user.carta) : ''}"></label>
          <label>Data de nascimento<input id="u-nasc" type="date" required value="${user && user.nasc ? user.nasc : ''}"></label>
          <label>Data de expedição da carta<input id="u-expedicao" type="date" required value="${user && user.expedicao ? user.expedicao : ''}"></label>
          <label>Data de vencimento da carta<input id="u-vencimento" type="date" required value="${user && user.vencimento ? user.vencimento : ''}"></label>
          <label>Foto da carta<input id="u-foto-carta" type="file" accept="image/*"></label>
          <label>Foto do Usuário<input id="u-foto-user" type="file" accept="image/*"></label>
          <label>Vincular a veículo<select id="u-veiculo"><option value="">Nenhum</option>${vehicles.map(v=>`<option value="${v.id}"${user && user.veiculoId==v.id ? ' selected' : ''}>${escapeHtml(v.brand||'')} ${escapeHtml(v.model||'')} ${escapeHtml(v.plate||'')}</option>`).join('')}</select></label>
          <label>Setor<input id="u-setor" required value="${user ? escapeHtml(user.setor) : ''}"></label>
        </fieldset>
        <fieldset><legend>Login e Permissões</legend>
          <label>Login<input id="u-username" required value="${user ? escapeHtml(user.username||'') : ''}"></label>
          <label>Senha<input id="u-password" type="password" ${user ? '' : 'required'} value="${user ? escapeHtml(user.password||'') : ''}"></label>
        </fieldset>
        <fieldset><legend>Acessos permitidos</legend>
          <div id="perms-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px;margin-top:8px">
            ${permissions.map(p => `<label style='font-weight:400;display:flex;align-items:center;cursor:pointer'><input type='checkbox' class='perm-cb' value='${p.key}'${userPerms.includes(p.key) ? ' checked' : ''}> ${escapeHtml(p.label)}</label>`).join('')}
          </div>
        </fieldset>
        <div class="actions"><button type="submit" class="btn">Salvar</button></div>
      </form>`;
    root.appendChild(wrap);
    document.getElementById('fu').addEventListener('submit', async e=>{
      e.preventDefault();
      const fotoCarta = document.getElementById('u-foto-carta').files[0];
      const fotoUser = document.getElementById('u-foto-user').files[0];
      let imgCarta = user && user.fotoCarta ? user.fotoCarta : null;
      let imgUser = user && user.fotoUser ? user.fotoUser : null;
      if(fotoCarta) imgCarta=await fileToDataURL(fotoCarta);
      if(fotoUser) imgUser=await fileToDataURL(fotoUser);
      // Permissões selecionadas
      const perms = Array.from(document.querySelectorAll('.perm-cb')).filter(cb => cb.checked).map(cb => cb.value);
      const o={
        name:val('u-name'),
        phone:val('u-phone'),
        cpf:val('u-cpf'),
        carta:val('u-carta'),
        nasc:val('u-nasc'),
        expedicao:val('u-expedicao'),
        vencimento:val('u-vencimento'),
        fotoCarta:imgCarta,
        fotoUser:imgUser,
        veiculoId:val('u-veiculo'),
        setor:val('u-setor'),
        username:val('u-username'),
        password:val('u-password'),
        permissions: perms,
        createdAt: user && user.createdAt ? user.createdAt : Date.now()
      };
      function val(id){return document.getElementById(id).value;}
      try{
        if(user && user.id){
          o.id = user.id;
          await FleetDB.put('users', o);
          await addAuditLog('update', 'user', user.id, {name: o.name, cpf: o.cpf});
          showToast('Usuário atualizado');
        }else{
          const newId = await FleetDB.add('users',o);
          await addAuditLog('create', 'user', newId, {name: o.name, cpf: o.cpf, username: o.username});
          showToast('Usuário criado');
        }
        navigate('employees');
      }catch(err){
        showToast('Erro: '+(err.message||err));
      }
    });
  }

  // ---- Checklist com Modal de Imagens ----
  async function renderChecklist(root){
    const wrap=document.createElement('div'); wrap.className='card'; wrap.innerHTML='<h2>Checklist</h2><p class="small">Registre status e fotos.</p><button id="btn-add-images" type="button" class="btn" style="margin-bottom:8px">Adicionar imagens</button><div id="selected-images-preview" class="image-preview-grid"></div>';
    // Só permite selecionar o veículo vinculado ao usuário logado
    let vehicles = [];
    if(state.user && state.user.veiculoId){
      const v = await FleetDB.get('vehicles', parseInt(state.user.veiculoId));
      if(v) vehicles = [v];
    }
    const form=document.createElement('form'); form.className='vehicle-form';
    form.innerHTML=`<fieldset><legend>Informações</legend><label>Veículo<select id="c-vehicle" required>${vehicles.length ? `<option value="${vehicles[0].id}" data-type="${vehicles[0].type}">${escapeHtml(vehicles[0].brand||'')} ${escapeHtml(vehicles[0].model||'')} ${escapeHtml(vehicles[0].plate||'')}</option>` : '<option value="">Nenhum veículo disponível</option>'}</select></label><label>KM<input id="c-km" type="number" min="0"></label></fieldset><fieldset><legend>Pneus</legend>${['Frente Esquerdo','Frente Direito','Traseiro Esquerdo','Traseiro Direito'].map((l,i)=>`<label>${l}<select id="t${i}" required><option value="ok">OK</option><option value="problem">Problema</option></select></label>`).join('')}</fieldset><fieldset><legend>Lâmpadas</legend>${['Farol Dianteiro Direito','Farol Dianteiro Esquerdo','Seta Dianteira Direita','Seta Dianteira Esquerda','Lanterna Traseira Esquerda','Lanterna Traseira Direita','Seta Traseira Direita','Seta Traseira Esquerda'].map((l,i)=>`<label>${l}<select id="l${i}" required><option value="ok">OK</option><option value="problem">Problema</option></select></label>`).join('')}</fieldset><fieldset><legend>Equipamentos</legend>${['Sensor de Ré','Câmera de Ré','Rádio'].map((l,i)=>`<label>${l}<select id="e${i}" required><option value="ok">OK</option><option value="problem">Problema</option></select></label>`).join('')}</fieldset><div class="actions"><button class="btn" type="submit">Registrar</button></div>`;
    wrap.appendChild(form); root.appendChild(wrap);
    const photoTypes={ carro:['Frente','Lateral Direita','Traseira','Lateral Esquerda','Teto'], van:['Frente','Lateral Direita','Traseira','Lateral Esquerda','Interna'], caminhao:['Frente','Lateral Direita','Traseira','Lateral Esquerda','Caçamba'] };
    let selectedType = (vehicles[0] && vehicles[0].type) || 'carro';
    document.getElementById('c-vehicle').addEventListener('change', e=>{ selectedType = e.target.options[e.target.selectedIndex].dataset.type || 'carro'; });
    const images=[];
    function renderInline(){ const grid=document.getElementById('selected-images-preview'); if(images.length===0){ grid.innerHTML='<span class="small" style="opacity:.6">Nenhuma imagem</span>'; return } grid.innerHTML=''; images.forEach((im,i)=>{ const d=document.createElement('div'); d.className='preview-item'; d.innerHTML=`<img src="${im.src}" alt="${im.label}"><button type="button" class="remove">×</button><span style="position:absolute;left:6px;bottom:4px;background:rgba(0,0,0,.55);color:#fff;padding:2px 6px;border-radius:6px;font-size:11px">${im.label}</span>`; d.querySelector('button.remove').onclick=()=>{ images.splice(i,1); renderInline(); }; grid.appendChild(d); }); }
    renderInline();
    document.getElementById('btn-add-images').onclick=()=>openImagesModal();
    function openImagesModal(){ const m=document.createElement('div'); m.className='modal images'; m.innerHTML=`<div class="modal-content"><h3>Imagens</h3><div id="required"></div><label style="display:block;margin:8px 0;font-weight:600">Extras <input id="extra-files" type="file" accept="image/*" multiple></label><div id="modal-preview" class="image-preview-grid" style="margin-top:8px"></div><div class="actions"><button id="finish" class="btn">Concluir</button> <button id="cancel" class="btn btn-danger">Cancelar</button></div></div>`; document.body.appendChild(m); const reqDiv=m.querySelector('#required'); const labels=photoTypes[selectedType]||photoTypes.carro; reqDiv.innerHTML='<h4 style="margin:4px 0">Obrigatórias</h4>'+labels.map(l=>`<label style="display:block;font-size:.8rem;margin-bottom:6px">${l}: <input class="req" data-label="${l}" type="file" accept="image/*" required></label>`).join(''); const modalPreview=m.querySelector('#modal-preview'); function renderModal(){ modalPreview.innerHTML=''; images.forEach((im,i)=>{ const d=document.createElement('div'); d.className='preview-item'; d.innerHTML=`<img src="${im.src}" alt="${im.label}"><button type="button" class="remove">×</button><span style="position:absolute;left:6px;bottom:4px;background:rgba(0,0,0,.55);color:#fff;padding:2px 5px;border-radius:6px;font-size:11px">${im.label}</span>`; d.querySelector('button.remove').onclick=()=>{ images.splice(i,1); renderModal(); renderInline(); }; modalPreview.appendChild(d); }); if(images.length===0) modalPreview.innerHTML='<span class="small" style="opacity:.6">Sem imagens</span>'; } renderModal(); m.querySelector('#extra-files').addEventListener('change', async e=>{ for(const f of e.target.files){ try{ const data=await resizeImageFile(f,1000); images.push({label:'Extra',src:data}); }catch(err){ console.warn(err); } } renderModal(); renderInline(); e.target.value=''; }); m.querySelector('#finish').onclick=async ()=>{ const reqInputs=Array.from(m.querySelectorAll('input.req')); for(const r of reqInputs){ if(!r.files[0]){ showToast('Selecione todas obrigatórias'); return } } for(const r of reqInputs){ const lbl=r.dataset.label; const file=r.files[0]; try{ const data=await resizeImageFile(file,1000); const ix=images.findIndex(x=>x.label===lbl); if(ix>=0) images.splice(ix,1); images.push({label:lbl,src:data}); }catch(err){ console.warn(err); } } m.remove(); renderInline(); }; m.querySelector('#cancel').onclick=()=>m.remove(); }
  ['t0','t1','t2','t3','l0','l1','l2','l3','l4','l5','l6','l7','e0','e1','e2'].forEach(id=>{ form.querySelector('#'+id).addEventListener('change', e=>{ if(e.target.value==='problem'){ const label=e.target.parentElement.textContent.split('OK')[0].trim(); showProblemPhoto(label); } }); }); function showProblemPhoto(label){ const m=document.createElement('div'); m.className='modal'; m.innerHTML=`<div class="modal-content"><h3>Foto do problema: ${escapeHtml(label)}</h3><input type="file" accept="image/*" id="pfile" required><div class="actions"><button id="pok" class="btn">OK</button></div></div>`; document.body.appendChild(m); m.querySelector('#pok').onclick=()=>{ const f=m.querySelector('#pfile').files[0]; if(!f){ alert('Selecione uma foto'); return } resizeImageFile(f,800).then(data=>{ images.push({label:'Problema '+label,src:data}); renderInline(); m.remove(); }); }; }
  form.addEventListener('submit', async e=>{ e.preventDefault(); const vehicleId=parseInt(document.getElementById('c-vehicle').value); const km=parseFloat(document.getElementById('c-km').value)||0; const statuses=[]; ['t0','t1','t2','t3'].forEach((id,i)=>{ statuses.push({item:['Frente Esquerdo','Frente Direito','Traseiro Esquerdo','Traseiro Direito'][i],status:document.getElementById(id).value}); }); ['l0','l1','l2','l3','l4','l5','l6','l7'].forEach((id,i)=>{ statuses.push({item:['Farol Dianteiro Direito','Farol Dianteiro Esquerdo','Seta Dianteira Direita','Seta Dianteira Esquerda','Lanterna Traseira Esquerda','Lanterna Traseira Direita','Seta Traseira Direita','Seta Traseira Esquerda'][i],status:document.getElementById(id).value}); }); ['e0','e1','e2'].forEach((id,i)=>{ statuses.push({item:['Sensor de Ré','Câmera de Ré','Rádio'][i],status:document.getElementById(id).value}); }); const obj={ vehicleId, km, images:images.map(x=>({label:x.label,src:x.src})), statuses, userId:state.user.id, maintenanceDone:false, createdAt:Date.now() }; const checkId = await FleetDB.add('checklists',obj); const problemCount = statuses.filter(s => s.status === 'problem').length; await addAuditLog('create', 'checklist', checkId, {vehicleId, km, problems: problemCount}); const veh=await FleetDB.get('vehicles',vehicleId); if(veh){ veh.km=km; await FleetDB.put('vehicles',veh); await addAuditLog('update', 'vehicle', vehicleId, {km, reason: 'Atualização via checklist'}); } showToast('Checklist salvo'); form.reset(); images.length=0; renderInline(); }); }

  // ---- Relatórios Mensais (stub) ----
  async function renderAuditTrail(root){
    if(state.user.role!=='admin'){ root.innerHTML='<div class="card">Acesso negado</div>'; return }
    const wrap = document.createElement('div');
    wrap.className = 'card';
    wrap.innerHTML = `<h2>Histórico de Alterações</h2><p class="small">Auditoria completa de todas as ações no sistema</p>
      <div class="filters" style="margin-top:16px">
        <input type="text" id="filter-user" placeholder="Filtrar por usuário...">
        <select id="filter-entity"><option value="">Todas entidades</option><option value="vehicle">Veículos</option><option value="user">Usuários</option><option value="checklist">Checklists</option></select>
        <select id="filter-action"><option value="">Todas ações</option><option value="create">Criação</option><option value="update">Atualização</option><option value="delete">Exclusão</option></select>
        <button id="btn-filter">Filtrar</button>
        <button id="btn-export-pdf" class="btn" style="background:linear-gradient(180deg,#ff6b6b,#e64545);color:#fff">Exportar PDF</button>
      </div>
      <div id="audit-list" style="margin-top:16px"></div>`;
    root.appendChild(wrap);

    async function loadLogs(){
      const logs = await FleetDB.getAll('logs');
      logs.sort((a,b) => b.timestamp - a.timestamp);
      
      const filterUser = document.getElementById('filter-user').value.toLowerCase();
      const filterEntity = document.getElementById('filter-entity').value;
      const filterAction = document.getElementById('filter-action').value;

      const filtered = logs.filter(log => {
        if(filterUser && !log.username.toLowerCase().includes(filterUser)) return false;
        if(filterEntity && log.entity !== filterEntity) return false;
        if(filterAction && log.action !== filterAction) return false;
        return true;
      });

      const list = document.getElementById('audit-list');
      if(filtered.length === 0){
        list.innerHTML = '<div class="card"><p class="small">Nenhum registro encontrado.</p></div>';
        return;
      }

      list.innerHTML = filtered.map(log => {
        const actionText = {create:'Criou', update:'Atualizou', delete:'Excluiu'}[log.action] || log.action;
        const entityText = {vehicle:'Veículo', user:'Usuário', checklist:'Checklist'}[log.entity] || log.entity;
        const detailsText = log.details ? Object.entries(log.details).map(([k,v]) => `${k}: ${v}`).join(', ') : '';
        const iconMap = {create:'✅', update:'✏️', delete:'❌'};
        const colorMap = {create:'#2ecc40', update:'#1e90ff', delete:'#ff6b6b'};
        
        return `<div class="card audit-log-item" style="border-left:4px solid ${colorMap[log.action]};margin-bottom:10px;padding:14px 18px">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
            <span style="font-size:24px">${iconMap[log.action] || '📝'}</span>
            <div style="flex:1">
              <div style="font-weight:700;font-size:1.05rem">${actionText} ${entityText} ${log.entityId ? '#'+log.entityId : ''}</div>
              <div class="small" style="margin-top:4px">Por: <b>${escapeHtml(log.username)}</b> • ${new Date(log.timestamp).toLocaleString('pt-BR')}</div>
            </div>
          </div>
          ${detailsText ? `<div class="small audit-details" style="padding:8px 12px;border-radius:8px;margin-top:8px"><b>Detalhes:</b> ${escapeHtml(detailsText)}</div>` : ''}
        </div>`;
      }).join('');
    }

    document.getElementById('btn-filter').onclick = loadLogs;
    document.getElementById('btn-export-pdf').onclick = async () => {
      await exportAuditToPDF();
    };
    
    loadLogs();
  }

  async function renderVizualizador(root){
    root.innerHTML = '<div class="card"><h2>Vizualizador</h2><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px"><button id="btn-seed-data-viz" class="btn" style="background:linear-gradient(180deg,#2ecc40,#27ae34);color:#fff">Gerar Dados de Teste</button><button id="btn-export-checklists-pdf" class="btn" style="background:linear-gradient(180deg,#ff6b6b,#e64545);color:#fff">Exportar Checklists PDF</button></div><div id="rel-vehicles"></div><div id="rel-report"></div></div>';
    
    // Event listener para exportar
    setTimeout(() => {
      const btnExport = document.getElementById('btn-export-checklists-pdf');
      if(btnExport) btnExport.onclick = exportChecklistsPDF;
      
      // Event listener para gerar dados
      const btnSeed = document.getElementById('btn-seed-data-viz');
      if(btnSeed) btnSeed.onclick = generateSeedData;
    }, 100);
    const vehicles = await FleetDB.getAll('vehicles');
    const users = await FleetDB.getAll('users');
    const checklists = await FleetDB.getAll('checklists');
    // Lista de veículos
    const relVehicles = document.getElementById('rel-vehicles');
    relVehicles.innerHTML = '<h3>Lista de Veículos</h3>' + vehicles.map(v => {
      const vincUser = users.find(u => u.veiculoId == v.id);
      return `<div class='vehicle-list-item card' style='padding:16px 20px;margin-bottom:12px;border:2px solid rgba(255,255,255,.15);border-radius:12px;transition:all .3s ease'>
        <div style='font-weight:700;font-size:1.1rem;margin-bottom:6px'>${escapeHtml(v.brand||'')} ${escapeHtml(v.model||'')}</div>
        <div style='color:#666;margin-bottom:8px'><b>Placa:</b> ${escapeHtml(v.plate||'')}</div>
        <div style='margin-bottom:12px'>Vinculado a: <b>${vincUser ? escapeHtml(vincUser.name) : 'Nenhum'}</b></div>
        <button class='btn' data-vid='${v.id}' style='width:100%'>Ver histórico de checklist</button>
      </div>`;
    }).join('');
    // Histórico de checklist e revisões
    relVehicles.querySelectorAll('button[data-vid]').forEach(btn => {
      btn.onclick = () => {
        const vid = parseInt(btn.getAttribute('data-vid'));
        const v = vehicles.find(x => x.id == vid);
        const vChecklists = checklists.filter(c => c.vehicleId == vid);
        let html = `<h3>Histórico de Checklist - ${escapeHtml(v.brand||'')} ${escapeHtml(v.model||'')}</h3>`;
        if(vChecklists.length === 0) html += '<p class="small">Nenhum checklist encontrado.</p>';
        else html += vChecklists.map(c => {
          const user = users.find(u => u.id == c.userId);
          return `<div style='border:1px solid #ddd;border-radius:8px;padding:14px 18px;margin-bottom:14px;background:#fafbfc'>
            <div style='display:flex;flex-wrap:wrap;gap:18px 32px;'>
              <div><b>Data:</b> <span>${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '-'}</span></div>
              <div><b>Usuário:</b> <span>${user ? escapeHtml(user.name) : '-'}</span></div>
              <div><b>KM:</b> <span>${c.km || '-'}</span></div>
            </div>
            <div style='margin-top:8px;'>
              <b>Status:</b>
              <ul style='margin:6px 0 0 0;padding-left:18px;'>
                ${(c.statuses && Array.isArray(c.statuses) ?
                  c.statuses.filter(s => s.status === 'problem').length > 0 ?
                    c.statuses.filter(s => s.status === 'problem').map(s => `<li><b>${escapeHtml(s.item)}:</b> <span style='color:#d00'>Problema</span></li>`).join('')
                  : '<li style="color:#888">Nenhum problema registrado</li>'
                : '<li>-</li>')}
              </ul>
            </div>
          </div>`;
        }).join('');
        html += `<button class='btn' id='ver-todos'>Ver todos</button>`;
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `<div class='modal-content' style='max-width:700px;width:95%'>${html}<div class='actions'><button class='btn btn-danger' id='close-modal'>Fechar</button></div></div>`;
  modal.innerHTML = `<div class='modal-content' style='max-width:700px;width:95%;max-height:80vh;overflow-y:auto;padding-right:12px'>${html}<div class='actions'><button class='btn btn-danger' id='close-modal'>Fechar</button></div></div>`;
        document.body.appendChild(modal);
        modal.querySelector('#close-modal').onclick = () => modal.remove();
        modal.querySelector('#ver-todos').onclick = () => {
          let allHtml = `<h3>Todos os Checklists</h3>`;
          allHtml += checklists.map(c => {
            const v = vehicles.find(x => x.id == c.vehicleId);
            const user = users.find(u => u.id == c.userId);
            return `<div style='border:1px solid #ddd;border-radius:8px;padding:14px 18px;margin-bottom:14px;background:#fafbfc'>
              <div style='display:flex;flex-wrap:wrap;gap:18px 32px;'>
                <div><b>Veículo:</b> <span>${v ? escapeHtml(v.brand||'') + ' ' + escapeHtml(v.model||'') : '-'}</span></div>
                <div><b>Data:</b> <span>${c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '-'}</span></div>
                <div><b>Usuário:</b> <span>${user ? escapeHtml(user.name) : '-'}</span></div>
                <div><b>KM:</b> <span>${c.km || '-'}</span></div>
              </div>
              <div style='margin-top:8px;'>
                <b>Status:</b>
                <ul style='margin:6px 0 0 0;padding-left:18px;'>
                  ${(c.statuses && Array.isArray(c.statuses) ?
                    c.statuses.filter(s => s.status === 'problem').length > 0 ?
                      c.statuses.filter(s => s.status === 'problem').map(s => `<li><b>${escapeHtml(s.item)}:</b> <span style='color:#d00'>Problema</span></li>`).join('')
                    : '<li style="color:#888">Nenhum problema registrado</li>'
                  : '<li>-</li>')}
                </ul>
              </div>
            </div>`;
          }).join('');
          modal.querySelector('.modal-content').innerHTML = allHtml + `<div class='actions'><button class='btn btn-danger' id='close-modal'>Fechar</button></div>`;
          modal.querySelector('#close-modal').onclick = () => modal.remove();
        };
      };
    });
    // Relatórios e amostragem
    const relReport = document.getElementById('rel-report');
    relReport.innerHTML = `<h3>Relatórios e Amostragem</h3>
      <div>Total de veículos: <b>${vehicles.length}</b></div>
      <div>Total de usuários: <b>${users.length}</b></div>
      <div>Total de checklists: <b>${checklists.length}</b></div>
      <div>Veículos sem vínculo: <b>${vehicles.filter(v => !users.find(u => u.veiculoId == v.id)).length}</b></div>
      <div>Usuários sem veículo: <b>${users.filter(u => !u.veiculoId).length}</b></div>
      <div>Checklists por veículo:</div>
      <ul>${vehicles.map(v => `<li>${escapeHtml(v.brand||'')} ${escapeHtml(v.model||'')}: <b>${checklists.filter(c => c.vehicleId == v.id).length}</b></li>`).join('')}</ul>
  <h3 style='margin-top:24px'>Gráfico de problemas por veículo</h3>
  <div style='width:700px;max-width:100%;margin:auto'><canvas id='chart-problemas-viz' width='700' height='400'></canvas></div>
  <div id='chart-media-viz' style='margin-top:12px'></div>
    `;
    // Dados para o gráfico
    const problemCounts = vehicles.map(veh => checklists.filter(c => c.vehicleId == veh.id && Array.isArray(c.statuses) && c.statuses.some(s => s.status === 'problem')).length);
    const chartData = {
      labels: vehicles.map(veh => `${veh.brand||''} ${veh.model||''}`),
      values: problemCounts
    };
    renderProblemaChart('chart-problemas-viz', chartData);
    // Média de problemas
    const totalProblems = problemCounts.reduce((a,b)=>a+b,0);
    const media = vehicles.length ? (totalProblems/vehicles.length).toFixed(2) : '0';
    document.getElementById('chart-media-viz').innerHTML = `<b>Média de problemas por veículo:</b> ${media}`;
  }
  // Página de acessos removida

  // ---- Dados exemplo ----
  async function seedExampleData(){ const v1={brand:'Volvo',model:'FH',year:2018,type:'caminhão',plate:'ABC-1234',color:'Branco',image:null,createdAt:Date.now()}; const v2={brand:'Ford',model:'Ka',year:2020,type:'carro',plate:'XYZ-9876',color:'Vermelho',image:null,createdAt:Date.now()}; const id1=await FleetDB.add('vehicles',v1); const id2=await FleetDB.add('vehicles',v2); try{ await FleetDB.add('users',{name:'Funcionario',username:'func',password:'pass',role:'employee'});}catch(e){} try{ await FleetDB.add('users',{name:'Admin',username:'admin',password:'pass',role:'admin'});}catch(e){} const u=await FleetDB.getByIndex('users','username','func'); await FleetDB.add('checklists',{vehicleId:id1,km:100,images:[],statuses:[{item:'Pneus',status:'ok'}],userId:u?.id||0,createdAt:Date.now()}); await FleetDB.add('checklists',{vehicleId:id2,km:50,images:[],statuses:[{item:'Luzes',status:'problem'}],userId:u?.id||0,createdAt:Date.now()}); }

  // ---- Exportação de PDF ----
  async function exportAuditToPDF(){
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Título
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('Relatório de Auditoria', 14, 20);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
    doc.text(`Usuário: ${state.user.username}`, 14, 34);
    
    // Buscar logs
    const logs = await FleetDB.getAll('logs');
    logs.sort((a,b) => b.timestamp - a.timestamp);
    
    let y = 45;
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('Histórico de Alterações:', 14, y);
    y += 8;
    
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    
    logs.slice(0, 50).forEach((log, idx) => {
      if(y > 270){
        doc.addPage();
        y = 20;
      }
      
      const actionText = {create:'Criou', update:'Atualizou', delete:'Excluiu'}[log.action] || log.action;
      const entityText = {vehicle:'Veículo', user:'Usuário', checklist:'Checklist'}[log.entity] || log.entity;
      const date = new Date(log.timestamp).toLocaleString('pt-BR');
      
      doc.setFont(undefined, 'bold');
      doc.text(`${idx+1}. ${actionText} ${entityText} #${log.entityId || 'N/A'}`, 14, y);
      y += 5;
      
      doc.setFont(undefined, 'normal');
      doc.text(`Por: ${log.username} | Data: ${date}`, 20, y);
      y += 5;
      
      if(log.details){
        const detailsText = Object.entries(log.details).map(([k,v]) => `${k}: ${v}`).join(', ');
        const lines = doc.splitTextToSize(`Detalhes: ${detailsText}`, 180);
        doc.text(lines, 20, y);
        y += lines.length * 5;
      }
      
      y += 3;
    });
    
    doc.save('relatorio-auditoria.pdf');
    showToast('Relatório PDF gerado com sucesso!');
  }
  
  async function exportVehiclesPDF(){
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('Relatório de Veículos', 14, 20);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
    
    const vehicles = await FleetDB.getAll('vehicles');
    const checklists = await FleetDB.getAll('checklists');
    
    let y = 40;
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text(`Total de Veículos: ${vehicles.length}`, 14, y);
    y += 10;
    
    doc.setFontSize(9);
    vehicles.forEach((v, idx) => {
      if(y > 270){
        doc.addPage();
        y = 20;
      }
      
      doc.setFont(undefined, 'bold');
      doc.text(`${idx+1}. ${v.brand || ''} ${v.model || ''} - ${v.plate || ''}`, 14, y);
      y += 5;
      
      doc.setFont(undefined, 'normal');
      doc.text(`Tipo: ${v.type || '-'} | Ano: ${v.year || '-'} | Cor: ${v.color || '-'}`, 20, y);
      y += 5;
      doc.text(`KM: ${v.km || 0} | Chassi: ${v.chassi || '-'}`, 20, y);
      y += 5;
      
      // Contar problemas
      const vChecks = checklists.filter(c => c.vehicleId === v.id);
      const problemCount = vChecks.filter(c => c.statuses && c.statuses.some(s => s.status === 'problem')).length;
      doc.text(`Checklists com problemas: ${problemCount}`, 20, y);
      y += 5;
      
      // Revisão
      if(v.nextRevision){
        const revDate = new Date(v.nextRevision);
        const status = v.revisionDone ? 'OK' : (revDate < new Date() ? 'VENCIDA' : 'Pendente');
        doc.text(`Revisão: ${revDate.toLocaleDateString()} - Status: ${status}`, 20, y);
        y += 5;
      }
      
      y += 3;
    });
    
    doc.save('relatorio-veiculos.pdf');
    showToast('Relatório PDF gerado com sucesso!');
  }
  
  async function exportChecklistsPDF(){
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('Relatório de Checklists', 14, 20);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
    
    const checklists = await FleetDB.getAll('checklists');
    const vehicles = await FleetDB.getAll('vehicles');
    const users = await FleetDB.getAll('users');
    
    checklists.sort((a,b) => b.createdAt - a.createdAt);
    
    let y = 40;
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text(`Total de Checklists: ${checklists.length}`, 14, y);
    y += 10;
    
    doc.setFontSize(9);
    checklists.slice(0, 30).forEach((c, idx) => {
      if(y > 270){
        doc.addPage();
        y = 20;
      }
      
      const vehicle = vehicles.find(v => v.id === c.vehicleId);
      const user = users.find(u => u.id === c.userId);
      const problems = (c.statuses || []).filter(s => s.status === 'problem');
      
      doc.setFont(undefined, 'bold');
      doc.text(`${idx+1}. Checklist #${c.id} - ${new Date(c.createdAt).toLocaleDateString()}`, 14, y);
      y += 5;
      
      doc.setFont(undefined, 'normal');
      if(vehicle) doc.text(`Veículo: ${vehicle.brand} ${vehicle.model} (${vehicle.plate})`, 20, y);
      y += 5;
      if(user) doc.text(`Usuário: ${user.name}`, 20, y);
      y += 5;
      doc.text(`KM: ${c.km || 0} | Imagens: ${(c.images || []).length}`, 20, y);
      y += 5;
      doc.text(`Problemas: ${problems.length}`, 20, y);
      y += 5;
      
      if(problems.length > 0){
        doc.setFont(undefined, 'bold');
        doc.text('Itens com problema:', 20, y);
        y += 5;
        doc.setFont(undefined, 'normal');
        problems.forEach(p => {
          if(y > 270){
            doc.addPage();
            y = 20;
          }
          doc.text(`- ${p.item}`, 25, y);
          y += 4;
        });
      }
      
      y += 3;
    });
    
    doc.save('relatorio-checklists.pdf');
    showToast('Relatório PDF gerado com sucesso!');
  }

  // ---- Helpers ----
  // Função para registrar logs de auditoria
  async function addAuditLog(action, entity, entityId, details){
    const log = {
      action, // 'create', 'update', 'delete'
      entity, // 'vehicle', 'user', 'checklist'
      entityId,
      details, // objeto com dados relevantes
      userId: state.user ? state.user.id : null,
      username: state.user ? state.user.username : 'system',
      timestamp: Date.now()
    };
    await FleetDB.add('logs', log);
  }

  function escapeHtml(s){ if(!s) return ''; return String(s).replace(/[&"'<>]/g,c=>({'&':'&amp;','"':'&quot;','\'':'&#39;','<':'&lt;','>':'&gt;'}[c])); }
  function fileToDataURL(f){ return new Promise(r=>{ const rd=new FileReader(); rd.onload=()=>r(rd.result); rd.readAsDataURL(f); }); }
  function showToast(msg,timeout=3000){ const c=document.getElementById('toasts'); const t=document.createElement('div'); t.className='toast show'; t.textContent=msg; c.appendChild(t); setTimeout(()=>{ t.classList.remove('show'); t.style.opacity=0; setTimeout(()=>t.remove(),350); },timeout); }
  function resizeImageFile(file,maxWidth=800){ return new Promise((res,rej)=>{ const img=new Image(); const reader=new FileReader(); reader.onload=e=>{ img.onload=()=>{ const canvas=document.createElement('canvas'); const scale=Math.min(1,maxWidth/img.width); canvas.width=img.width*scale; canvas.height=img.height*scale; const ctx=canvas.getContext('2d'); ctx.drawImage(img,0,0,canvas.width,canvas.height); res(canvas.toDataURL('image/jpeg',0.8)); }; img.onerror=rej; img.src=e.target.result; }; reader.onerror=rej; reader.readAsDataURL(file); }); }
})();
