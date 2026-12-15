(function(){
'use strict';
var PROFILE_KEY='era_rivals_pro_v1',STORE_KEY='er_career_saves_v2';
var INFO={nba:{name:'BASKETBALL',emoji:'🏀',length:82,positions:['PG','SG','SF','PF','C'],unit:'PTS'},nfl:{name:'FOOTBALL',emoji:'🏈',length:17,positions:['QB','RB','WR','TE','OL','DL','LB','CB','S'],unit:'YDS'},soccer:{name:'SOCCER',emoji:'⚽',length:38,positions:['GK','RB','CB','LB','CDM','CM','CAM','RW','LW','ST'],unit:'G/A'},mlb:{name:'BASEBALL',emoji:'⚾',length:162,positions:['P','C','1B','2B','3B','SS','LF','CF','RF'],unit:'HITS'}};
var CATALOG={
nba:[['NBA MVP',1000],['NBA Championship',1500],['Finals MVP',1000],['NBA All-Star',250],['Rookie of the Year',500],['Defensive Player of the Year',600],['All-NBA First Team',400],['Scoring Champion',350],['NBA record broken',200],['Hall of Fame Induction',2000]],
nfl:[['NFL MVP',1000],['Super Bowl Champion',1500],['Super Bowl MVP',1000],['Pro Bowl',250],['Offensive Rookie of the Year',500],['Defensive Player of the Year',600],['First-Team All-Pro',400],['Passing / Rushing / Receiving Leader',350],['NFL record broken',200],['Hall of Fame Induction',2000]],
soccer:[['Ballon d’Or',1200],['FIFA World Cup Champion',2000],['UEFA Champions League Champion',1500],['League Champion',900],['Golden Boot',500],['Team of the Year',400],['Player of the Year',1000],['World record broken',200],['Hall of Fame Induction',2000]],
mlb:[['MLB MVP',1000],['World Series Champion',1500],['World Series MVP',1000],['MLB All-Star',250],['Rookie of the Year',500],['Cy Young Award',900],['Gold Glove',300],['Silver Slugger',350],['MLB record broken',200],['Hall of Fame Induction',2000]]};
var FIRST=['Andre','Marcus','Jalen','Cameron','Isaiah','Malik','Darius','Julian','Tyrese','Noah','Ethan','Mateo','Luca','Jordan','Devin','Xavier','Miles','Adrian','Kai','Antonio'];
var LAST=['Carter','Johnson','Walker','Brooks','Rivera','Santos','Bennett','Williams','Morgan','Coleman','Thompson','Evans','Howard','Robinson','King','Mitchell','Reed','Parker','Davis','Miller'];
var activeSport=(new URLSearchParams(location.search).get('sport')||'nba').toLowerCase();
if(!INFO[activeSport])activeSport='nba';
var store=readStore(),currentTab='overview',tradeOffer=null,offers=[],selectedAttr='',simulating=false,root=null;
var rawSet=Storage.prototype.setItem;
function clone(v){return JSON.parse(JSON.stringify(v))}
function readJSON(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
function readStore(){var v=readJSON(STORE_KEY,{});if(!v||typeof v!=='object')v={};v.saves=v.saves||{};v.active=v.active||{};['nba','nfl','soccer','mlb'].forEach(function(s){if(!Array.isArray(v.saves[s]))v.saves[s]=[]});return v}
function writeStore(){try{rawSet.call(localStorage,STORE_KEY,JSON.stringify(store))}catch(e){console.warn('Career save unavailable',e)}}
function profiles(){return readJSON(PROFILE_KEY,{})}
function activeSlot(sp){return (store.saves[sp]||[]).find(function(x){return x.id===store.active[sp]})||null}
function getProfile(){return window.ERPro&&window.ERPro.getSport()===activeSport?window.ERPro.getProfile():(profiles()[activeSport]||null)}
var NFL_RATING_WEIGHTS={
 QB:{'Throw Power':15,'Short Accuracy':20,'Deep Accuracy':20,'Throw on Run':10,'Awareness':15,'Speed':5,'Acceleration':5,'Carrying':5,'Stamina':5},
 WR:{'Catching':25,'Route Running':20,'Speed':15,'Acceleration':10,'Awareness':15,'Stamina':10,'Carrying':5},
 RB:{'Carrying':25,'Speed':20,'Acceleration':15,'Awareness':15,'Stamina':10,'Catching':10,'Route Running':5},
 TE:{'Catching':25,'Route Running':15,'Speed':15,'Acceleration':10,'Awareness':15,'Stamina':10,'Carrying':10},
 LB:{'Tackling':25,'Awareness':20,'Speed':15,'Acceleration':10,'Stamina':15,'Catching':5,'Carrying':5,'Route Running':5},
 CB:{'Speed':25,'Acceleration':20,'Catching':20,'Awareness':15,'Tackling':10,'Stamina':5,'Route Running':5},
 S:{'Awareness':25,'Tackling':20,'Speed':15,'Acceleration':10,'Catching':15,'Stamina':10,'Route Running':5},
 DL:{'Tackling':30,'Awareness':20,'Stamina':20,'Speed':10,'Acceleration':10,'Carrying':5,'Catching':5},
 OL:{'Awareness':25,'Stamina':20,'Tackling':20,'Speed':10,'Acceleration':10,'Carrying':5,'Catching':5,'Route Running':5}
};
function averageRating(attrs){var a=Object.keys(attrs||{}).map(function(k){return Number(attrs[k])}).filter(Number.isFinite);return a.length?Math.round(a.reduce(function(x,y){return x+Math.max(0,Math.min(99,y))},0)/a.length):70}
function rating(p){
 if(!p)return 70;
 if(window.ERPro&&typeof window.ERPro.getOverall==='function')return window.ERPro.getOverall(p);
 var attrs=p.attrs||{},sport=p.sport||activeSport,pos=String(p.position||'').toUpperCase(),weights=sport==='nfl'?NFL_RATING_WEIGHTS[pos]:null;
 if(!weights)return averageRating(attrs);
 var total=0,weightTotal=0;
 Object.keys(weights).forEach(function(key){var value=Number(attrs[key]);if(Number.isFinite(value)){var weight=weights[key];total+=Math.max(0,Math.min(99,value))*weight;weightTotal+=weight}});
 return weightTotal?Math.round(total/weightTotal):averageRating(attrs);
}
window.ERCareerRatings={rating:rating,average:averageRating,weights:NFL_RATING_WEIGHTS};
function lengthFor(sp,p){var x=window.ERPro&&window.ERPro.getSports?window.ERPro.getSports()[sp]:null;return x&&x.length&&typeof x.length==='object'?(x.length[p&&p.level]||x.length.pro||INFO[sp].length):INFO[sp].length}
function salary(p){var base={nba:1.2,nfl:.9,soccer:1.1,mlb:.8}[p.sport]||1;return Math.max(.7,Math.round(base*Math.pow(Math.max(60,rating(p))/75,2)*10)/10)}
function makeDepth(sp,p){var rows=[];INFO[sp].positions.forEach(function(pos,i){rows.push({id:sp+pos+'1',pos:pos,name:pos===p.position?p.name:FIRST[(i*3+2)%20]+' '+LAST[(i*5+1)%20],rating:Math.max(60,rating(p)-2+i%4),starter:true});rows.push({id:sp+pos+'2',pos:pos,name:FIRST[(i*5+7)%20]+' '+LAST[(i*7+4)%20],rating:65+(i*7)%19,starter:false})});return rows}
function blankCareer(sp,p){return {age:p.level==='college'?19:22,seasons:0,season:Number(p.season||1),seasonGames:Number(p.played||0)%lengthFor(sp,p),seasonWins:0,seasonLosses:0,seasonValue:0,games:Number(p.played||0),trainingPoints:5,legacyPoints:0,awards:[],history:[],championships:0,status:'ACTIVE',retiredAt:null,contract:{salary:salary(p),years:4,status:'SIGNED',team:p.team||''},depthChart:makeDepth(sp,p),trades:[]}}
function createSlot(sp,p,name){var q=clone(p);q.sport=sp;q.played=0;q.wins=0;q.losses=0;q.draws=0;q.points=0;q.xp=0;q.season=1;q.history=[];return {id:'career-'+Date.now()+'-'+Math.floor(Math.random()*99999),name:name||q.name||'New Career',sport:sp,createdAt:Date.now(),profile:q,career:blankCareer(sp,q)}}
function boot(){var s=activeSlot(activeSport);if(s&&s.profile){var all=profiles();all[activeSport]=clone(s.profile);try{rawSet.call(localStorage,PROFILE_KEY,JSON.stringify(all))}catch(e){}}}
boot();
function syncProfile(value){try{var all=JSON.parse(value||'{}'),s=activeSlot(activeSport);if(s&&all[activeSport]){s.profile=clone(all[activeSport]);writeStore()}}catch(e){}}
Storage.prototype.setItem=function(k,v){rawSet.call(this,k,v);if(k===PROFILE_KEY&&!window.__ERCareerSyncing)syncProfile(v)};
function ensure(sp){if(!activeSlot(sp)&&window.ERPro){var s=createSlot(sp,window.ERPro.getProfile());store.saves[sp].push(s);store.active[sp]=s.id;writeStore()}return activeSlot(sp)}
function career(){var s=activeSlot(activeSport);return s?s.career:null}
function saveCurrent(){var s=activeSlot(activeSport),p=getProfile();if(s&&p){s.profile=clone(p);writeStore()}}
function activate(id){var s=(store.saves[activeSport]||[]).find(function(x){return x.id===id});if(!s)return;store.active[activeSport]=id;writeStore();if(window.ERPro)window.ERPro.loadProfile(activeSport,s.profile);render()}
function newCareer(){var a=store.saves[activeSport]||[];if(a.length>=5){toast('All 5 career slots are full. Delete one first.');return}var p=getProfile();if(!p){toast('Build your player first.');return}var s=createSlot(activeSport,p,'CAREER '+(a.length+1));a.push(s);store.saves[activeSport]=a;store.active[activeSport]=s.id;writeStore();if(window.ERPro)window.ERPro.loadProfile(activeSport,s.profile);currentTab='overview';render();toast('New career created.')}
function deleteCareer(){var a=store.saves[activeSport]||[],s=activeSlot(activeSport);if(!s||a.length<2){toast('Keep at least one save slot.');return}if(!confirm('Delete '+s.name+'? This cannot be recovered.'))return;store.saves[activeSport]=a.filter(function(x){return x.id!==s.id});store.active[activeSport]=store.saves[activeSport][0].id;writeStore();if(window.ERPro)window.ERPro.loadProfile(activeSport,store.saves[activeSport][0].profile);render();toast('Career slot deleted.')}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function money(n){return '$'+Number(n||0).toFixed(1)+'M'}
function tier(n){return n>=10000?'GOAT':n>=7500?'HALL OF FAME':n>=5000?'ALL-TIME GREAT':n>=2500?'SUPERSTAR':n>=1000?'RISING LEGEND':'PROSPECT'}
function hofScore(s){var c=s.career||{},p=s.profile||{};return Number(c.legacyPoints||0)+Math.min(1200,Number(c.seasons||0)*45)+Math.min(600,Number(p.played||0)*2)}
function give(c,label,points){var n=Number(c.season||1);if((c.awards||[]).some(function(a){return a.label===label&&a.season===n}))return false;c.awards.unshift({label:label,points:points,season:n,date:Date.now()});c.legacyPoints=(c.legacyPoints||0)+points;if(/champion|championship|super bowl|world series/i.test(label))c.championships=(c.championships||0)+1;return true}
function awardSeason(sp,s){var c=s.career,p=s.profile,o=rating(p),g=c.seasonGames||INFO[sp].length,w=c.seasonWins||0,r=g?w/g:0,earned=[];function a(n,v){if(give(c,n,v))earned.push(n)}
 if(sp==='nba'){if(o>=86&&r>=.59)a('NBA MVP',1000);if(o>=80&&r>=.48)a('NBA All-Star',250);if(o>=82&&r>=.55)a('All-NBA First Team',400);if(o>=84&&r>=.55&&Number(p.attrs['Perimeter Defense']||p.attrs.Block||70)>=82)a('Defensive Player of the Year',600);if(o>=84&&c.seasonValue>=1600)a('Scoring Champion',350);if(w>=Math.ceil(g*.62)&&Math.random()<.22+(o-80)*.012){a('NBA Championship',1500);a('Finals MVP',1000)}if(c.seasons===0&&o>=75)a('Rookie of the Year',500)}
 else if(sp==='nfl'){if(o>=87&&r>=.62&&(p.position==='QB'||c.seasonValue>=2500))a('NFL MVP',1000);if(o>=80&&r>=.47)a('Pro Bowl',250);if(o>=83&&r>=.53)a('First-Team All-Pro',400);if(o>=84&&p.position==='QB'&&c.seasonValue>=3500)a('Passing / Rushing / Receiving Leader',350);if(o>=80&&c.seasons===0)a('Offensive Rookie of the Year',500);if(w>=Math.ceil(g*.65)&&Math.random()<.24+(o-80)*.012){a('Super Bowl Champion',1500);if(o>=86)a('Super Bowl MVP',1000)}if(o>=84&&p.position==='LB'&&r>=.55)a('Defensive Player of the Year',600)}
 else if(sp==='soccer'){if(o>=87&&r>=.58&&c.seasonValue>=20)a('Ballon d’Or',1200);if(o>=80&&r>=.48)a('Team of the Year',400);if(o>=82&&r>=.55&&c.seasonValue>=18)a('Golden Boot',500);if(w>=Math.ceil(g*.58)&&Math.random()<.3+(o-80)*.01)a('League Champion',900);if(o>=86&&r>=.57&&Math.random()<.28)a('UEFA Champions League Champion',1500);if(o>=88&&c.seasonValue>=24)a('Player of the Year',1000);if(c.season%4===0&&o>=85&&Math.random()<.24)a('FIFA World Cup Champion',2000)}
 else{if(o>=86&&r>=.56&&c.seasonValue>=110)a('MLB MVP',1000);if(o>=80&&r>=.48)a('MLB All-Star',250);if(o>=82&&r>=.52)a('Silver Slugger',350);if(o>=82&&r>=.52)a('Gold Glove',300);if(p.position==='P'&&o>=84&&r>=.52)a('Cy Young Award',900);if(o>=80&&c.seasons===0)a('Rookie of the Year',500);if(w>=Math.ceil(g*.57)&&Math.random()<.2+(o-80)*.012){a('World Series Champion',1500);if(o>=86)a('World Series MVP',1000)}}
 return earned}
function completeSeason(sp,s){
 var c=s.career,p=s.profile,n=c.season,earned=awardSeason(sp,s);
 c.history.unshift({season:n,team:p.team,record:(c.seasonWins||0)+'-'+(c.seasonLosses||0),games:c.seasonGames,awards:earned.slice(),value:c.seasonValue});
 c.history=c.history.slice(0,24);c.seasons=(c.seasons||0)+1;c.age=(c.age||22)+1;c.trainingPoints=(c.trainingPoints||0)+3;
 if(c.contract&&c.contract.years>0)c.contract.years--;if(c.contract&&c.contract.years<=0)c.contract.status='FREE AGENT';
 c.season=Number(p.season||n+1);c.seasonGames=0;c.seasonWins=0;c.seasonLosses=0;c.seasonValue=0;
 toast('Season '+n+' complete. '+(earned.length?earned.join(' · '):'Keep building your legacy.')+' +3 training points.');
}
function handleGameAward(e){
 var d=e.detail||{},sp=d.sport||activeSport;if(!INFO[sp])return;activeSport=sp;
 var s=ensure(sp);if(!s)return;var c=s.career;if(c.status==='RETIRED')return;
 c.games=(c.games||0)+1;c.seasonGames=(c.seasonGames||0)+1;c.seasonValue=(c.seasonValue||0)+Number(d.value||0);
 if(d.won)c.seasonWins=(c.seasonWins||0)+1;else if(!d.tied)c.seasonLosses=(c.seasonLosses||0)+1;
 c.trainingPoints=(c.trainingPoints||0)+(d.won?2:1);c.lastGame={value:d.value||0,won:!!d.won,tied:!!d.tied,date:Date.now()};
 if(c.seasonGames>=lengthFor(sp,s.profile))completeSeason(sp,s);saveCurrent();if(!simulating)render();
}
function winChance(p){return Math.max(.18,Math.min(.88,.46+(rating(p)-70)*.012))}
function simValue(sp,o){if(sp==='nba')return Math.round(12+Math.random()*19+(o-70)*.22);if(sp==='nfl')return Math.round(130+Math.random()*155+(o-70)*3.1);if(sp==='soccer')return Math.round(Math.random()*2+(o-70)*.035);return Math.round(Math.random()*3+(o-70)*.025)}
function simulateGame(){var p=getProfile(),c=career();if(!p||!c)return;if(c.status==='RETIRED'){toast('This player has retired. Start a new career to play again.');return}if(window.ERPro)window.ERPro.awardGame(simValue(activeSport,rating(p)),Math.random()<winChance(p),false)}
function simulateSeason(){var p=getProfile(),c=career();if(!p||!c)return;if(c.status==='RETIRED'){toast('This player has retired.');return}var left=Math.max(0,lengthFor(activeSport,p)-(c.seasonGames||0));if(!left){toast('Season already complete.');return}var chance=winChance(p);simulating=true;for(var i=0;i<left;i++)if(window.ERPro)window.ERPro.awardGame(simValue(activeSport,rating(p)),Math.random()<chance,false);simulating=false;saveCurrent();render();toast('Simulated '+left+' games.')}
function upgradeAttribute(attr){var c=career(),p=getProfile();if(!c||!p||!attr)return;if(c.trainingPoints<1){toast('You need a training point. Play games to earn more.');return}if(!p.attrs||!(attr in p.attrs)){toast('Attribute not available.');return}if(Number(p.attrs[attr])>=99){toast('Attribute already maxed.');return}p.attrs[attr]=Math.min(99,Number(p.attrs[attr])+1);c.trainingPoints--;if(window.ERPro){window.ERPro.save();window.ERPro.render()}saveCurrent();render();toast(attr+' upgraded to '+p.attrs[attr]+'.')}
function teamList(sp,p){if(window.ERPro&&window.ERPro.getSports){var x=window.ERPro.getSports()[sp];if(x&&x.teams&&x.teams[p.level])return x.teams[p.level].slice()}return ['Rivals City','Metro United','Coastal Stars']}
function changeTeam(t){var p=getProfile(),c=career();if(!p||!c||!t)return;p.team=t;if(c.contract)c.contract.team=t;if(window.ERPro){window.ERPro.save();window.ERPro.render()}saveCurrent();render();toast('Team changed to '+t+'.')}
function requestTrade(){var p=getProfile(),c=career();if(!p||!c)return;var a=teamList(activeSport,p).filter(function(t){return t!==p.team});if(!a.length){toast('No other teams at this level.');return}var t=a[Math.floor(Math.random()*a.length)];tradeOffer={team:t,salary:Math.round((c.contract.salary||salary(p))*(.92+Math.random()*.34)*10)/10,years:2+Math.floor(Math.random()*3)};render();toast('Trade offer arrived from '+t+'.')}
function acceptTrade(){var p=getProfile(),c=career();if(!tradeOffer||!p||!c)return;var old=p.team,t=tradeOffer.team;p.team=t;c.trades.unshift({from:old,to:t,season:c.season,date:Date.now()});c.contract={salary:tradeOffer.salary,years:tradeOffer.years,status:'SIGNED',team:t};tradeOffer=null;if(window.ERPro){window.ERPro.save();window.ERPro.render()}saveCurrent();render();toast('Trade accepted. Welcome to '+t+'.')}
function createOffers(){var p=getProfile();if(!p)return;var a=teamList(activeSport,p).filter(function(t){return t!==p.team});if(!a.length)a=[p.team];var base=salary(p);offers=a.slice(0,3).map(function(t,i){return {team:t,years:2+Math.floor(Math.random()*4),salary:Math.round(base*(.88+Math.random()*.5+i*.04)*10)/10}});render()}
function signOffer(i){var o=offers[i],p=getProfile(),c=career();if(!o||!p||!c)return;p.team=o.team;c.contract={salary:o.salary,years:o.years,status:'SIGNED',team:o.team};offers=[];if(window.ERPro){window.ERPro.save();window.ERPro.render()}saveCurrent();render();toast('Contract signed: '+money(o.salary)+' per year for '+o.years+' years.')}
function toggleStarter(id){var c=career();if(!c)return;var x=(c.depthChart||[]).find(function(v){return v.id===id});if(!x)return;var v=!x.starter;c.depthChart.forEach(function(q){if(q.pos===x.pos)q.starter=false});x.starter=v;saveCurrent();render()}
function retire(){var s=activeSlot(activeSport),c=career(),p=getProfile();if(!s||!c||!p)return;if(c.status==='RETIRED'){toast('Already retired.');return}if(!confirm('Retire '+p.name+' from sports? This ends the active career.'))return;c.status='RETIRED';c.retiredAt={season:c.season,age:c.age};var years=c.seasons||0,mvp=(c.awards||[]).some(function(a){return /MVP|Ballon d’Or|Cy Young/i.test(a.label)}),ok=c.legacyPoints>=7500||(c.legacyPoints>=5000&&years>=10&&mvp)||(c.legacyPoints>=6000&&years>=15);if(ok){give(c,'Hall of Fame Induction',2000);c.hofStatus='INDUCTED'}else c.hofStatus='NOT INDUCTED';saveCurrent();render();toast(ok?'Retired. Hall of Fame induction earned.':'Retired. Career saved, but not inducted.')}
function toast(msg){var el=document.getElementById('erCareerToast');if(!el){el=document.createElement('div');el.id='erCareerToast';el.className='er-career-toast';document.body.appendChild(el)}el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(function(){el.classList.remove('show')},2600)}
function card(label,value,sub){return '<div class="er-stat"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong><small>'+esc(sub||'')+'</small></div>'}
function progress(c,len){var n=Math.min(100,Math.round((c.seasonGames||0)/len*100));return '<div class="er-progress"><i style="width:'+n+'%"></i></div><div class="er-progress-meta"><span>'+c.seasonGames+' / '+len+' games</span><span>'+n+'%</span></div>'}
function renderOverview(s){
 var c=s.career,p=s.profile,len=lengthFor(activeSport,p),k=c.contract||{salary:salary(p),years:4,status:'SIGNED'};
 return '<div class="er-stat-grid">'+card('LEGACY POINTS',(c.legacyPoints||0).toLocaleString(),tier(c.legacyPoints||0))+card('PLAYER OVERALL',rating(p)+' OVR','Current build rating')+card('CAREER SEASONS',c.seasons||0,'Age '+c.age)+card('CAREER RECORD',(p.wins||0)+'-'+(p.losses||0),'Games '+(p.played||0))+'</div>'+
 '<div class="er-panel"><div class="er-panel-head"><div><span class="er-kicker">CURRENT SEASON</span><h3>SEASON '+c.season+' · '+esc(p.team||'UNSIGNED')+'</h3></div><span class="er-pill">'+c.status+'</span></div>'+progress(c,len)+'<div class="er-season-mini"><div><b>'+c.seasonWins+'</b><small>WINS</small></div><div><b>'+c.seasonLosses+'</b><small>LOSSES</small></div><div><b>'+c.seasonValue+'</b><small>'+INFO[activeSport].unit+'</small></div><div><b>'+c.trainingPoints+'</b><small>TRAINING PTS</small></div></div><div class="er-actions"><button class="er-btn primary" data-action="simulate-game" '+(c.status==='RETIRED'?'disabled':'')+'>SIMULATE NEXT GAME</button><button class="er-btn secondary" data-action="simulate-season" '+(c.status==='RETIRED'?'disabled':'')+'>SIMULATE REST OF SEASON</button></div></div>'+
 '<div class="er-two-col"><div class="er-panel"><span class="er-kicker">CONTRACT</span><h3>'+money(k.salary)+' / YEAR</h3><p>'+(k.status==='FREE AGENT'?'Free agent · choose a new team.':k.years+' years remaining · '+esc(k.team||p.team))+'</p><button class="er-btn ghost" data-action="contracts">VIEW CONTRACT OFFERS</button></div><div class="er-panel"><span class="er-kicker">LEGACY STATUS</span><h3>'+tier(c.legacyPoints||0)+'</h3><p>'+(c.hofStatus==='INDUCTED'?'Hall of Fame member':(c.legacyPoints||0)+' points toward Hall of Fame eligibility')+'</p><button class="er-btn ghost" data-tab="legacy">VIEW HALL OF FAME →</button></div></div>'+
 '<div class="er-panel"><span class="er-kicker">CAREER TIMELINE</span><h3>RECENT SEASONS</h3>'+((c.history||[]).length?'<div class="er-history">'+c.history.slice(0,5).map(function(h){return '<div class="er-history-row"><b>SEASON '+h.season+'</b><span>'+esc(h.team)+'</span><strong>'+esc(h.record)+'</strong><small>'+esc((h.awards||[]).join(' · ')||'No major awards')+'</small></div>'}).join('')+'</div>':'<div class="er-empty">Your first season is waiting. Every game adds to your story.</div>')+'</div>';
}
function renderSeason(s){
 var c=s.career,len=lengthFor(activeSport,s.profile);
 var awards=(c.awards||[]).filter(function(a){return a.season===c.season});
 return '<div class="er-panel"><span class="er-kicker">SEASON '+c.season+'</span><h3>'+esc(s.profile.team)+' · '+INFO[activeSport].name+'</h3>'+progress(c,len)+'<div class="er-season-mini"><div><b>'+c.seasonWins+'</b><small>WINS</small></div><div><b>'+c.seasonLosses+'</b><small>LOSSES</small></div><div><b>'+c.seasonValue+'</b><small>'+INFO[activeSport].unit+'</small></div><div><b>'+Math.max(0,len-c.seasonGames)+'</b><small>REMAINING</small></div></div><div class="er-actions"><button class="er-btn primary" data-action="simulate-game" '+(c.status==='RETIRED'?'disabled':'')+'>PLAY / SIMULATE NEXT GAME</button><button class="er-btn secondary" data-action="simulate-season" '+(c.status==='RETIRED'?'disabled':'')+'>SIMULATE REMAINING SCHEDULE</button></div></div><div class="er-panel"><span class="er-kicker">SEASON AWARDS</span><h3>AWARDS EARNED THIS SEASON</h3>'+(awards.length?'<div class="er-award-list">'+awards.map(function(a){return '<div><b>'+esc(a.label)+'</b><strong>+'+a.points.toLocaleString()+'</strong></div>'}).join('')+'</div>':'<div class="er-empty">No awards yet. Keep performing and winning.</div>')+'</div>';
}
function renderDevelopment(s){
 var c=s.career,p=s.profile,attrs=Object.keys(p.attrs||{}),sel=selectedAttr&&attrs.indexOf(selectedAttr)>=0?selectedAttr:(attrs[0]||'');
 if(!sel)return '<div class="er-empty">Build your player to unlock development.</div>';
 selectedAttr=sel;
 return '<div class="er-two-col"><div class="er-panel"><span class="er-kicker">PLAYER DEVELOPMENT</span><h3>TRAINING POINTS: '+c.trainingPoints+'</h3><p>Earn 1 point after a loss or draw and 2 after a win. Finish a season for 3 bonus points. Each point adds +1 to one attribute.</p><label class="er-label">CHOOSE ATTRIBUTE<select class="er-select" id="erAttrSelect">'+attrs.map(function(a){return '<option value="'+esc(a)+'" '+(a===sel?'selected':'')+'>'+esc(a)+' · '+p.attrs[a]+'</option>'}).join('')+'</select></label><button class="er-btn primary" data-action="upgrade" '+(c.trainingPoints<1||Number(p.attrs[sel])>=99?'disabled':'')+'>UPGRADE SELECTED ATTRIBUTE +1</button></div><div class="er-panel"><span class="er-kicker">CURRENT BUILD</span><h3>'+rating(p)+' OVR</h3><div class="er-attribute-list">'+attrs.map(function(a){var v=Number(p.attrs[a]||0);return '<div class="er-attribute"><span>'+esc(a)+'</span><b>'+v+'</b><i><em style="width:'+Math.max(0,Math.min(100,v))+'%"></em></i></div>'}).join('')+'</div></div></div>';
}
function renderFront(s){
 var c=s.career,p=s.profile,teams=teamList(activeSport,p),k=c.contract||{salary:salary(p),years:4,status:'SIGNED'},depth=c.depthChart||[];
 var offerHtml=offers.length?'<div class="er-offers">'+offers.map(function(o,i){return '<div class="er-offer"><div><b>'+esc(o.team)+'</b><small>'+o.years+' years · '+money(o.salary)+' / year</small></div><button class="er-btn primary" data-action="sign-contract" data-index="'+i+'">SIGN</button></div>'}).join('')+'</div>':'';
 var tradeHtml=tradeOffer?'<div class="er-trade"><div><span class="er-kicker">TRADE OFFER</span><b>'+esc(tradeOffer.team)+'</b><small>'+tradeOffer.years+' years · '+money(tradeOffer.salary)+' / year</small></div><div class="er-actions"><button class="er-btn primary" data-action="accept-trade">ACCEPT</button><button class="er-btn ghost" data-action="reject-trade">REJECT</button></div></div>':'';
 return '<div class="er-two-col"><div class="er-panel"><span class="er-kicker">TEAM MANAGEMENT</span><h3>'+esc(p.team)+'</h3><label class="er-label">CURRENT TEAM<select id="erTeamSelect" class="er-select">'+teams.map(function(t){return '<option value="'+esc(t)+'" '+(t===p.team?'selected':'')+'>'+esc(t)+'</option>'}).join('')+'</select></label><div class="er-actions"><button class="er-btn secondary" data-action="change-team">CONFIRM TEAM</button><button class="er-btn ghost" data-action="request-trade">REQUEST TRADE</button></div>'+tradeHtml+'<div class="er-divider"></div><span class="er-kicker">CONTRACT</span><h3>'+money(k.salary)+' / YEAR</h3><p>'+esc(k.status)+' · '+k.years+' years remaining</p><button class="er-btn ghost" data-action="contracts">EXPLORE CONTRACT OFFERS</button>'+offerHtml+'</div>'+
 '<div class="er-panel"><span class="er-kicker">DEPTH CHART</span><h3>STARTERS & ROTATION</h3><p>Promote a player to the starting role for their position. Your depth chart is saved in this career slot.</p><div class="er-depth">'+depth.map(function(x){return '<div class="er-depth-row"><span class="er-pos">'+esc(x.pos)+'</span><div><b>'+esc(x.name)+'</b><small>'+(x.starter?'STARTER':'BENCH')+'</small></div><strong>'+x.rating+'</strong><button class="er-mini-btn" data-action="toggle-starter" data-id="'+esc(x.id)+'">'+(x.starter?'BENCH':'START')+'</button></div>'}).join('')+'</div></div></div>';
}
function renderLegacy(s){
 var c=s.career,all=(store.saves[activeSport]||[]).slice().sort(function(a,b){return hofScore(b)-hofScore(a)}),rank=all.findIndex(function(x){return x.id===s.id})+1,awards=(c.awards||[]).slice().sort(function(a,b){return b.date-a.date}),catalog=CATALOG[activeSport]||[];
 return '<div class="er-legacy-hero"><div><span class="er-kicker">CAREER LEGACY SCORE</span><strong>'+(c.legacyPoints||0).toLocaleString()+'</strong><small>'+tier(c.legacyPoints||0)+'</small></div><div class="er-legacy-rank"><span>ALL-TIME RANK</span><b>#'+(rank||'—')+'</b><small>Saved careers in this sport</small></div><div class="er-legacy-rank"><span>HALL OF FAME</span><b>'+(c.hofStatus==='INDUCTED'?'INDUCTED':'NOT YET')+'</b><small>'+(c.status==='RETIRED'?'Retired':'Retirement required')+'</small></div></div>'+
 '<div class="er-two-col"><div class="er-panel"><span class="er-kicker">ACHIEVEMENT HISTORY</span><h3>'+awards.length+' CAREER ACHIEVEMENTS</h3>'+(awards.length?'<div class="er-award-list">'+awards.map(function(a){return '<div><b>'+esc(a.label)+' <small>SEASON '+a.season+'</small></b><strong>+'+a.points.toLocaleString()+'</strong></div>'}).join('')+'</div>':'<div class="er-empty">Your trophy case is empty. Start winning.</div>')+'<div class="er-divider"></div><span class="er-kicker">RETIREMENT</span><p>'+(c.status==='RETIRED'?'Career complete · retired at age '+(c.retiredAt?c.retiredAt.age:c.age):'Retire to calculate Hall of Fame eligibility and lock in your final legacy.')+'</p><button class="er-btn danger" data-action="retire" '+(c.status==='RETIRED'?'disabled':'')+'>RETIRE PLAYER</button></div>'+
 '<div class="er-panel"><span class="er-kicker">HALL OF FAME LEADERBOARD</span><h3>GREATEST CAREERS</h3><div class="er-leaderboard">'+all.slice(0,10).map(function(x,i){return '<div class="er-leader-row"><b>#'+(i+1)+'</b><span>'+esc(x.profile.name)+'</span><strong>'+(x.career.legacyPoints||0).toLocaleString()+'</strong><small>'+esc(tier(x.career.legacyPoints||0))+'</small></div>'}).join('')+'</div></div></div>'+
 '<div class="er-panel"><span class="er-kicker">LEGACY POINT VALUES</span><h3>'+INFO[activeSport].name+' ACHIEVEMENTS</h3><div class="er-award-list">'+catalog.map(function(a){return '<div><b>'+esc(a[0])+'</b><strong>+'+a[1].toLocaleString()+'</strong></div>'}).join('')+'</div><p class="er-fine">Legacy tiers: Prospect 0–999 · Rising Legend 1,000–2,499 · Superstar 2,500–4,999 · All-Time Great 5,000–7,499 · Hall of Fame 7,500–9,999 · GOAT 10,000+.</p></div>';
}
function render(){
 if(!root||!window.ERPro)return;
 activeSport=window.ERPro.getSport()||activeSport;
 var s=ensure(activeSport);if(!s)return;var c=s.career,p=s.profile,slots=store.saves[activeSport]||[];
 var opts=slots.map(function(x,i){return '<option value="'+esc(x.id)+'" '+(x.id===s.id?'selected':'')+'>'+esc(x.name||('CAREER '+(i+1)))+' · '+(x.career.status==='RETIRED'?'RETIRED':'ACTIVE')+'</option>'}).join('');
 var tabs=[['overview','OVERVIEW'],['season','SEASON'],['development','DEVELOPMENT'],['front','FRONT OFFICE'],['legacy','LEGACY / HOF']];
 var nav=tabs.map(function(t){return '<button class="er-tab '+(currentTab===t[0]?'active':'')+'" data-tab="'+t[0]+'">'+t[1]+'</button>'}).join('');
 var pane=currentTab==='season'?renderSeason(s):currentTab==='development'?renderDevelopment(s):currentTab==='front'?renderFront(s):currentTab==='legacy'?renderLegacy(s):renderOverview(s);
 root.innerHTML='<div class="er-career-head"><div><span class="er-kicker">ERA RIVALS · PLAYER CAREER</span><h2>CAREER MANAGEMENT</h2><p>Multiple saves, development, seasons, contracts, trades and your all-time legacy.</p></div><div class="er-save-tools"><label class="er-label">SAVE SLOT<select id="erSlotSelect" class="er-select">'+opts+'</select></label><button class="er-btn primary" data-action="new-slot">+ NEW CAREER</button><button class="er-btn danger-outline" data-action="delete-slot">DELETE</button></div></div>'+
 '<div class="er-career-status"><span>'+INFO[activeSport].emoji+' '+INFO[activeSport].name+'</span><span>SEASON '+c.season+'</span><span>AGE '+c.age+'</span><span>'+esc(p.team||'UNSIGNED')+'</span><span class="er-local-save">SAVED ON THIS DEVICE</span></div><nav class="er-tabs">'+nav+'</nav><div class="er-pane">'+pane+'</div>';
}
function clickHandler(e){
 var t=e.target.closest('[data-tab]');if(t){currentTab=t.dataset.tab;render();return}
 var el=e.target.closest('[data-action]');if(!el)return;var a=el.dataset.action;
 if(a==='new-slot')newCareer();else if(a==='delete-slot')deleteCareer();else if(a==='simulate-game')simulateGame();else if(a==='simulate-season')simulateSeason();else if(a==='upgrade')upgradeAttribute(selectedAttr);
 else if(a==='change-team'){var q=document.getElementById('erTeamSelect');if(q)changeTeam(q.value)}
 else if(a==='request-trade')requestTrade();else if(a==='accept-trade')acceptTrade();else if(a==='reject-trade'){tradeOffer=null;render()}
 else if(a==='contracts')createOffers();else if(a==='sign-contract')signOffer(Number(el.dataset.index));else if(a==='toggle-starter')toggleStarter(el.dataset.id);else if(a==='retire')retire();
}
function mount(){
 if(!window.ERPro)return;ensure(activeSport);
 var page=document.getElementById('career');if(!page)return;
 root=document.getElementById('erCareerApp');
 if(!root){root=document.createElement('section');root.id='erCareerApp';root.className='er-career-app';page.appendChild(root)}
 root.addEventListener('click',clickHandler);
 root.addEventListener('change',function(e){if(e.target.id==='erSlotSelect')activate(e.target.value);if(e.target.id==='erAttrSelect'){selectedAttr=e.target.value;render()}});
 window.addEventListener('er:profile-saved',function(e){if(!e.detail||e.detail.sport===activeSport){saveCurrent();if(!simulating)render()}});
 window.addEventListener('er:game-awarded',handleGameAward);
 window.addEventListener('er:sport-changed',function(e){activeSport=e.detail&&e.detail.sport||activeSport;var s=ensure(activeSport);if(s&&window.ERPro)window.ERPro.loadProfile(activeSport,s.profile);render()});
 document.addEventListener('click',function(e){var b=e.target.closest('[data-view="game"]');if(b){var s=activeSlot(activeSport);if(s&&s.career.status==='RETIRED'){e.preventDefault();e.stopImmediatePropagation();toast('This player has retired. Create a new career to play.')}}},true);
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();