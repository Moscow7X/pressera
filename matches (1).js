(function(){
const main=document.getElementById('main'),API='https://site.api.espn.com/apis/';
const LG=[['egy.1','الدوري المصري','Egyptian League'],['eng.1','الدوري الإنجليزي','Premier League'],['esp.1','الدوري الإسباني','La Liga'],['ita.1','الدوري الإيطالي','Serie A'],['ger.1','الدوري الألماني','Bundesliga'],['fra.1','الدوري الفرنسي','Ligue 1'],['ksa.1','الدوري السعودي','Saudi League'],['uefa.champions','دوري أبطال أوروبا','Champions League'],['uefa.europa','الدوري الأوروبي','Europa League'],['uefa.europa.conf','دوري المؤتمر الأوروبي','Conference League'],['caf.champions','دوري أبطال أفريقيا','CAF Champions League'],['caf.confed','الكونفدرالية الأفريقية','CAF Confederation Cup'],['conmebol.libertadores','كوبا ليبرتادوريس','Copa Libertadores'],['conmebol.sudamericana','كوبا سود أمريكانا','Copa Sudamericana']];
let offset=0,sel=null,table=null,seq=0,clubs=null;
const en=()=>document.documentElement.lang=='en',tx=(a,e)=>en()?e:a,lname=l=>en()?l[2]:l[1];
function el(tag,text,cls){const x=document.createElement(tag);x.textContent=text==null?'':text;if(cls)x.className=cls;return x}
function button(text,fn,cls){const b=el('button',text,cls);b.onclick=fn;return b}
const json=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
const date=n=>new Date(Date.now()+n*864e5);
const ymd=d=>''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
async function events(code){
  const u=API+'site/v2/sports/soccer/'+code+'/scoreboard';
  const res=await Promise.all([u,u+'?limit=300&dates='+ymd(date(offset)),u+'?limit=300&dates='+ymd(date(offset-1))].map(json));
  if(!res.some(Boolean))return null;
  const all=new Map();res.forEach(d=>d&&(d.events||[]).forEach(e=>all.set(e.id,e)));
  const want=date(offset).toDateString();
  return [...all.values()].filter(e=>new Date(e.date).toDateString()==want||(offset==0&&e.status.type.state=='in')).sort((a,b)=>new Date(a.date)-new Date(b.date));
}
function tname(t){const c=!en()&&clubs.find(c=>c.name_ar&&[t.displayName,t.shortDisplayName,t.name].some(n=>n&&n.toLowerCase()==c.name.toLowerCase()));return c?c.name_ar:t.displayName}
function crest(t){const i=el('img','','crest');i.alt='';const u=t.logo||(t.logos&&t.logos[0]&&t.logos[0].href);if(u)i.src=u;return i}
function card(e){
  const c=e.competitions[0],side=w=>c.competitors.find(x=>x.homeAway==w)||c.competitors[0],h=side('home'),a=side('away'),s=e.status||c.status,st=s.type.state;
  const time=new Date(e.date||c.date).toLocaleTimeString(en()?'en':'ar',{hour:'numeric',minute:'2-digit'});
  const row=el('div','','mrow'),team=x=>{const d=el('div','','mteam');d.append(crest(x.team),el('b',tname(x.team)));return d};
  const mid=el('div','','mmid'),score=el('strong',st=='pre'?time:h.score+' : '+a.score);score.dir='ltr';
  mid.append(score,el('small',st=='in'?'🔴 '+tx('مباشر ','LIVE ')+(s.displayClock||''):st=='pre'?tx('لم تبدأ','Not started'):tx('انتهت','Full time')));
  row.append(team(h),mid,team(a));return row;
}
async function detail(box,my){
  const d=await json(API+'site/v2/sports/soccer/'+sel.code+'/summary?event='+sel.id);if(my!=seq)return;
  const back=button(tx('→ رجوع','← Back'),()=>{sel=null;draw(true)});
  const comp=d&&d.header&&d.header.competitions[0];
  if(!comp){box.replaceChildren(back,el('p',tx('التفاصيل مش متاحة دلوقتي.','Details are not available.')));return}
  const out=[back,card({date:comp.date,status:comp.status,competitions:[comp]})],title=(a,e)=>out.push(el('h3',tx(a,e),'sec'));
  const key=(d.keyEvents||[]).filter(k=>/goal|card|substitution/i.test((k.type&&k.type.text)||''));
  if(key.length){title('أحداث الماتش','Events');key.forEach(k=>{const p=el('p',((k.clock&&k.clock.displayValue)||'')+' '+(k.text||k.type.text),'ev');p.dir='auto';out.push(p)})}
  const ro=(d.rosters||[]).filter(r=>(r.roster||[]).some(x=>x.starter));
  if(ro.length){title('التشكيلة','Line-ups');const w=el('div','','pitches');
    ro.forEach(r=>{const p=el('div','','pitch');p.appendChild(el('b',tname(r.team)+(r.formation?' ('+r.formation+')':'')));
      const line=x=>{const a=((x.position&&x.position.abbreviation)||'').toUpperCase();return a=='G'?0:/^(CD|LB|RB|D|SW)|B(-|$)/.test(a)?1:/^(F|CF|ST|LF|RF|S)/.test(a)?3:2};
      [3,2,1,0].forEach(n=>{const row=el('div','','pline');r.roster.filter(x=>x.starter&&line(x)==n).forEach(x=>{const q=el('div','','pl');q.append(el('i',x.jersey),el('span',x.athlete.shortName||x.athlete.displayName));row.appendChild(q)});p.appendChild(row)});
      w.appendChild(p)});out.push(w)}
  const teams=(d.boxscore&&d.boxscore.teams)||[];
  if(teams.length==2){const names={possessionPct:'الاستحواذ %',totalShots:'التسديدات',shotsOnTarget:'على المرمى',wonCorners:'الركنيات',foulsCommitted:'الأخطاء',offsides:'التسلل'};
    const h=teams.find(t=>t.homeAway=='home')||teams[0],a=teams.find(t=>t!=h);let first=true;
    (h.statistics||[]).forEach(s=>{const o=(a.statistics||[]).find(x=>x.name==s.name);if(!names[s.name]||!o)return;if(first){title('الإحصائيات','Statistics');first=false}const r=el('div','','stat2');r.append(el('b',s.displayValue),el('span',en()?s.label||s.name:names[s.name]),el('b',o.displayValue));out.push(r)})}
  const talk=(d.commentary||[]).slice().reverse().slice(0,30);
  if(talk.length){title('التعليق (بالإنجليزي)','Commentary');talk.forEach(c=>{const p=el('p',((c.time&&c.time.displayValue)||'')+' '+c.text,'ev');p.dir='ltr';out.push(p)})}
  box.replaceChildren(...out);
}
async function standings(box,my){
  const d=await json(API+'v2/sports/soccer/'+table[0]+'/standings');if(my!=seq)return;
  const out=[button(tx('→ رجوع','← Back'),()=>{table=null;draw(true)}),el('h2',tx('ترتيب ','Table: ')+lname(table),'sec')];
  const groups=(d&&d.children)||[];
  groups.forEach(g=>{const t=el('table'),add=v=>{const tr=el('tr');v.forEach(x=>{const td=el('td');typeof x=='object'?td.append(...x):td.textContent=x;tr.appendChild(td)});t.appendChild(tr)};
    add(['#',tx('الفريق','Team'),tx('لعب','P'),tx('فرق','GD'),tx('نقاط','Pts')]);
    const stat=(e,n)=>((e.stats||[]).find(s=>s.name==n)||{}).displayValue||'';
    [...((g.standings&&g.standings.entries)||[])].sort((a,b)=>stat(a,'rank')-stat(b,'rank')).forEach(e=>add([stat(e,'rank'),[crest(e.team),el('span',' '+tname(e.team))],stat(e,'gamesPlayed'),stat(e,'pointDifferential'),stat(e,'points')]));
    if(groups.length>1)out.push(el('h3',g.name));out.push(t)});
  if(!groups.length)out.push(el('p',tx('الترتيب مش متاح للبطولة دي.','No table for this competition.')));
  box.replaceChildren(...out);
}
async function list(box,my){
  const res=await Promise.all(LG.map(l=>events(l[0])));if(my!=seq)return;
  const tabs=el('div','','days');[[-1,'امبارح','Yesterday'],[0,'النهارده','Today'],[1,'بكرة','Tomorrow']].forEach(d=>tabs.appendChild(button(tx(d[1],d[2]),()=>{offset=d[0];draw(true)},d[0]==offset?'on':'')));
  const out=[el('h2',tx('الماتشات','Matches'),'sec'),tabs];
  LG.forEach((l,i)=>{const h=el('div','','lhead');h.append(el('h3',lname(l)),button(tx('الترتيب','Table'),()=>{table=l;draw(true)}));out.push(h);
    const m=res[i];
    if(!m||!m.length){out.push(el('p',m?tx('مفيش ماتشات في اليوم ده.','No matches on this day.'):tx('المصدر مش بيوفر البطولة دي دلوقتي.','Not available from the source.'),'meta'));return}
    m.forEach(e=>{const c=card(e);c.classList.add('pick');c.onclick=()=>{sel={id:e.id,code:l[0]};draw(true);scrollTo(0,0)};out.push(c)})});
  out.push(el('p',tx('البيانات: ESPN','Data: ESPN'),'meta'));
  box.replaceChildren(...out);
}
async function draw(fresh){
  if(location.hash!='#matches')return;
  let box=main.querySelector('#md');
  if(!box){box=el('div');box.id='md';main.replaceChildren(box);fresh=true}
  if(fresh)box.replaceChildren(el('p',tx('جاري التحميل...','Loading...')));
  const my=++seq;
  if(!clubs){clubs=await fetch(U+'/rest/v1/clubs?select=name,name_ar',{headers:{apikey:KEY}}).then(r=>r.ok?r.json():[]).catch(()=>[]);if(my!=seq)return}
  sel?detail(box,my):table?standings(box,my):list(box,my);
}
function route(){if(location.hash=='#scores'){location.replace('#matches');return}draw(true)}
new MutationObserver(()=>{if(location.hash=='#matches'&&!main.querySelector('#md'))draw(true)}).observe(main,{childList:true});
addEventListener('hashchange',()=>{sel=table=null;route()});
setInterval(()=>{if(!table)draw(false)},30000);
const css=el('style','.days{display:flex;gap:8px}.days button.on{background:#c4101f;color:#fff;border-color:#c4101f}.lhead{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid var(--ink);margin-top:22px}.mrow{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;text-align:center;border:1px solid var(--line);border-radius:14px;padding:12px;margin:8px 0}.pick{cursor:pointer}.mteam b{display:block}.crest{width:40px;height:40px;object-fit:contain;vertical-align:middle}td .crest{width:24px;height:24px}.mmid strong{display:block;font-size:24px}.mmid small{color:#c4101f;font-weight:700}.ev{border-bottom:1px solid var(--line);padding:6px 0;margin:0}.stat2{display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding:8px}.pitches{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}.pitch{background:repeating-linear-gradient(#17653a 0 40px,#1c7443 40px 80px);color:#fff;border-radius:14px;padding:10px;text-align:center}.pline{display:flex;justify-content:space-around;margin:14px 0}.pl{width:64px;font-size:12px}.pl i{display:block;width:30px;height:30px;line-height:30px;border-radius:50%;background:#c4101f;border:2px solid #fff;margin:auto;font-style:normal;font-weight:700}');
document.head.appendChild(css);
route();
})();
