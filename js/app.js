// app.js - main application logic. Imports data and ui modules.
import { initializeData, getData, saveData } from './data.js';
import { formatDate, getProfileName, getFormName, getStockStatusBadge, getStockStatusName, getTrackingStatusBadge, getTrackingStatusName } from './ui.js';

function $(selector, ctx = document) { return ctx.querySelector(selector); }
function $all(selector, ctx = document) { return Array.from(ctx.querySelectorAll(selector)); }

/* -------------------
   FUNÇÃO CORRIGIDA
   CÁLCULO REAL DOS DIAS
-------------------- */
function getDaysToExpiry(dateStr) {
    // Corrige fuso e UTC
    const expiryDate = new Date(dateStr + "T23:59:59");
    const today = new Date();

    // Remover horas para evitar diferença de fuso
    today.setHours(0,0,0,0);

    return Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
}

/* -------------------
   Atualiza status automaticamente
-------------------- */
function recalculateLotStatuses() {
    const d = getData();
    let updated = false;

    d.lots.forEach(lot => {
        const days = getDaysToExpiry(lot.expiry);
        const newStatus = days <= 30 ? 'expiring' : 'active';

        if (newStatus !== lot.status) {
            lot.status = newStatus;
            updated = true;
        }
    });

    if (updated) saveData(d);
}

/* -------------------
   Navigation
-------------------- */
function setupNavigation() {
    $all('.sidebar-menu li').forEach(item => {
        item.addEventListener('click', function() {
            $all('.sidebar-menu li').forEach(li => li.classList.remove('active'));
            this.classList.add('active');
            const sectionName = this.dataset.section;
            $('.header h1').textContent = this.textContent.trim();
            $all('.section').forEach(s => s.classList.remove('active'));
            document.getElementById(sectionName).classList.add('active');
        });
    });
}

