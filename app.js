const KEY = "daftar_v1_data";
const fmt = n => new Intl.NumberFormat("ar-IQ").format(Math.round(Number(n)||0)) + " د.ع";
const today = () => new Date().toISOString().slice(0,10);
const emptyData = () => ({transactions:[],debts:[],budgets:[]});
let state = loadData();
function loadData(){try{return {...emptyData(),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return emptyData()}}
function save(){localStorage.setItem(KEY,JSON.stringify(state));renderAll()}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function sum(arr,fn){return arr.reduce((a,x)=>a+fn(x),0)}
function monthKey(d){return (d||"").slice(0,7)}
function transactionsTotals(list=state.transactions){return {income:sum(list.filter(x=>x.type==="income"),x=>x.amount),expense:sum(list.filter(x=>x.type==="expense"),x=>x.amount)}}
function setText(id,value){document.getElementById(id).textContent=value}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function transactionRows(list){if(!list.length)return '<p class="empty">لا توجد معاملات مسجلة.</p>';return `<table class="data-table"><thead><tr><th>الوصف</th><th>التصنيف</th><th>التاريخ</th><th>المبلغ</th><th>إجراء</th></tr></thead><tbody>${list.map(x=>`<tr><td>${esc(x.description)}</td><td><span class="tag">${esc(x.category)}</span></td><td>${esc(x.date)}</td><td class="${x.type==="income"?"positive":""}">${x.type==="income"?"+":"−"} ${fmt(x.amount)}</td><td><button class="text-btn" data-delete-transaction="${x.id}">حذف</button></td></tr>`).join("")}</tbody></table>`}
function renderDashboard(){
 const t=transactionsTotals(),balance=t.income-t.expense,owed=sum(state.debts.filter(d=>d.direction==="owed"),d=>d.amount);
 setText("stat-balance",fmt(balance));setText("stat-income",fmt(t.income));setText("stat-expense",fmt(t.expense));setText("stat-debt",fmt(owed));
 const month=monthKey(today()),mt=transactionsTotals(state.transactions.filter(x=>monthKey(x.date)===month));
 setText("month-income",fmt(mt.income));setText("month-expense",fmt(mt.expense));
 const pct=mt.income?Math.min(100,mt.expense/mt.income*100):0;document.getElementById("expense-progress").style.width=pct+"%";
 setText("month-hint",mt.income?`استهلكت ${Math.round(pct)}٪ من دخلك المسجل هذا الشهر.`:"سجّل معاملاتك حتى يظهر ملخصك.");
 document.getElementById("recent-list").innerHTML=transactionRows([...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5));
}
function renderTransactions(){
 const q=(document.getElementById("transaction-search").value||"").toLowerCase(),type=document.getElementById("type-filter").value;
 const list=[...state.transactions].filter(x=>(type==="all"||x.type===type)&&(`${x.description} ${x.category}`).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
 document.getElementById("transactions-list").innerHTML=transactionRows(list);
}
function renderDebts(){
 const owed=sum(state.debts.filter(d=>d.direction==="owed"),d=>d.amount),owned=sum(state.debts.filter(d=>d.direction==="owned"),d=>d.amount);
 setText("debt-owed",fmt(owed));setText("debt-owned",fmt(owned));
 const el=document.getElementById("debts-list");
 el.innerHTML=state.debts.length?`<table class="data-table"><thead><tr><th>الشخص/الجهة</th><th>النوع</th><th>المبلغ</th><th>الاستحقاق</th><th>إجراء</th></tr></thead><tbody>${state.debts.map(d=>`<tr><td>${esc(d.person)}<br><small>${esc(d.note||"")}</small></td><td>${d.direction==="owed"?"عليّ":"لي"}</td><td>${fmt(d.amount)}</td><td>${esc(d.due||"—")}</td><td><button class="text-btn" data-delete-debt="${d.id}">حذف</button></td></tr>`).join("")}</tbody></table>`:'<p class="empty">لا توجد ديون مسجلة.</p>';
}
function renderBudgets(){
 const el=document.getElementById("budgets-list");
 el.innerHTML=state.budgets.length?state.budgets.map(b=>{const spent=sum(state.transactions.filter(t=>t.type==="expense"&&t.category===b.category&&monthKey(t.date)===monthKey(today())),t=>t.amount),pct=Math.min(100,spent/b.limit*100);return `<article class="budget-card"><h3>${esc(b.category)}</h3><strong>${fmt(spent)}</strong><p>من ${fmt(b.limit)} هذا الشهر</p><div class="progress-track"><span style="width:${pct}%"></span></div><p>${Math.round(pct)}٪ من الحد · ${spent>b.limit?"تجاوزت الميزانية":"ضمن الميزانية"}</p><button class="text-btn" data-delete-budget="${b.id}">حذف الميزانية</button></article>`}).join(""):'<div class="panel"><p class="empty">لا توجد ميزانيات. أنشئ أول ميزانية لتحديد سقف إنفاقك.</p></div>';
}
function renderReports(){
 const t=transactionsTotals(),expenses=state.transactions.filter(x=>x.type==="expense"),cats={};
 expenses.forEach(x=>cats[x.category]=(cats[x.category]||0)+x.amount);
 setText("report-balance",fmt(t.income-t.expense));setText("report-count",state.transactions.length);setText("report-average",fmt(expenses.length?t.expense/expenses.length:0));setText("report-budgets",state.budgets.length);
 const max=Math.max(1,...Object.values(cats));const el=document.getElementById("category-report");
 el.innerHTML=Object.keys(cats).length?Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="category-row"><span>${esc(k)}</span><div class="progress-track"><span style="display:block;width:${v/max*100}%;height:100%;background:var(--gold)"></span></div><b>${fmt(v)}</b></div>`).join(""):'<p class="empty">لا توجد بيانات كافية بعد.</p>';
}
function renderAll(){renderDashboard();renderTransactions();renderDebts();renderBudgets();renderReports()}
const titles={dashboard:"لوحة التحكم",transactions:"المعاملات",debts:"الديون",budgets:"الميزانيات",reports:"التقارير",settings:"الإعدادات"};
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));setText("page-title",titles[name]||"دفتر");}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.goto)));
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>document.getElementById(b.dataset.open).showModal()));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
document.getElementById("transaction-form").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target);state.transactions.push({id:uid(),type:f.get("type"),amount:Number(f.get("amount")),description:f.get("description").trim(),category:f.get("category"),date:f.get("date")});save();e.target.closest("dialog").close();e.target.reset();e.target.elements.date.value=today();toast("تم حفظ المعاملة بنجاح")});
document.getElementById("debt-form").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target);state.debts.push({id:uid(),direction:f.get("direction"),person:f.get("person").trim(),amount:Number(f.get("amount")),note:f.get("note"),due:f.get("due")});save();e.target.closest("dialog").close();e.target.reset();toast("تم حفظ الدين")});
document.getElementById("budget-form").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target),category=f.get("category");if(state.budgets.some(b=>b.category===category)){toast("توجد ميزانية لهذا التصنيف بالفعل");return}state.budgets.push({id:uid(),category,limit:Number(f.get("limit"))});save();e.target.closest("dialog").close();e.target.reset();toast("تم إنشاء الميزانية")});
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-delete-transaction]");if(t&&confirm("حذف هذه المعاملة؟")){state.transactions=state.transactions.filter(x=>x.id!==t.dataset.deleteTransaction);save();toast("تم حذف المعاملة")}
 const d=e.target.closest("[data-delete-debt]");if(d&&confirm("حذف هذا الدين؟")){state.debts=state.debts.filter(x=>x.id!==d.dataset.deleteDebt);save();toast("تم حذف الدين")}
 const b=e.target.closest("[data-delete-budget]");if(b&&confirm("حذف هذه الميزانية؟")){state.budgets=state.budgets.filter(x=>x.id!==b.dataset.deleteBudget);save();toast("تم حذف الميزانية")}
});
document.getElementById("transaction-search").addEventListener("input",renderTransactions);document.getElementById("type-filter").addEventListener("change",renderTransactions);
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
document.getElementById("backup-btn").addEventListener("click",()=>download("daftar-backup.json",JSON.stringify(state,null,2),"application/json"));
document.getElementById("restore-input").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.transactions)||!Array.isArray(data.debts)||!Array.isArray(data.budgets))throw Error();state=data;save();toast("تمت استعادة النسخة")}catch{alert("الملف غير صالح أو ليس نسخة دفتر") }e.target.value=""});
document.getElementById("clear-btn").addEventListener("click",()=>{if(confirm("هل أنت متأكد؟ سيتم حذف جميع بيانات دفتر من هذا المتصفح.")){state=emptyData();save();toast("تم حذف جميع البيانات")}});
document.getElementById("export-btn").addEventListener("click",()=>{const rows=[["النوع","الوصف","التصنيف","المبلغ","التاريخ"],...state.transactions.map(t=>[t.type==="income"?"دخل":"مصروف",t.description,t.category,t.amount,t.date])];const csv="\uFEFF"+rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");download("daftar-transactions.csv",csv,"text/csv;charset=utf-8")});
document.getElementById("today-label").textContent=new Intl.DateTimeFormat("ar-IQ",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
document.querySelectorAll('input[name="date"]').forEach(x=>x.value=today());
renderAll();