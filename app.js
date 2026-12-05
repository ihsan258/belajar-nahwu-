const uid=()=>window.crypto&&crypto.randomUUID?crypto.randomUUID():"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const DB_KEY="rifq.accounts.v1", ACTIVE_KEY="rifq.active.v1";
const view=$("#view"), overlay=$("#overlay-root");
let lessons=[], currentLesson=null, quizState=null, activeTab="home", searchTerm="";
let homeContentMode="greeting";
let completedExpanded=false;
let accounts=read(DB_KEY,[]), activeId=localStorage.getItem(ACTIVE_KEY), profileMenu=false;
let installPrompt=null;
const palettes=["#b9efd5","#ffb8dc","#ffda55","#c9c9ff","#b8e8f1","#f6d3a9"];
const dictionary=[
["Kalam","الْكَلَامُ","Lafaz yang tersusun, memberikan makna sempurna, dan menggunakan bahasa Arab."],
["Isim","الاسْمُ","Kata yang menunjukkan makna tanpa terikat dengan waktu."],
["Fi'il","الْفِعْلُ","Kata yang menunjukkan pekerjaan atau kejadian dan berkaitan dengan waktu."],
["Huruf","الْحَرْفُ","Kata yang tidak menerima tanda isim maupun tanda fi'il."],
["I'rab","الإِعْرَابُ","Perubahan akhir kata karena perbedaan amil yang memengaruhinya."],
["Rafa'","الرَّفْعُ","Salah satu keadaan i'rab; tanda asalnya dhammah."],
["Nashab","النَّصْبُ","Salah satu keadaan i'rab; tanda asalnya fathah."],
["Jar / Khafadh","الْخَفْضُ","Keadaan i'rab khusus isim; tanda asalnya kasrah."],
["Jazm","الْجَزْمُ","Keadaan i'rab khusus fi'il mudhari'."],
["Amil","الْعَامِلُ","Faktor yang memengaruhi keadaan i'rab suatu kata."],
["Fa'il","الْفَاعِلُ","Isim marfu' yang menunjukkan pelaku pekerjaan."],
["Mubtada'","الْمُبْتَدَأُ","Isim marfu' yang biasanya berada di awal jumlah ismiyyah."],
["Khabar","الْخَبَرُ","Bagian yang menyempurnakan makna mubtada'."],
["Na'at","النَّعْتُ","Kata yang mengikuti man'ut untuk menjelaskan sifatnya."],
["Idhafah","الْإِضَافَةُ","Susunan dua isim yang terdiri dari mudhaf dan mudhaf ilaih."]
];
function read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
const unitOf=l=>[...new Set(lessons.map(x=>x.section))].indexOf(l.section)+1;
const fmt=t=>esc(t).replace(/[\u0600-\u06FF]+(?:[\s\u060C]+[\u0600-\u06FF]+)*/g,m=>`<span class="ar-in">${m}</span>`);
const PUJI=["Masya Allah, benar, {n}!","Tepat sekali!","Mantap, {n}!","Betul! Pertahankan."],HIBUR=["Belum tepat, {n}. Tidak apa-apa.","Hampir! Perhatikan penjelasannya.","Santai, {n}. Salah itu bagian dari belajar."];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dayKey=(d=new Date())=>d.toLocaleDateString("sv-SE");
const LONCAT=["Yakin nih, {n}?","Awas kepleset, bre. Dasarnya dulu biar mantap.","Pelan-pelan, {n}. Yang dilewati nanti tetap menunggu."];
const curStreak=s=>{const t=dayKey(),y=dayKey(new Date(Date.now()-864e5));return s.lastDay===t||s.lastDay===y?(s.streak||0):0};
function weekDays(s){const n=new Date(),mon=new Date(n);mon.setDate(n.getDate()-((n.getDay()+6)%7));return["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map((l,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);const k=dayKey(d);return{l,on:!!(s.days||{})[k],today:k===dayKey()}})}
function tryOpen(id){
 id=Number(id);const d=state().done,nx=lessons.find(l=>!d.includes(l.id)),skip=lessons.filter(l=>l.id<id&&!d.includes(l.id));
 if(nx&&id>nx.id&&!d.includes(id)){
  modal("Ente yakin, bre?",`<p style="color:var(--muted);font-size:13px;line-height:1.6;margin:0 0 6px">${esc(pick(LONCAT).replace("{n}",account().name))} Masih ada ${skip.length} materi sebelum ini yang belum selesai.</p>`,[
   {label:"Balik dulu",class:"btn ghost",action:()=>{closeModal();openLesson(nx.id)}},
   {label:"Gas, loncat",class:"btn blue",action:()=>{closeModal();const s=state();s.skipped=[...new Set([...(s.skipped||[]),...skip.map(l=>l.id)])];saveState(s);openLesson(id)}}]);return}
 openLesson(id);
}
function bumpStreak(s){s.days=s.days||{};s.days[dayKey()]=1;const t=dayKey(),y=dayKey(new Date(Date.now()-864e5));if(s.lastDay!==t){s.streak=s.lastDay===y?(s.streak||0)+1:1;s.lastDay=t}}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function account(){return accounts.find(a=>a.id===activeId)}
function state(){let a=account();return a?.data||{done:[],scores:{},wrong:[],streak:1,xp:0}}
function saveState(next){const a=account();if(!a)return;a.data=next;persistAccounts()}
function persistAccounts(){write(DB_KEY,accounts)}
function initials(name){return (name||"S").trim().charAt(0).toUpperCase()}
function profileAvatar(a=account(),size=""){
 const src=a?.avatar||"assets/avatar.png";
 return `<img class="profile-avatar ${size}" src="${src}" alt="Foto profil ${esc(a?.name||"pengguna")}">`;
}
function toast(msg){const old=$(".toast");if(old)old.remove();const el=document.createElement("div");el.className="toast";el.textContent=msg;document.body.append(el);setTimeout(()=>el.remove(),2600)}
function icons(){if(window.lucide)lucide.createIcons()}
function passwordInput(id,{autocomplete="off",placeholder="",minlength}={}){
 return `<div class="password-input-wrap"><input id="${esc(id)}" type="password" autocomplete="${esc(autocomplete)}" placeholder="${esc(placeholder)}" ${minlength?`minlength="${minlength}"`:""}><button class="password-toggle" type="button" data-password-toggle aria-label="Tampilkan kata sandi" aria-pressed="false"><i data-lucide="eye"></i></button></div>`;
}
function activeLessons(){const d=state().done;return lessons.filter(l=>!d.includes(l.id))}
function setNav(tab){
 const next=tab==="practice"?"learn":tab;
 if(next===activeTab)return;
 homeContentMode=next==="home"?"quote":"greeting";
 activeTab=next;render();
}
function setCrumb(txt){document.body.classList.toggle("quiz-mode",activeTab==="quiz");$("#breadcrumb").innerHTML=esc(txt).replace(" / "," <span>/</span> ")}
function syncAccount(){
 const a=account();
 $("#accountName").textContent=a?.name||"Santri";
 const dot=$("#accountInitial");
 if(dot)dot.innerHTML=a?.avatar?`<img src="${a.avatar}" alt="">`:initials(a?.name);
 const brandName=$("#brandName");if(brandName)brandName.textContent=a?.name||"Belajar Nahwu";
 const brandAvatar=$("#brandAvatar");if(brandAvatar)brandAvatar.innerHTML=a?.avatar?`<img src="${a.avatar}" alt="">`:`<span>ن</span>`;
}
function setTheme(){const t=localStorage.getItem("rifq.theme")||"light";document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;document.querySelector('meta[name="theme-color"]').content=t==="dark"?"#111126":"#f4f5fa";$("#themeToggle").innerHTML=t==="dark"?'<i data-lucide="sun"></i>':'<i data-lucide="moon"></i>';icons()}
function markdown(md){
 const lines=String(md||"").replace(/\r/g,"").split("\n");let out="",list=null,table=[];
 const flushList=()=>{if(list){out+=`</${list}>`;list=null}};
 const flushTable=()=>{if(table.length){const rows=table.filter(x=>!/^[-:\s|]+$/.test(x));if(rows.length){out+="<table>";rows.forEach((r,i)=>{const cells=r.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim());out+=`<tr>${cells.map(c=>i===0?`<th>${inline(c)}</th>`:`<td>${inline(c)}</td>`).join("")}</tr>`});out+="</table>"}table=[]}};
 for(let i=0;i<lines.length;i++){
  let s=lines[i].trim();
  if(s.startsWith("|")){flushList();table.push(s);continue}else flushTable();
  if(!s){flushList();continue}
  if(/^#{1,4}\s/.test(s)){flushList();const n=s.match(/^#+/)[0].length;out+=`<h${Math.min(n+1,4)}>${inline(s.replace(/^#+\s*/,""))}</h${Math.min(n+1,4)}>`;continue}
  if(/^[-*]\s/.test(s)){if(list!=="ul"){flushList();list="ul";out+="<ul>"}out+=`<li>${inline(s.replace(/^[-*]\s/,""))}</li>`;continue}
  if(/^\d+[.)]\s/.test(s)){if(list!=="ol"){flushList();list="ol";out+="<ol>"}out+=`<li>${inline(s.replace(/^\d+[.)]\s/,""))}</li>`;continue}
  flushList();
  if(/^---+$/.test(s)){out+="<hr>";continue}
  if(/^[\u0600-\u06FF\s،؛.!؟:()]+$/.test(s)&&/[\u0600-\u06FF]/.test(s)){out+=`<div class="arabic-line" lang="ar" dir="rtl">${esc(s)}</div>`;continue}
  out+=`<p>${inline(s)}</p>`;
 }
 flushList();flushTable();return out;
}
function inline(s){return esc(s).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>").replace(/`([^`]+)`/g,"<code>$1</code>").replace(/[\u0600-\u06FF]+(?:[\s\u060C]+[\u0600-\u06FF]+)*/g,m=>`<span class="ar-in">${m}</span>`)}
function greeting(name){const h=new Date().getHours();const greet=h<10?"Selamat pagi":h<15?"Selamat siang":h<18?"Selamat sore":"Selamat malam";return `${greet} ${name}`}
const HOME_QUOTES=[
 {text:"Ilmu adalah cahaya yang dengannya seseorang dapat membedakan antara kebenaran dan kebatilan.",author:"Syekh Shalih Al-Fauzan"},
 {text:"Ilmu bukanlah banyaknya riwayat, melainkan cahaya yang Allah letakkan di dalam hati.",author:"Imam Malik"},
 {text:"Anak-anak hidup dan tumbuh sesuai kodratnya sendiri. Pendidik hanya dapat merawat dan menuntun tumbuhnya kodrat itu.",author:"Ki Hajar Dewantara"},
 {text:"Ilmu itu lebih baik daripada harta. Ilmu menjagamu, sedangkan engkau harus menjaga harta.",author:"Ali bin Abi Thalib"},
 {text:"Ilmu adalah apa yang bermanfaat, bukan sekadar apa yang dihafal.",author:"Imam Asy-Syafi'i"},
 {text:"Barang siapa menempuh jalan untuk mencari ilmu, Allah akan memudahkan baginya jalan menuju surga.",author:"Imam Muslim"},
 {text:"Sesungguhnya ilmu itu diperoleh dengan belajar.",author:"Imam Al-Bukhari"},
 {text:"Pendidikan adalah tuntunan di dalam hidup tumbuhnya anak-anak.",author:"Ki Hajar Dewantara"},
 {text:"Janganlah engkau merasa cukup dengan ilmu yang telah engkau miliki.",author:"Syekh Abdurrazzaq Al-Badr"},
 {text:"Barang siapa menginginkan dunia, hendaklah dengan ilmu. Barang siapa menginginkan akhirat, hendaklah dengan ilmu.",author:"Imam Asy-Syafi'i"},
 {text:"Ilmu harus didahulukan sebelum perkataan dan perbuatan.",author:"Imam Al-Bukhari"},
 {text:"Kalau hidup sekadar hidup, babi di hutan juga hidup. Kalau bekerja sekadar bekerja, kera juga bekerja.",author:"Buya Hamka"},
 {text:"Jadilah orang yang berilmu, atau orang yang belajar, atau orang yang mendengarkan ilmu, atau orang yang mencintai ilmu. Jangan menjadi golongan kelima sehingga engkau binasa.",author:"Imam Malik"},
 {text:"Orang yang tidak pernah melakukan kesalahan adalah orang yang tidak pernah mencoba sesuatu yang baru.",author:"B.J. Habibie"},
 {text:"Ilmu tidak akan memberikan sebagian darinya kepadamu sampai engkau memberikan seluruh kesungguhanmu kepadanya.",author:"Imam Abu Yusuf"},
 {text:"Ilmu adalah warisan para nabi.",author:"Syekh Abdul Aziz bin Baz"},
 {text:"Barang siapa tidak tahan dengan lelahnya belajar, maka ia harus tahan dengan perihnya kebodohan.",author:"Imam Asy-Syafi'i"},
 {text:"Menuntut ilmu merupakan kewajiban bagi setiap muslim.",author:"Imam Muslim"},
 {text:"Janganlah engkau tergesa-gesa dalam menuntut ilmu, karena ilmu membutuhkan kesabaran dan ketekunan.",author:"Imam An-Nawawi"},
 {text:"Ing ngarso sung tulodo, ing madya mangun karso, tut wuri handayani.",author:"Ki Hajar Dewantara"},
 {text:"Ilmu lebih baik daripada ibadah sunah, dan sebaik-baik agama kalian adalah sikap wara'.",author:"Imam Abu Hanifah"},
 {text:"Ilmu harus diamalkan, karena ilmu tanpa amal tidak akan memberikan manfaat yang sempurna.",author:"Syekh Shalih Al-Utsaimin"},
 {text:"Apabila Allah menghendaki kebaikan bagi seseorang, Dia akan memberinya pemahaman dalam agama.",author:"Syekh Abdul Aziz bin Baz"},
 {text:"Barang siapa menempuh jalan untuk mencari ilmu, maka ia sedang menempuh jalan menuju kemuliaan.",author:"Imam Ahmad bin Hanbal"},
 {text:"Pendidikan bukan hanya tentang memperoleh pengetahuan, tetapi juga membangun karakter dan kepribadian.",author:"Ki Hajar Dewantara"},
 {text:"Janganlah engkau menuntut ilmu untuk berdebat dengan orang-orang bodoh.",author:"Imam An-Nawawi"},
 {text:"Sesungguhnya ilmu itu bukanlah dengan banyaknya riwayat, melainkan dengan rasa takut kepada Allah.",author:"Imam Malik"},
 {text:"Ilmu adalah sesuatu yang lebih baik daripada kekayaan, karena ilmu akan menjagamu.",author:"Ali bin Abi Thalib"},
 {text:"Perhatikanlah ilmu, karena mempelajarinya karena Allah adalah ibadah.",author:"Syekh Shalih Al-Fauzan"},
 {text:"Kesuksesan bukanlah akhir dari perjalanan, melainkan awal dari tanggung jawab yang lebih besar.",author:"B.J. Habibie"}
];

function render(){
 if(!account()){showOnboarding();return}
 $("#app").style.display="";$("#app").classList.remove("hidden");
 syncAccount();setTheme();
 $$(".nav-item,.mobile-nav button").forEach(b=>b.classList.toggle("active",b.dataset.nav===activeTab));
 const names={home:"Beranda",learn:"Belajar / Materi dan latihan",dictionary:"Kamus istilah / Nahwu",profile:"Profil / Pengaturan"};
 setCrumb(names[activeTab]||"Belajar");
 if(activeTab==="home")homeView();
 else if(activeTab==="learn")learnView();
  else if(activeTab==="dictionary")dictionaryView();
 else if(activeTab==="profile")profileView();
 icons();
}
function homeView(){
 const d=state().done,percent=Math.round(d.length/lessons.length*100),next=lessons.find(l=>!d.includes(l.id))||lessons[0];
 const completed=d.map(id=>lessons.find(l=>l.id===id)).filter(Boolean);
 const st0=state(),wk=weekDays(st0),wn=wk.filter(x=>x.on).length,did=wk.some(x=>x.on&&x.today);
 const firstHomeVisit=st0.homeVisits===0,showQuote=!firstHomeVisit&&homeContentMode==="quote";
 const quoteIndex=Number.isInteger(st0.homeQuoteIndex)?st0.homeQuoteIndex:0,quote=HOME_QUOTES[quoteIndex%HOME_QUOTES.length];
 const quoteSizeClass=quote.text.length<65?"hero-quote-short":quote.text.length<125?"hero-quote-medium":"hero-quote-long";
 if(firstHomeVisit){st0.homeVisits=1;saveState(st0)}
 else if(showQuote){st0.homeQuoteIndex=(quoteIndex+1)%HOME_QUOTES.length;saveState(st0)}
 const target=`<section class="panel target"><div class="target-head"><div><h2 class="panel-title">Target belajar</h2><p class="panel-sub">${did?"Hari ini sudah belajar. Mantap!":"Belum belajar hari ini. Satu materi sudah cukup."}</p></div><span class="streak-chip"><i data-lucide="flame"></i>${curStreak(st0)} hari</span></div><div class="week">${wk.map(x=>`<div class="wd ${x.on?"on":""} ${x.today?"today":""}"><i>${x.on?"✓":""}</i><small>${x.l}</small></div>`).join("")}</div><div class="progress-caption"><span>Target minggu ini</span><b>${wn}/5 hari</b></div><div class="progress-track"><i style="width:${Math.min(100,wn/5*100)}%"></i></div></section>`;
 view.innerHTML=`
 <section class="hero ${firstHomeVisit?"hero-first-visit":""} ${showQuote?`hero-quote-mode ${quoteSizeClass}`:""}"><div class="hero-copy"><div class="eyebrow">MATAN AL-AJRUMIYYAH · RUANG BELAJAR</div>${firstHomeVisit?`<h1>Assalamualaikum, ${esc(account().name)}!</h1><p class="hero-welcome">Ahlan wa sahlan!</p>`:showQuote?`<blockquote class="hero-quote"><span>${esc(quote.text)}”</span><cite>~${esc(quote.author)}~</cite></blockquote>`:`<h1>${esc(greeting(account().name))}<br>Boleh nih lanjutin belajar nahwunya.</h1>`}<button class="hero-cta" data-open="${next.id}">${firstHomeVisit?"Mulai belajar":"Lanjut belajar"} <i data-lucide="arrow-up-right"></i></button></div><img class="hero-avatar" src="assets/avatar.png" alt="Ilustrasi belajar nahwu"></section>
 <div class="stats">
  <div class="stat-card"><div class="stat-icon blue"><i data-lucide="book-check"></i></div><div><strong>${d.length}<small style="font-size:12px;color:var(--muted)"> / ${lessons.length}</small></strong><span>Materi selesai</span></div></div>
  <div class="stat-card"><div class="stat-icon yellow"><i data-lucide="sparkles"></i></div><div><strong>${state().xp||0}</strong><span>Total poin belajar</span></div></div>
  <div class="stat-card"><div class="stat-icon mint"><i data-lucide="chart-no-axes-column-increasing"></i></div><div><strong>${percent}%</strong><span>Progres belajar</span></div></div>
 </div>
 ${target}
 <div class="grid-two">
  <section class="panel"><h2 class="panel-title">Lanjutkan perjalanan</h2><p class="panel-sub">Materi berikutnya yang bisa kamu pelajari.</p>
   <div class="lesson-row"><div class="lesson-number">${String(next.id).padStart(2,"0")}</div><div class="lesson-meta"><b>${fmt(next.title)}</b><small>${esc(next.section)}</small></div><button class="round-action" data-open="${next.id}" aria-label="Buka materi"><i data-lucide="arrow-right"></i></button></div>
   <div class="progress-caption"><span>Perjalanan belajar</span><b>${percent}%</b></div><div class="progress-track"><i style="width:${percent}%"></i></div>
   <button class="btn blue full" data-nav="learn">Jelajahi semua materi <i data-lucide="arrow-up-right"></i></button>
  </section>
  <section class="panel">
   ${completed.length?`<button class="completed-toggle ${completedExpanded?"expanded":""}" id="completedToggle" ${completed.length<2?"disabled":""} aria-expanded="${completedExpanded}"><b>Materi yang sudah dipelajari</b><i data-lucide="chevron-right"></i></button><div class="completed-list">${(completedExpanded?completed:completed.slice(0,1)).map(l=>`<div class="lesson-row"><div class="lesson-number ${lessonWrong(l.id)?"mistake":"perfect"}">✓</div><div class="lesson-meta"><b>${fmt(l.title)}</b><small>Materi ${l.id}</small></div></div>`).join("")}</div>`:`<div class="empty-state"><i data-lucide="book-open"></i><b>Belum ada materi selesai</b><p>Mulai dari materi pertama, ya.</p></div>`}
  </section>
 </div>`;
 const completedToggle=$("#completedToggle");
 if(completedToggle&&!completedToggle.disabled)completedToggle.onclick=()=>{completedExpanded=!completedExpanded;homeView();icons()};
}
let filterMode="all";
const lessonWrong=id=>(state().wrong||[]).filter(w=>w.lid===id&&w.kind==="mc").length;
function learnView(){
 const st=state(),d=st.done,wrong=(st.wrong||[]).filter(w=>w.kind==="mc"),nx=lessons.find(l=>!d.includes(l.id))||lessons[0];
 view.innerHTML=`<section class="practice-banner"><div><span class="eyebrow">${d.length?"LANJUTKAN":"MULAI DARI SINI"}</span><h2>${fmt(nx.title)}</h2><p>Materi ${nx.id} · ${esc(nx.section)}</p><div class="banner-actions"><button class="btn" data-open="${nx.id}">${d.length?"Lanjut belajar":"Mulai belajar"} <i data-lucide="arrow-right"></i></button>${wrong.length?`<button class="btn ghost" id="reviewWrong">Ulangi ${wrong.length} soal salah</button>`:""}</div></div><div class="practice-banner-art"><i data-lucide="graduation-cap"></i></div></section>
 <div class="practice-stats"><div class="practice-stat"><span class="practice-stat-icon mint"><i data-lucide="book-check"></i></span><b>${d.length}/${lessons.length}</b><small>Materi tuntas</small></div><div class="practice-stat"><span class="practice-stat-icon yellow"><i data-lucide="zap"></i></span><b>${st.xp||0}</b><small>Total XP</small></div><div class="practice-stat"><span class="practice-stat-icon pink"><i data-lucide="target"></i></span><b>${wrong.length}</b><small>Perlu diulang</small></div></div>
 <div class="search-box" style="margin-bottom:14px"><i data-lucide="search"></i><input id="lessonSearch" placeholder="Cari materi, istilah, atau pembahasan..." value="${esc(searchTerm)}"></div>
 <div class="chips">${[["all","Semua"],["todo","Belum selesai"],["redo","Perlu diulang"]].map(([k,t])=>`<button class="chip ${filterMode===k?"on":""}" data-filter="${k}">${t}</button>`).join("")}</div>
 <div id="lessonResults"></div>`;
 $("#lessonSearch").addEventListener("input",e=>{searchTerm=e.target.value;renderLessonResults()});
 $$("[data-filter]").forEach(b=>b.onclick=()=>{filterMode=b.dataset.filter;learnView()});
 const rv=$("#reviewWrong");if(rv)rv.onclick=startReview;
 renderLessonResults();
}
function renderLessonResults(){
 const q=searchTerm.toLowerCase(),sc=state().scores||{},d=state().done;
 const res=lessons.filter(l=>(l.title+" "+l.section+" "+l.content).toLowerCase().includes(q)&&(filterMode==="all"||(filterMode==="todo"&&!d.includes(l.id))||(filterMode==="redo"&&lessonWrong(l.id)>0)));
 if(!res.length){$("#lessonResults").innerHTML=`<div class="empty-state"><i data-lucide="search-x"></i><b>Materi tidak ditemukan</b><p>Coba kata kunci atau filter yang berbeda.</p></div>`;icons();return}
 $("#lessonResults").innerHTML=[...new Set(res.map(l=>l.section))].map(sec=>{
  const all=lessons.filter(l=>l.section===sec);
  return `<div class="sec-head"><h3>${esc(sec)}</h3><span>${all.filter(l=>d.includes(l.id)).length}/${all.length} selesai</span></div><div class="lesson-list">${res.filter(l=>l.section===sec).map(l=>{const w=lessonWrong(l.id),review=filterMode==="redo"&&w>0;return `<button class="lesson-card" ${review?`data-review-lesson="${l.id}"`:`data-open="${l.id}"`}><span class="lesson-number ${d.includes(l.id)?(w?"mistake":"perfect"):""}" title="${d.includes(l.id)?(w?"Selesai, masih ada yang salah":"Selesai, benar semua"):""}">${d.includes(l.id)?"✓":String(l.id).padStart(2,"0")}</span><span><b>${fmt(l.title)}</b><small>${l.questions.length} soal${sc[l.id]!==undefined?` · skor ${Math.min(sc[l.id],l.questions.length)}/${l.questions.length}`:""}${w?` · ${w} perlu diulang`:""}${review?" · ketuk untuk langsung mengulang soal salah":""}${!d.includes(l.id)&&(state().skipped||[]).includes(l.id)?" · dilewati":""}</small></span><i data-lucide="chevron-right" style="margin-left:auto;width:16px;color:var(--muted)"></i></button>`}).join("")}</div>`}).join("");
 $$("[data-review-lesson]",$("#lessonResults")).forEach(b=>b.onclick=()=>startLessonReview(b.dataset.reviewLesson));
 icons();
}
function openLesson(id){
 currentLesson=lessons.find(l=>l.id===Number(id));if(!currentLesson)return;
 activeTab="reader";setCrumb(`Materi belajar / Materi ${id}`);
 const l=currentLesson,d=state().done.includes(l.id);
 view.innerHTML=`<div class="reader-head"><button class="back-btn" data-nav="learn"><i data-lucide="arrow-left"></i></button><div><small>${esc(l.section)} · MATERI ${l.id}</small><h1>${fmt(l.title)}</h1></div></div>
 <div class="reader-layout"><article class="article">${markdown(l.content)}
 
 </article><aside class="reader-side"><div class="panel"><h3 class="panel-title">Catatan</h3><p class="panel-sub">Baca pelan-pelan dan perhatikan contoh bahasa Arab.</p><div class="progress-caption"><span>Status materi</span><b>${d?"Selesai":"Belum selesai"}</b></div><div class="progress-track"><i style="width:${d?100:0}%"></i></div><button class="btn full" id="startQuiz2">Kerjakan soal</button></div><div class="panel"><h3 class="panel-title">Dalam materi ini</h3><p class="panel-sub">${l.questions.length} soal pilihan ganda</p><span style="font-size:11px;color:var(--muted)">Materi ke-${l.id} dari ${lessons.length}</span></div></aside></div>`;
 $("#startQuiz2").onclick=()=>startQuiz(l);icons();
}
const MAX_HEARTS=5;
const mkItems=l=>l.questions.map((q,i)=>({kind:"mc",lid:l.id,i,q}));
const sameQ=(w,it)=>w.lid===it.lid&&w.kind===it.kind&&w.i===it.i;
function newQuiz(lesson,items,review){quizState={lesson,items,index:0,stage:0,selected:null,ok:false,correct:0,hearts:MAX_HEARTS,review,say:"",missed:[]};renderQuiz()}
function startQuiz(l){newQuiz(l,mkItems(l),false)}
function startLessonReview(id){
 const lesson=lessons.find(l=>l.id===Number(id));
 if(!lesson)return toast("Materi tidak ditemukan.");
 const items=(state().wrong||[]).filter(w=>w.kind==="mc"&&w.lid===lesson.id).map(w=>lesson.questions[w.i]?{kind:"mc",lid:lesson.id,i:w.i,q:lesson.questions[w.i]}:null).filter(Boolean);
 if(!items.length)return toast("Soal yang perlu diulang sudah tidak tersedia.");
 newQuiz(lesson,items,true);
}
function startReview(){
 const items=(state().wrong||[]).filter(k=>k.kind==="mc").map(k=>{const l=lessons.find(x=>x.id===k.lid);return l&&l.questions[k.i]?{kind:"mc",lid:l.id,i:k.i,q:l.questions[k.i]}:null}).filter(Boolean).slice(0,10);
 if(!items.length)return toast("Belum ada soal yang perlu diulang.");
 newQuiz({id:0,title:"Ulangi soal yang salah",section:"Belajar"},items,true);
}
function mark(it,ok){
 const qz=quizState,s=state();s.wrong=s.wrong||[];
 if(ok){qz.correct++;s.wrong=s.wrong.filter(w=>!sameQ(w,it))}
 else{qz.hearts--;qz.missed.push(it);if(!s.wrong.some(w=>sameQ(w,it)))s.wrong.push({lid:it.lid,kind:"mc",i:it.i})}
 saveState(s);qz.ok=ok;qz.stage=2;qz.say=pick(ok?PUJI:HIBUR).replace("{n}",account().name);renderQuiz();
}
function renderQuiz(){
 const qz=quizState,l=qz.lesson,it=qz.items[qz.index],q=it.q,st=qz.stage,last=qz.index===qz.items.length-1;
 activeTab="quiz";setCrumb(`Belajar / ${l.id?"Materi "+l.id:"Ulangi soal"}`);
 const pct=Math.round((qz.index+(st===2?1:0))/qz.items.length*100);
 const meta=qz.review?"ULANGI SOAL YANG SALAH"+(l.id?` · MATERI ${l.id}`:""):`UNIT ${unitOf(l)} · MATERI ${l.id}`;
 const right=q.options.find(o=>o.label===q.answer);
 view.innerHTML=`<section class="duo-shell">
  <header class="duo-header"><button class="duo-exit" id="exitQuiz" aria-label="Keluar latihan"><i data-lucide="x"></i></button><div class="duo-progress"><div class="duo-progress-track"><i style="width:${pct}%"></i></div></div><div class="duo-hearts" title="Sisa hati"><i data-lucide="heart"></i><b>${Math.max(qz.hearts,0)}</b></div></header>
  <div class="duo-meta"><span>${meta}</span><span>${qz.index+1}/${qz.items.length}</span></div>
  <div class="duo-content"><div class="duo-mascot"><img class="duo-avatar mascot" src="assets/avatar.png" alt="Maskot santri"><span class="duo-speech">${esc(st===2?qz.say:"Ayo, kita pahami bersama!")}</span></div>
   <h1 class="duo-question">${fmt(q.question)}</h1><p class="duo-hint">Pilih satu jawaban yang paling tepat.</p>
   <div class="duo-options">${q.options.map((o,i)=>`<button class="duo-option ${qz.selected===o.label?"selected":""} ${st===2&&o.label===q.answer?"correct":""} ${st===2&&qz.selected===o.label&&qz.selected!==q.answer?"incorrect":""}" data-option="${o.label}" ${st===2?"disabled":""}><span class="duo-option-key">${String.fromCharCode(65+i)}</span><span>${fmt(o.text)}</span>${st===2&&o.label===q.answer?'<i data-lucide="check-circle-2"></i>':""}</button>`).join("")}</div></div>
  ${st===2?`<div class="duo-feedback ${qz.ok?"good":"bad"}"><div class="duo-feedback-inner"><span class="duo-feedback-icon"><i data-lucide="${qz.ok?"check-circle-2":"info"}"></i></span><div><b>${esc(qz.say)}</b><p>${qz.ok?"Terus pertahankan pemahamanmu.":`Jawaban yang benar: ${esc(right?right.text:q.answer)}`}</p></div></div></div>`:""}
  <footer class="duo-footer"><div class="duo-footer-inner">${st===2?`<button class="duo-main-btn ${qz.ok?"success":""}" id="quizAction">${qz.hearts<=0?"Lanjutkan":last?"Lihat hasil":"Lanjutkan"}<i data-lucide="arrow-right"></i></button>`:`<button class="duo-main-btn" id="quizAction" ${!qz.selected?"disabled":""}>Periksa jawaban</button>`}</div></footer></section>`;
 $("#exitQuiz").onclick=()=>l.id?openLesson(l.id):setNav("learn");
 $$("[data-option]").forEach(b=>b.onclick=()=>{if(qz.stage===0){qz.selected=b.dataset.option;renderQuiz()}});
 $("#quizAction").onclick=()=>{
  if(st===0)mark(it,qz.selected===q.answer);
  else if(qz.hearts<=0)outOfHearts();
  else if(!last){qz.index++;qz.stage=0;qz.selected=null;renderQuiz()}
  else finishQuiz();
 };
 icons();
}
function outOfHearts(){
 const qz=quizState,l=qz.lesson;activeTab="result";setCrumb("Latihan / Hati habis");
 view.innerHTML=`<section class="quiz-card" style="text-align:center"><div class="stat-icon pink" style="margin:5px auto 16px;width:60px;height:60px;border-radius:20px"><i data-lucide="heart-crack" style="width:28px"></i></div><h1 style="font:800 26px 'Plus Jakarta Sans';margin:8px 0">Hati habis</h1><p style="font-size:13px;color:var(--muted)">Tenang, ${esc(account().name)}. Baca materinya lagi lalu coba ulang. Hati terisi penuh di percobaan berikutnya.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px">${l.id?'<button class="btn ghost" id="readAgain">Baca materi</button>':""}<button class="btn blue" id="retry">Coba lagi</button></div></section>`;
 const r=$("#readAgain");if(r)r.onclick=()=>openLesson(l.id);
 $("#retry").onclick=()=>qz_restart();icons();
}
function qz_restart(){const q=quizState;newQuiz(q.lesson,q.review?q.items.slice():mkItems(q.lesson),q.review)}
function finishQuiz(){
 const qz=quizState,l=qz.lesson,s=state();let gain=0;
 if(l.id&&!qz.review){const old=s.scores[l.id]||0;gain=Math.max(0,qz.correct-old)*10;s.scores[l.id]=Math.max(old,qz.correct);if(!s.done.includes(l.id))s.done.push(l.id);s.skipped=(s.skipped||[]).filter(x=>x!==l.id)}else gain=qz.correct*5;
 s.xp=(s.xp||0)+gain;bumpStreak(s);saveState(s);
 const next=l.id&&lessons.find(x=>x.id===l.id+1);
 activeTab="result";setCrumb("Latihan / Hasil");
 view.innerHTML=`<section class="quiz-card" style="text-align:center"><div class="stat-icon yellow" style="margin:5px auto 16px;width:60px;height:60px;border-radius:20px"><i data-lucide="trophy" style="width:28px"></i></div><div class="eyebrow" style="color:var(--blue)">LATIHAN SELESAI</div><h1 style="font:800 26px 'Plus Jakarta Sans';margin:8px 0">Bagus, ${esc(account().name)}!</h1><p style="font-size:12px;color:var(--muted)">${esc(l.title)}</p><div style="font:800 42px 'Plus Jakarta Sans';margin:20px 0 4px">${qz.correct}<span style="font-size:18px;color:var(--muted)"> / ${qz.items.length}</span></div><p style="font-size:12px;color:var(--muted)">${gain?`+${gain} XP · `:""}${Math.max(qz.hearts,0)} hati tersisa</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:22px">${qz.missed.length?`<button class="btn" id="redoWrong">Ulangi ${qz.missed.length} soal yang salah</button>`:""}${next?'<button class="btn blue" id="nextLesson">Materi berikutnya</button>':""}${l.id?'<button class="btn ghost" id="readAgain">Baca lagi</button>':""}<button class="btn ghost" id="backHome">Ke beranda</button></div></section>`;
 const r=$("#readAgain");if(r)r.onclick=()=>openLesson(l.id);const n=$("#nextLesson");if(n)n.onclick=()=>openLesson(next.id);const rw=$("#redoWrong");if(rw)rw.onclick=()=>newQuiz(l,qz.missed.slice(),true);
 $("#backHome").onclick=()=>setNav("home");icons();
}
function dictionaryView(){
 view.innerHTML=`<div class="section-head"><div><h2>Kamus istilah nahwu</h2><p>Ringkasan istilah yang sering muncul dalam pembelajaran.</p></div></div><div class="dictionary-list">${dictionary.map(x=>`<div class="term-card"><span class="ar" lang="ar">${x[1]}</span><b>${esc(x[0])}</b><p>${esc(x[2])}</p></div>`).join("")}</div>`;icons();
}
function profileView(){
 const a=account(),done=state().done.length;
 view.innerHTML=`<div class="section-head"><div><h2>Profil & pengaturan</h2><p>Personalisasi ruang belajarmu.</p></div></div>
 <div class="profile-layout"><section class="profile-hero profile-hero-edit"><div class="profile-photo-wrap">${profileAvatar(a,"profile-photo") }<button class="photo-edit" id="changePhoto" aria-label="Ubah foto profil"><i data-lucide="camera"></i></button></div><div><h2>${esc(a.name)}</h2><button class="profile-photo-link" id="changePhotoText">Ubah foto profil</button></div></section>
 <div class="panel"><h3 class="panel-title">Informasi profil</h3><div class="field"><label>Nama tampilan</label><input id="profileName" maxlength="24" value="${esc(a.name)}"></div><div class="btn-row"><button class="btn blue" id="saveProfile">Simpan perubahan</button><button class="btn ghost" id="changePass">Ubah kata sandi</button></div></div>
 <section class="panel"><div class="account-list">${accounts.map(ac=>`<div class="account-line"><span class="account-dot">${ac.avatar?`<img src="${ac.avatar}" alt="">`:initials(ac.name)}</span><div><b>${esc(ac.name)} ${ac.id===activeId?"· Aktif":""}</b><small>${ac.data?.done?.length||0} materi selesai</small></div>${ac.id!==activeId?`<button class="btn ghost" data-switch="${ac.id}">Pakai</button>`:""}</div>`).join("")}</div><button class="btn full" style="margin-top:12px" id="addAccount"><i data-lucide="user-plus"></i> Tambah akun</button></section>
 <section class="panel"><h3 class="panel-title">Pengelolaan data</h3>
 <div class="lesson-row"><div class="stat-icon yellow"><i data-lucide="refresh-ccw"></i></div><div class="lesson-meta"><b>Reset progres belajar</b><small>Hapus riwayat, nilai, dan poin akun ini.</small></div><button class="btn ghost" id="resetAccount">Reset</button></div>
 <div class="lesson-row"><div class="stat-icon" style="background:#ffe0e0;color:#922"><i data-lucide="user-x"></i></div><div class="lesson-meta"><b>Hapus akun ini</b><small>Hapus profil dan seluruh data lokal akun ini.</small></div><button class="btn danger" id="deleteAccount">Hapus</button></div>
 <p class="password-note">Kata sandi hanya diminta saat reset atau penghapusan akun. Tidak perlu dimasukkan setiap kali masuk.</p></section>
 <section class="panel"><h3 class="panel-title">Instal aplikasi</h3><button class="btn blue full" id="installApp"><i data-lucide="download"></i> Instal aplikasi</button></section>
 <section class="panel"><h3 class="panel-title">Penyimpanan & privasi</h3><p class="panel-sub">Akun, foto profil, dan progres disimpan di browser perangkat ini. Belum ada sinkronisasi cloud.</p></section></div>`;
 const pickPhoto=()=>{const input=document.createElement("input");input.type="file";input.accept="image/*";input.onchange=()=>{const file=input.files?.[0];if(!file)return;if(!file.type.startsWith("image/"))return toast("Pilih file gambar yang valid.");if(file.size>8*1024*1024)return toast("Ukuran foto maksimal 8 MB.");const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const canvas=document.createElement("canvas"),max=420,scale=Math.min(1,max/Math.max(img.width,img.height));canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);a.avatar=canvas.toDataURL("image/jpeg",.82);persistAccounts();render();toast("Foto profil berhasil diperbarui.")};img.src=reader.result};reader.readAsDataURL(file)};input.click()};
 $("#changePhoto").onclick=pickPhoto;$("#changePhotoText").onclick=pickPhoto;
 $("#saveProfile").onclick=()=>{const v=$("#profileName").value.trim();if(!v)return toast("Nama tidak boleh kosong.");a.name=v;persistAccounts();render();toast("Profil diperbarui.")};
 $("#changePass").onclick=()=>modal("Ubah kata sandi",`<div class="field"><label>Kata sandi lama</label>${passwordInput("pwOld",{autocomplete:"current-password"})}</div><div class="field"><label>Kata sandi baru</label>${passwordInput("pwNew",{autocomplete:"new-password",placeholder:"Minimal 4 karakter",minlength:4})}</div><div class="field"><label>Ulangi kata sandi baru</label>${passwordInput("pwNew2",{autocomplete:"new-password"})}</div><p id="pwErr" style="color:#d44;min-height:18px;margin:0"></p>`,[{label:"Batal",class:"btn ghost",action:closeModal},{label:"Simpan kata sandi",class:"btn blue",action:async()=>{
  const ac=account(),o=$("#pwOld").value,n=$("#pwNew").value,n2=$("#pwNew2").value,err=t=>{$("#pwErr").textContent=t};
  if(!o)return err("Isi kata sandi lama.");
  if((await hashPassword(o,ac.credential.salt)).hash!==ac.credential.hash)return err("Kata sandi lama tidak sesuai.");
  if(n.length<4)return err("Kata sandi baru minimal 4 karakter.");
  if(n!==n2)return err("Pengulangan kata sandi tidak sama.");
  if(n===o)return err("Kata sandi baru harus berbeda dari yang lama.");
  ac.credential=await hashPassword(n);persistAccounts();closeModal();toast("Kata sandi diperbarui.")}}]);
 $("#addAccount").onclick=()=>showCreateAccount(true);
 $$('[data-switch]').forEach(b=>b.onclick=()=>{activeId=b.dataset.switch;localStorage.setItem(ACTIVE_KEY,activeId);activeTab="home";render();toast("Akun berhasil diganti.")});
 $("#resetAccount").onclick=()=>confirmPassword("Reset progres belajar", "Masukkan kata sandi akun untuk menghapus seluruh riwayat belajar, nilai, dan poin akun ini.", async()=>{const a=account();a.data={done:[],scores:{},wrong:[],streak:1,xp:0};persistAccounts();activeTab="profile";render();toast("Progres akun sudah direset.")});
 $("#deleteAccount").onclick=()=>confirmPassword("Hapus akun permanen", "Profil dan seluruh data lokal akun ini akan dihapus. Tindakan ini tidak dapat dibatalkan.", async()=>{accounts=accounts.filter(x=>x.id!==activeId);persistAccounts();if(accounts.length){activeId=accounts[0].id;localStorage.setItem(ACTIVE_KEY,activeId);activeTab="home";render()}else{localStorage.removeItem(ACTIVE_KEY);activeId=null;showOnboarding()}toast("Akun telah dihapus dari perangkat ini.")});
 icons();
}
function showOnboarding(){
 $("#app").style.display="none";$("#mobileNav").style.display="none";$("#overlay-root").innerHTML="";
 let host=$("#onboarding");if(!host){host=document.createElement("div");host.id="onboarding";document.body.append(host)}
 host.style.display="grid";
 host.innerHTML=`<section class="onboarding"><div class="onboard-art"><div class="art-inner"><img src="assets/avatar.png" alt="Maskot santri Belajar Nahwu"><div class="art-copy"><h1>Mau belajar nahwu?<br>GASSSS !!</h1><p>Belajarnya pakai kitab Al-Jurumiyah.</p></div></div></div><div class="onboard-form"><div class="onboard-card"><h2>${accounts.length?"Tambah akun baru":"Buat profil belajarmu"}</h2>
 <div class="field"><label>Nama panggilan</label><input id="firstName" maxlength="24" placeholder=""></div>
 <div class="field"><label>Kata sandi akun</label>${passwordInput("firstPassword",{placeholder:"Minimal 4 karakter",minlength:4})}</div>
 <div class="field"><label>Ulangi kata sandi</label>${passwordInput("firstPassword2",{placeholder:"Ketik ulang kata sandi"})}</div>
 <button class="btn blue full" id="createFirst">Buat profil dan mulai belajar <i data-lucide="arrow-right"></i></button>
 <p class="password-note">Kata sandi ini digunakan untuk mengonfirmasi tindakan reset dan hapus akun. Kamu tidak perlu memasukkannya saat membuka aplikasi. Simpan baik-baik karna belum ada fitur pemulihan kata sandi untuk versi saat ini.</p></div></div></section>`;
 $("#createFirst").onclick=()=>createAccount($("#firstName").value,$("#firstPassword").value,$("#firstPassword2").value);
 icons();
}
async function hashPassword(password,saltHex){
 if(!(window.crypto&&crypto.subtle)){const salt=saltHex||[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");let h=5381,h2=52711;for(const c of salt+password)h=((h*33)^c.charCodeAt(0))>>>0;for(const c of password+salt)h2=((h2*31)+c.charCodeAt(0))>>>0;return{salt,hash:"f"+h.toString(16)+h2.toString(16)}}
 const enc=new TextEncoder(),salt=saltHex?Uint8Array.from(saltHex.match(/.{1,2}/g).map(x=>parseInt(x,16))):crypto.getRandomValues(new Uint8Array(16));
 const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:180000,hash:"SHA-256"},key,256);
 return {salt:[...salt].map(x=>x.toString(16).padStart(2,"0")).join(""),hash:[...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,"0")).join("")};
}
async function createAccount(name,password,password2){
 name=name.trim();if(!name)return toast("Isi nama panggilan terlebih dahulu.");
 if(password.length<4)return toast("Kata sandi minimal 4 karakter.");
 if(password!==password2)return toast("Ulangan kata sandi belum sama.");
 const hashed=await hashPassword(password);
 const a={id:uid(),name,credential:hashed,avatar:null,data:{done:[],scores:{},wrong:[],streak:1,xp:0,homeVisits:0,homeQuoteIndex:0}};
 accounts.push(a);persistAccounts();activeId=a.id;localStorage.setItem(ACTIVE_KEY,activeId);
 const ob=$("#onboarding");if(ob)ob.remove();$("#mobileNav").style.display="";activeTab="home";render();toast("Profil berhasil dibuat. Selamat belajar!");
}
function showCreateAccount(fromProfile=false){
 modal("Tambah akun baru",`<div class="field"><label>Nama panggilan</label><input id="newName" maxlength="24" placeholder="Nama pengguna"></div><div class="field"><label>Kata sandi</label>${passwordInput("newPass",{placeholder:"Minimal 4 karakter",minlength:4})}</div><div class="field"><label>Ulangi kata sandi</label>${passwordInput("newPass2",{placeholder:"Ketik ulang kata sandi"})}</div><p>Progres akun baru akan terpisah dari akun lainnya.</p>`,[{label:"Batal",class:"btn ghost",action:closeModal},{label:"Buat akun",class:"btn blue",action:()=>createAccount($("#newName").value,$("#newPass").value,$("#newPass2").value).then(closeModal)}]);
}
function modal(title,body,actions=[]){
 overlay.innerHTML=`<div class="modal-backdrop" id="modalBackdrop"><section class="modal"><button class="modal-close" id="modalClose"><i data-lucide="x"></i></button><h2>${esc(title)}</h2>${body}<div class="modal-actions">${actions.map((a,i)=>`<button class="${a.class}" data-modal-action="${i}">${esc(a.label)}</button>`).join("")}</div></section></div>`;
 $("#modalClose").onclick=closeModal;$("#modalBackdrop").onclick=e=>{if(e.target.id==="modalBackdrop")closeModal()};
 $$("[data-modal-action]").forEach(b=>b.onclick=actions[Number(b.dataset.modalAction)].action);icons();
}
function closeModal(){overlay.innerHTML=""}
function showInstallInstructions(){
 const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 const isAndroid=/Android/i.test(navigator.userAgent);
 let instructions;
 if(isIOS)instructions="<p>Buka halaman ini di Safari, ketuk <b>Bagikan</b>, lalu pilih <b>Tambahkan ke Layar Utama</b>.</p>";
 else if(isAndroid)instructions="<p>Buka menu Chrome <b>⋮</b>, lalu pilih <b>Instal aplikasi</b>. Opsi <b>Tambahkan ke layar utama</b> bisa hanya membuat shortcut.</p>";
 else instructions="<p>Pilih ikon instal di bilah alamat atau <b>Instal aplikasi</b> dari menu Chrome/Edge.</p>";
 modal("Instal aplikasi",instructions,[{label:"Mengerti",class:"btn blue",action:closeModal}]);
}
async function installApp(){
 if(window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)return toast("Aplikasi sudah terpasang di perangkat ini.");
 if(!installPrompt)return showInstallInstructions();
 const promptEvent=installPrompt;
 installPrompt=null;
 try{
  await promptEvent.prompt();
  const choice=await promptEvent.userChoice;
  toast(choice.outcome==="accepted"?"Aplikasi berhasil dipasang.":"Instalasi dibatalkan.");
 }catch(error){
  console.error("Permintaan instalasi aplikasi gagal:",error);
  toast("Instalasi belum bisa dimulai. Coba melalui menu browser.");
 }
}
async function confirmPassword(title,description,onConfirm){
 modal(title,`<p>${esc(description)}</p><div class="field"><label>Kata sandi akun</label>${passwordInput("confirmPass",{autocomplete:"current-password",placeholder:"Masukkan kata sandi"})}</div><p id="passError" style="color:#d44"></p>`,[{label:"Batal",class:"btn ghost",action:closeModal},{label:"Lanjutkan",class:"btn danger",action:async()=>{const a=account(),p=$("#confirmPass").value;if(!p)return $("#passError").textContent="Kata sandi harus diisi.";const check=await hashPassword(p,a.credential.salt);if(check.hash!==a.credential.hash)return $("#passError").textContent="Kata sandi tidak sesuai.";closeModal();onConfirm()}}]);
}
function accountPopup(){
 modal("Pilih akun",`<div class="account-list">${accounts.map(a=>`<div class="account-line"><span class="account-dot">${a.avatar?`<img src="${a.avatar}" alt="">`:initials(a.name)}</span><div><b>${esc(a.name)}</b><small>${a.data?.done?.length||0} materi selesai</small></div>${a.id===activeId?'<span style="font-size:10px;color:var(--blue);font-weight:800">Aktif</span>':`<button class="btn ghost" data-choose="${a.id}">Pilih</button>`}</div>`).join("")}</div>`,[{label:"Tutup",class:"btn ghost",action:closeModal},{label:"Tambah akun",class:"btn blue",action:()=>{closeModal();showCreateAccount(true)}}]);
 $$("[data-choose]").forEach(b=>b.onclick=()=>{activeId=b.dataset.choose;localStorage.setItem(ACTIVE_KEY,activeId);closeModal();activeTab="home";render();toast("Akun berhasil diganti.")});
}
function animateButton(button){
 if(button.disabled||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 button.classList.remove("button-tap");
 void button.offsetWidth;
 button.classList.add("button-tap");
}
function animateButtonEvent(event){
 const button=event.target instanceof Element?event.target.closest("button"):null;
 if(button)animateButton(button);
}
document.addEventListener("pointerdown",animateButtonEvent,true);
document.addEventListener("keydown",event=>{
 if(event.key==="Enter"||event.key===" ")animateButtonEvent(event);
},true);
document.addEventListener("animationend",event=>{
 if(event.animationName==="button-tap")event.target.classList.remove("button-tap");
},true);
document.addEventListener("click",e=>{
 const toggle=e.target.closest("[data-password-toggle]");
 if(toggle){
  const input=toggle.closest(".password-input-wrap").querySelector("input");
  const visible=input.type==="password";
  input.type=visible?"text":"password";
  toggle.setAttribute("aria-label",visible?"Sembunyikan kata sandi":"Tampilkan kata sandi");
  toggle.setAttribute("aria-pressed",String(visible));
  toggle.innerHTML=`<i data-lucide="${visible?"eye-off":"eye"}"></i>`;
  icons();
  return;
 }
 if(e.target.closest("#installApp")){installApp();return}
 const nav=e.target.closest("[data-nav]");
 if(nav){
  const t=nav.dataset.nav;
  if(t==="home"||t==="learn"||t==="practice"||t==="dictionary"||t==="profile"){
   if(nav.closest("#mobileNav")){
   nav.classList.remove("nav-bounce");
   void nav.offsetWidth;
   nav.classList.add("nav-bounce");
   setTimeout(()=>nav.classList.remove("nav-bounce"),520);
   }
   setNav(t);
  }
 }
 const open=e.target.closest("[data-open]");if(open)tryOpen(open.dataset.open);
});
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event});
window.addEventListener("appinstalled",()=>{installPrompt=null});
$("#accountButton").onclick=accountPopup;
$("#themeToggle").onclick=()=>{localStorage.setItem("rifq.theme",(localStorage.getItem("rifq.theme")||"light")==="light"?"dark":"light");setTheme();render()};
$("#menuToggle").onclick=()=>{modal("Menu utama",`<div class="account-list">${[["home","Beranda"],["learn","Belajar"],["dictionary","Kamus istilah"],["profile","Profil & pengaturan"]].map(x=>`<button class="lesson-card" data-menu-nav="${x[0]}">${x[1]} <i data-lucide="chevron-right"></i></button>`).join("")}</div>`,[{label:"Tutup",class:"btn ghost",action:closeModal}]);$$("[data-menu-nav]").forEach(b=>b.onclick=()=>{closeModal();setNav(b.dataset.menuNav)})};
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){
 navigator.serviceWorker.register("./service-worker.js").catch(error=>console.error("Service worker gagal didaftarkan:",error));
}
async function init(){
 try{if(window.LESSONS)lessons=window.LESSONS;else{const res=await fetch("data/lessons.json");if(!res.ok)throw new Error("Tidak dapat membaca data materi");lessons=await res.json()}}
 catch(e){view.innerHTML=`<div class="empty-state"><b>Materi belum bisa dimuat.</b><p>Pastikan file <code>data/lessons.js</code> ada dan tidak rusak.</p></div>`;return}
 accounts.forEach(a=>{if(a.data&&a.data.wrong)a.data.wrong=a.data.wrong.filter(w=>w.kind==="mc")});persistAccounts();
 if(!accounts.length||!account()){if(accounts.length){activeId=accounts[0].id;localStorage.setItem(ACTIVE_KEY,activeId)}else{showOnboarding();return}}
 $("#mobileNav").style.display="";render();
}
init();