function setupTabs() {
    $all('.tab').forEach(tab => {
        tab.addEventListener('click', function() {
            $all('.tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            const tabId = this.dataset.tab;
            $all('.tab-content').forEach(c => c.classList.remove('active'));
            document.getElementById(tabId).classList.add('active');
        });
    });
}

/* -------------------
   Dashboard
-------------------- */
function loadDashboard() {
    const data = getData();
    $('#total-medicines').textContent = data.medicines.length;
    $('#expiring-lots').textContent = data.lots.filter(l => l.status === 'expiring').length;
    $('#active-deliveries').textContent = data.tracking.filter(t => t.status === 'in_transit').length;
    $('#stock-alerts').textContent = data.stock.filter(s => s.status === 'low').length;

    const tbody = $('#expiring-lots-table tbody');
    tbody.innerHTML = '';
    data.lots.filter(l => l.status === 'expiring').forEach(lot => {
        const med = data.medicines.find(m => m.id === lot.medicineId);
        const daysRemaining = getDaysToExpiry(lot.expiry);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${med.name}</td>
            <td>${lot.number}</td>
            <td>${formatDate(lot.expiry)}</td>
            <td>${daysRemaining} dias</td>
            <td><span class="badge badge-warning">Próximo do Vencimento</span></td>`;
        tbody.appendChild(tr);
    });
}

/* -------------------
   Users
-------------------- */
function loadUsers() {
    const data = getData();
    const tbody = $('#users-table tbody');
    tbody.innerHTML = '';
    data.users.forEach(u => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>${getProfileName(u.profile)}</td>
            <td><span class="badge ${u.status==='active'?'badge-success':'badge-danger'}">${u.status==='active'?'Ativo':'Inativo'}</span></td>
            <td>
                <button class="btn btn-primary btn-sm edit-user" data-id="${u.id}">Editar</button>
                <button class="btn btn-danger btn-sm delete-user" data-id="${u.id}">Excluir</button>
            </td>`;
        tbody.appendChild(tr);
    });

    $all('.edit-user').forEach(btn => btn.addEventListener('click', e => editUser(parseInt(e.target.dataset.id))));
    $all('.delete-user').forEach(btn => btn.addEventListener('click', e => deleteUser(parseInt(e.target.dataset.id))));
}

let editingUserId = null;
function showUserForm(user = null) {
    const form = $('#user-form');
    form.style.display = 'block';
    if (user) {
        $('#user-name').value = user.name;
        $('#user-email').value = user.email;
        $('#user-profile').value = user.profile;
        $('#user-status').value = user.status;
        editingUserId = user.id;
    } else {
        $('#user-name').value = '';
        $('#user-email').value = '';
        $('#user-profile').value = 'operator';
        $('#user-status').value = 'active';
        editingUserId = null;
    }
}
function hideUserForm() { $('#user-form').style.display = 'none'; editingUserId = null; }

function editUser(id) { 
    const d = getData(); 
    const user = d.users.find(u=>u.id===id); 
    showUserForm(user); 
}

function saveUser() {
    const d = getData();
    const name = $('#user-name').value.trim();
    const email = $('#user-email').value.trim();
    const profile = $('#user-profile').value;
    const status = $('#user-status').value;
    if (!name || !email) { alert('Preencha nome e email'); return; }

    if (editingUserId) {
        const idx = d.users.findIndex(u=>u.id===editingUserId);
        d.users[idx] = {...d.users[idx], name, email, profile, status};
    } else {
        const newId = d.users.length? Math.max(...d.users.map(u=>u.id))+1 : 1;
        d.users.push({id:newId, name, email, profile, status});
    }
    saveData(d);
    loadUsers();
    hideUserForm();
    alert('Usuário salvo com sucesso!');
}

function deleteUser(id) {
    if (!confirm('Tem certeza?')) return;
    const d = getData();
    d.users = d.users.filter(u=>u.id!==id);
    saveData(d);
    loadUsers();
    alert('Usuário excluído com sucesso!');
}

/* -------------------
   Medicines
-------------------- */
let editingMedicineId = null;

function loadMedicines() {
    const d = getData();
    const tbody = $('#medicines-table tbody');
    tbody.innerHTML = '';
    d.medicines.forEach(m=>{
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${m.name}</td>
            <td>${m.active}</td>
            <td>${m.manufacturer}</td>
            <td>${getFormName(m.form)}</td>
            <td>
                <button class="btn btn-primary btn-sm edit-medicine" data-id="${m.id}">Editar</button>
                <button class="btn btn-danger btn-sm delete-medicine" data-id="${m.id}">Excluir</button>
            </td>`;
        tbody.appendChild(tr);
    });

    $all('.edit-medicine').forEach(btn=>btn.addEventListener('click', e=>editMedicine(parseInt(e.target.dataset.id))));
    $all('.delete-medicine').forEach(btn=>btn.addEventListener('click', e=>deleteMedicine(parseInt(e.target.dataset.id))));
}

function showMedicineForm(m=null){
    const form = $('#medicine-form'); form.style.display='block';
    if(m){
        $('#medicine-name').value=m.name; 
        $('#medicine-active').value=m.active; 
        $('#medicine-manufacturer').value=m.manufacturer; 
        $('#medicine-form').value=m.form; 
        editingMedicineId=m.id; 
    }
    else { 
        $('#medicine-name').value=''; 
        $('#medicine-active').value=''; 
        $('#medicine-manufacturer').value=''; 
        $('#medicine-form').value='comprimido'; 
        editingMedicineId=null; 
    }
}

function hideMedicineForm(){ $('#medicine-form').style.display='none'; editingMedicineId=null; }

function editMedicine(id){ 
    const d=getData(); 
    const m=d.medicines.find(x=>x.id===id); 
    showMedicineForm(m); 
}

function saveMedicine(){
    const d=getData();
    const name=$('#medicine-name').value.trim(); 
    const active=$('#medicine-active').value.trim(); 
    const manufacturer=$('#medicine-manufacturer').value.trim(); 
    const form=$('#medicine-form').value;

    if(!name||!active){ alert('Preencha nome e princípio ativo'); return; }

    if(editingMedicineId){
        const idx=d.medicines.findIndex(x=>x.id===editingMedicineId);
        d.medicines[idx]={...d.medicines[idx], name, active, manufacturer, form};
    }
    else{
        const newId=d.medicines.length?Math.max(...d.medicines.map(x=>x.id))+1:1;
        d.medicines.push({id:newId, name, active, manufacturer, form});
    }
    saveData(d); 
    loadMedicines(); 
    loadLots(); 
    loadDashboard(); 
    hideMedicineForm(); 
    alert('Medicamento salvo com sucesso!');
}

function deleteMedicine(id){
    if(!confirm('Tem certeza que deseja excluir este medicamento?')) return;
    const d=getData();
    const associated=d.lots.filter(l=>l.medicineId===id);
    if(associated.length){ alert('Não é possível excluir: existem lotes associados.'); return; }
    d.medicines=d.medicines.filter(m=>m.id!==id); 
    saveData(d); 
    loadMedicines(); 
    loadDashboard(); 
    alert('Medicamento excluído com sucesso!');
}

/* -------------------
   Lots – CORRIGIDO
-------------------- */
let editingLotId=null;

function loadLots(){
    const d=getData();
    const tbody=$('#lots-table tbody'); 
    tbody.innerHTML='';

    const sel = $('#lot-medicine'); 
    sel.innerHTML='';
    d.medicines.forEach(m=>{ 
        const opt=document.createElement('option'); 
        opt.value=m.id; 
        opt.textContent=m.name; 
        sel.appendChild(opt); 
    });

    d.lots.forEach(l=>{
        const med=d.medicines.find(m=>m.id===l.medicineId);
        const tr=document.createElement('tr');

        tr.innerHTML = `
            <td>${med.name}</td>
            <td>${l.number}</td>
            <td>${formatDate(l.manufacture)}</td>
            <td>${formatDate(l.expiry)}</td>
            <td>
                <span class="badge ${l.status==='active'?'badge-success':'badge-warning'}">
                    ${l.status==='active'?'Ativo':'Próximo do Vencimento'}
                </span>
            </td>
            <td>
                <button class="btn btn-primary btn-sm edit-lot" data-id="${l.id}">Editar</button>
                <button class="btn btn-danger btn-sm delete-lot" data-id="${l.id}">Excluir</button>
            </td>`;

        tbody.appendChild(tr);
    });

    $all('.edit-lot').forEach(btn=>btn.addEventListener('click', e=>editLot(parseInt(e.target.dataset.id))));
    $all('.delete-lot').forEach(btn=>btn.addEventListener('click', e=>deleteLot(parseInt(e.target.dataset.id))));
}

function showLotForm(lot=null){
    const f=$('#lot-form'); 
    f.style.display='block';

    if(lot){
        $('#lot-medicine').value=lot.medicineId;
        $('#lot-number').value=lot.number;
        $('#lot-manufacture').value=lot.manufacture;
        $('#lot-expiry').value=lot.expiry;
        editingLotId=lot.id;
    }
    else {
        const d=getData();
        $('#lot-medicine').value = d.medicines.length?d.medicines[0].id:'';
        $('#lot-number').value='';
        $('#lot-manufacture').value='';
        $('#lot-expiry').value='';
        editingLotId=null;
    }
}

function hideLotForm(){ 
    $('#lot-form').style.display='none'; 
    editingLotId=null; 
}

function editLot(id){ 
    const d=getData(); 
    const lot=d.lots.find(x=>x.id===id); 
    showLotForm(lot); 
}

function saveLot(){
    const d=getData();

    const medicineId=parseInt($('#lot-medicine').value); 
    const number=$('#lot-number').value.trim(); 
    const manufacture=$('#lot-manufacture').value; 
    const expiry=$('#lot-expiry').value;

    const daysToExpiry = getDaysToExpiry(expiry);
    const status = daysToExpiry <= 30 ? 'expiring' : 'active';

    if(editingLotId){
        const idx=d.lots.findIndex(x=>x.id===editingLotId);
        d.lots[idx]={...d.lots[idx], medicineId, number, manufacture, expiry, status};
    }
    else{
        const newId=d.lots.length?Math.max(...d.lots.map(x=>x.id))+1:1;
        d.lots.push({id:newId, medicineId, number, manufacture, expiry, status});
    }

    saveData(d); 
    loadLots(); 
    loadDashboard(); 
    hideLotForm(); 
    alert('Lote salvo com sucesso!');
    loadStock();
}

function deleteLot(id){
    if(!confirm('Tem certeza que deseja excluir este lote?')) return;
    const d=getData();
    const assoc = d.stock.filter(s=>s.lotId===id);
    if(assoc.length){ alert('Não é possível excluir: existem registros de estoque associados.'); return; }
    d.lots=d.lots.filter(l=>l.id!==id); 
    saveData(d); 
    loadLots(); 
    loadDashboard(); 
    alert('Lote excluído com sucesso!');
}

/* -------------------
   Stock
-------------------- */
function loadStock(){
    const d=getData();
    const tbody=$('#stock-table tbody'); 
    tbody.innerHTML='';

    const stockLotSelect=$('#stock-lot'); 
    const outLotSelect=$('#out-lot');
    stockLotSelect.innerHTML=''; 
    outLotSelect.innerHTML='';

    d.lots.forEach(l=>{
        const med = d.medicines.find(m=>m.id===l.medicineId);

        const opt1=document.createElement('option'); 
        opt1.value=l.id; 
        opt1.textContent=`${med.name} - ${l.number}`; 
        stockLotSelect.appendChild(opt1);

        const opt2=document.createElement('option'); 
        opt2.value=l.id; 
        opt2.textContent=`${med.name} - ${l.number}`; 
        outLotSelect.appendChild(opt2);
    });

    d.stock.forEach(s=>{
        const lot=d.lots.find(l=>l.id===s.lotId); 
        const med=d.medicines.find(m=>m.id===lot.medicineId);
        const tr=document.createElement('tr');
        tr.innerHTML=`
            <td>${med.name}</td>
            <td>${lot.number}</td>
            <td>${s.quantity}</td>
            <td>${s.location}</td>
            <td><span class="badge ${getStockStatusBadge(s.status)}">${getStockStatusName(s.status)}</span></td>`;
        tbody.appendChild(tr);
    });
}

function saveStockIn(){
    const d=getData();
    const lotId=parseInt($('#stock-lot').value); 
    const quantity=parseInt($('#stock-quantity').value); 
    const location=$('#stock-location').value; 
    const rfid=$('#stock-rfid').value;

    if(!quantity || quantity<=0){ alert('Quantidade inválida'); return; }

    const existing = d.stock.find(s=>s.lotId===lotId);
    if(existing){ 
        existing.quantity += quantity; 
        existing.location = location || existing.location; 
        existing.rfid = rfid || existing.rfid; 
    }
    else{ 
        const id = d.stock.length?Math.max(...d.stock.map(s=>s.id))+1:1; 
        d.stock.push({id, lotId, quantity, location, rfid, status:'normal'}); 
    }

    saveData(d); 
    loadStock(); 
    alert('Entrada de estoque registrada com sucesso!'); 
    $('#stock-quantity').value=''; 
    $('#stock-location').value=''; 
    $('#stock-rfid').value='';
}

function saveStockOut(){
    const d=getData(); 
    const lotId=parseInt($('#out-lot').value); 
    const quantity=parseInt($('#out-quantity').value); 
    const destination=$('#out-destination').value; 
    const reason=$('#out-reason').value;

    const stock = d.stock.find(s=>s.lotId===lotId);
    if(!stock || stock.quantity < quantity){ 
        alert('Estoque insuficiente para realizar esta saída.'); 
        return; 
    }

    stock.quantity -= quantity;
    if(stock.quantity <= 10) stock.status = 'low';

    saveData(d); 
    loadStock(); 
    loadDashboard(); 
    alert('Saída de estoque registrada com sucesso!'); 
    $('#out-quantity').value='';
}

/* -------------------
   Tracking
-------------------- */
function loadTracking(){
    const d=getData();
    $('#active-tracking').textContent = d.tracking.filter(t=>t.status==='in_transit').length;
    $('#completed-tracking').textContent = d.tracking.filter(t=>t.status==='delivered').length;
    $('#problem-tracking').textContent = d.tracking.filter(t=>t.status==='problem').length;

    const tbody=$('#tracking-table tbody'); 
    tbody.innerHTML='';

    d.tracking.forEach(t=>{
        const med = d.medicines.find(m=>m.id===t.medicineId);
        const tr=document.createElement('tr');

        tr.innerHTML=`
            <td>${t.rfid}</td>
            <td>${med.name}</td>
            <td>${t.destination}</td>
            <td><span class="badge ${getTrackingStatusBadge(t.status)}">${getTrackingStatusName(t.status)}</span></td>
            <td>${t.lastUpdate}</td>
            <td><button class="btn btn-primary btn-sm">Detalhes</button></td>`;

        tbody.appendChild(tr);
    });
}

/* -------------------
   Reports
-------------------- */
function loadReports(){
    const d=getData();
    const tbody=$('#reports-table tbody'); 
    tbody.innerHTML='';

    d.reports.forEach(r=>{
        const med=d.medicines.find(m=>m.id===r.medicineId); 
        const lot=d.lots.find(l=>l.id===r.lotId);

        const tr=document.createElement('tr');

        tr.innerHTML=`
            <td>${formatDate(r.date)}</td>
            <td>${med.name}</td>
            <td>${lot.number}</td>
            <td>${r.compliance==='conforme'?'Conforme':'Não Conforme'}</td>
            <td>${r.responsible}</td>
            <td><span class="badge ${r.status==='approved'?'badge-success':'badge-warning'}">${r.status==='approved'?'Aprovado':'Pendente'}</span></td>`;

        tbody.appendChild(tr);
    });
}

/* -------------------
   Events
-------------------- */
function setupFormEvents(){
    $('#add-user-btn').addEventListener('click', ()=>showUserForm());
    $('#save-user').addEventListener('click', saveUser);
    $('#cancel-user').addEventListener('click', hideUserForm);

    $('#add-medicine-btn').addEventListener('click', ()=>showMedicineForm());
    $('#save-medicine').addEventListener('click', saveMedicine);
    $('#cancel-medicine').addEventListener('click', hideMedicineForm);

    $('#add-lot-btn').addEventListener('click', ()=>showLotForm());
    $('#save-lot').addEventListener('click', saveLot);
    $('#cancel-lot').addEventListener('click', hideLotForm);

    $('#save-stock-in').addEventListener('click', saveStockIn);
    $('#save-stock-out').addEventListener('click', saveStockOut);
}

/* -------------------
   Start
-------------------- */
document.addEventListener('DOMContentLoaded', ()=>{
    initializeData();

    // Corrigir automaticamente status dos lotes
    recalculateLotStatuses();

    setupNavigation();
    setupTabs();
    setupFormEvents();

    loadDashboard();
    loadUsers();
    loadMedicines();
    loadLots();
    loadStock();
    loadTracking();
    loadReports();
});
