(function(){
'use strict';
const KEY='era_rivals_recruiting_v1';
const POSITIONS=['QB','RB','WR','TE','OL','DL','LB','CB','S'];
const SCHOOLS=[
 {id:'baldwin',name:'Baldwin Prep',city:'San Juan',prestige:76,colors:['#d4f36b','#14251d']},
 {id:'coastal',name:'Coastal State',city:'Miami, FL',prestige:88,colors:['#65b8ff','#10243b']},
 {id:'mountain',name:'Mountain Tech',city:'Denver, CO',prestige:81,colors:['#e7b85b','#292016']},
 {id:'metro',name:'Metro University',city:'New York, NY',prestige:92,colors:['#e68ca4','#321b2b']}
];
const SEED=[
 ['Jalen Brooks','QB','Miami, FL',4,'Coastal High'],['Mateo Rivera','WR','San Juan, PR',3,'Baldwin Prep'],['Darius King','RB','Atlanta, GA',5,'Peachtree Academy'],['Noah Bennett','CB','Tampa, FL',3,'Bayview High'],['Isaiah Coleman','LB','Dallas, TX',4,'Northside'],['Kai Thompson','WR','Orlando, FL',2,'Lakeview High'],['Andre Walker','DL','Houston, TX',4,'Westfield'],['Julian Santos','QB','San Juan, PR',3,'Central Catholic'],['Devin Parker','TE','Jacksonville, FL',2,'Riverside'],['Miles Carter','S','Charlotte, NC',3,'Queen City'],['Cameron Reed','OL','Phoenix, AZ',4,'Desert Ridge'],['Tyrese Morgan','RB','New Orleans, LA',2,'St. Augustine'],['Eli Foster','WR','Savannah, GA',1,'Harbor High'],['Luis Vega','CB','Ponce, PR',1,'South Coast Academy']
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function makeProspect(row,i){
 const seed=(i*17+31)%23;
 const skill=()=>clamp(55+seed+(i%4)*5+Math.floor(Math.random()*13),45,97);
 const stars=row[3];
 return {id:'hs-'+String(i+1).padStart(3,'0'),name:row[0],position:row[1],hometown:row[2],school:row[4],classYear:2027,stars,rank:stars===5?Math.floor(i+1):stars===4?Math.floor(25+i*3):stars===3?Math.floor(80+i*5):Math.floor(180+i*8),games:[],scoutLevel:0,scoutedGames:0,interest:{baldwin:15,coastal:stars>=4?25:10,mountain:20,metro:stars===5?35:12},offers:[],commitment:null,interview:null,attributes:{athleticism:skill(),technique:skill(),awareness:skill(),workEthic:skill(),coachability:skill(),durability:skill()},potential:{low:clamp(65+stars*4-8,50,92),high:clamp(72+stars*5+seed%8,65,99)},trueOverall:clamp(58+stars*5+seed%13,55,96),notes:[]};
}
function freshState(){return {version:1,week:1,season:2026,schoolId:'baldwin',budget:12,scouts:2,prospects:SEED.map(makeProspect),watched:[],inbox:[{id:'welcome',text:'Welcome to recruiting. Start by scouting prospects and attending their games.',week:1}],history:[],lastAdvance:null};}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.version===1&&Array.isArray(s.prospects))return s;}catch(e){}return freshState();}
let state=load(),tab='board',selectedId=state.prospects[0]?.id||null,notice='';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function school(){return SCHOOLS.find(s=>s.id===state.schoolId)||SCHOOLS[0];}
function prospect(id){return state.prospects.find(p=>p.id===id);}
function gameStats(p,week){
 const form=(p.trueOverall-70)/12,base=p.position==='QB'?{passYds:155,td:1.2}:p.position==='RB'?{rushYds:62,td:.7}:p.position==='WR'||p.position==='TE'?{rec:4,recYds:58,td:.5}:{tackles:5,sacks:.3,int:.15};
 const variance=((week*7+p.id.charCodeAt(3)*3)%17)-8;
 const stat={week,opponent:['Central','West','North','South'][week%4]+' High',result:'',rating:clamp(Math.round(6.1+form*.25+variance*.09),4,10)};
 stat.result=((p.trueOverall+week*7)%5)>=2?'W':'L';
 Object.keys(base).forEach(k=>stat[k]=Math.max(0,Math.round(base[k]+form*(k==='passYds'?7:k==='rushYds'?4:k==='recYds'?5: k==='tackles'?0.3:0.08)+variance*(k==='passYds'?3:k==='rushYds'?2:k==='recYds'?2:0.2))));
 if(p.position==='QB')stat.completions=clamp( Math.round(18+form*.7+variance*.3),5,40);
 if(p.position==='WR'||p.position==='TE')stat.targets=stat.rec+Math.max(1,Math.round(2+variance*.15));
 if(['CB','S','LB','DL','OL'].includes(p.position)){stat.tackles=Math.max(1,Math.round(4+form*.15+variance*.2));stat.sacks=p.position==='DL'?Math.max(0,Math.round(form*.08+variance*.06)):0;stat.interceptions=['CB','S'].includes(p.position)&&week%4===0?1:0;}
 stat.plays=p.position==='QB'?['Reads the coverage and steps into a clean pocket.','Delivers a throw over the middle for a first down.',stat.td?'Finds the end zone for a touchdown.':'Checks down under pressure and keeps the drive alive.','Resets after pressure and finishes the series.']:p.position==='RB'?['Presses the line and finds a running lane.','Makes the first defender miss for extra yards.',stat.td?'Breaks through for a touchdown.':'Protects the ball through contact.','Shows patience behind the blockers.']:p.position==='WR'||p.position==='TE'?['Wins the release against press coverage.','Finds space in the zone and secures the catch.',stat.td?'Turns upfield and scores.':'Fights for yards after the catch.','Makes a key block on the perimeter.']:['Identifies the formation before the snap.','Wins the matchup and disrupts the play.','Shows pursuit effort from sideline to sideline.','Finishes the game with a key defensive stop.'];
 return stat;
}
function total(p,key){return p.games.reduce((n,g)=>n+(Number(g[key])||0),0);}
function reveal(p,amount){
 p.scoutedGames+=amount;p.scoutLevel=clamp(p.scoutLevel+amount,0,6);
 p.evaluation={confidence:clamp(25+p.scoutedGames*13,25,92),overallLow:clamp(p.trueOverall-15+Math.min(10,p.scoutLevel*2),40,99),overallHigh:clamp(p.trueOverall+14-Math.min(10,p.scoutLevel*2),45,99),potentialLow:p.potential.low,potentialHigh:p.potential.high};
}
function report(p,g,source){
 reveal(p,1);
 const note=g.rating>=8.5?'Dominated several key snaps.':g.rating>=7.2?'Productive, steady performance.':'Mixed outing; needs another evaluation.';
 const report={week:g.week,opponent:g.opponent,source,stats:{...g},note,confidence:p.evaluation.confidence};
 p.notes.unshift(report);state.history.unshift({prospect:p.name,position:p.position,week:g.week,source,note});
 return report;
}
function advanceWeek(){
 if(state.week>=12){notice='Regular recruiting season is complete. Start a new season in a future update.';render();return;}
 state.week++;state.prospects.forEach(p=>{
  const g=gameStats(p,state.week);p.games.push(g);
  if(p.offers.length&&p.commitment===null){const fit=p.interest[state.schoolId]||0;if(fit>70&&p.stars<=3&&state.week>8&&Math.random()<.08)p.commitment=state.schoolId;}
 });
 state.inbox.unshift({id:'week-'+state.week,text:'Week '+state.week+' results are available. Review prospect box scores and scout reports.',week:state.week});
 state.lastAdvance=Date.now();save();notice='Week '+state.week+' advanced. New prospect games are ready.';render();
}
function attend(id){
 const p=prospect(id);if(!p)return;
 let g=p.games.find(x=>x.week===state.week);
 if(!g){g=gameStats(p,state.week);p.games.push(g);}
 const r=report(p,g,'Your live visit');state.watched.unshift({id:p.id,week:state.week});
 p.interest[state.schoolId]=clamp((p.interest[state.schoolId]||0)+8,0,100);
 save();notice='You attended '+p.name+"'s game. Scouting confidence is now "+r.confidence+'%.';render();
}
function assignScout(id){
 const p=prospect(id);if(!p)return;
 if(state.budget<1){notice='Not enough recruiting budget for another scouting trip.';render();return;}
 state.budget-=1;let g=p.games.find(x=>x.week===state.week);if(!g){g=gameStats(p,state.week);p.games.push(g);}
 report(p,g,'Scout report');p.interest[state.schoolId]=clamp((p.interest[state.schoolId]||0)+4,0,100);
 save();notice='Scout report received for '+p.name+'. $1M recruiting budget used.';render();
}
function interview(id){
 const p=prospect(id);if(!p)return;
 if(!p.interview){p.interview={workEthic:p.attributes.workEthic>=82?'High':p.attributes.workEthic>=68?'Average':'Needs evaluation',coachability:p.attributes.coachability>=82?'High':p.attributes.coachability>=68?'Average':'Needs evaluation',goal:p.attributes.awareness>=82?'Wants to compete for a title':'Wants a clear development path'};p.scoutLevel=clamp(p.scoutLevel+1,0,6);}
 save();notice='Interview completed. Personality insights added to the file.';render();
}
function offer(id){
 const p=prospect(id);if(!p)return;
 if(p.commitment&&p.commitment!==state.schoolId){notice='This prospect has already committed elsewhere.';render();return;}
 if(!p.offers.includes(state.schoolId)){p.offers.push(state.schoolId);p.interest[state.schoolId]=clamp((p.interest[state.schoolId]||0)+18,0,100);}
 if(p.interest[state.schoolId]>=72&&state.week>=8)p.commitment=state.schoolId;
 save();notice=p.commitment===state.schoolId?p.name+' committed to '+school().name+'!':'Scholarship offer sent. Build trust with more visits and conversations.';render();
}
function switchTab(t){tab=t;render();}
function card(p){
 const chosen=selectedId===p.id,interest=p.interest[state.schoolId]||0,ev=p.evaluation;
 return '<button class="prospect-card '+(chosen?'selected':'')+'" data-select="'+p.id+'"><div class="avatar">'+esc(p.position)+'</div><div class="prospect-main"><strong>'+esc(p.name)+'</strong><span>'+esc(p.position)+' · '+esc(p.school)+' · '+esc(p.hometown)+'</span><div class="stars">'+('★'.repeat(p.stars))+('☆'.repeat(5-p.stars))+' <small>'+p.stars+'-STAR RECRUIT</small></div></div><div class="prospect-side"><b>'+ (ev?ev.overallLow+'–'+ev.overallHigh:'??–??')+'</b><small>EST. OVR</small><small>'+interest+'% interest</small></div></button>';
}
function detail(p){
 if(!p)return '<div class="empty">Select a prospect to open their recruiting file.</div>';
 const ev=p.evaluation,interest=p.interest[state.schoolId]||0;
 const stats=p.games.slice().reverse().map(g=>'<tr><td>Week '+g.week+'</td><td>'+esc(g.opponent)+'</td><td>'+esc(g.rating.toFixed(1))+'</td><td>'+ (g.passYds!==undefined?g.passYds+' pass yds':g.rushYds!==undefined?g.rushYds+' rush yds':g.recYds!==undefined?g.recYds+' rec yds':g.tackles+' tackles')+'</td><td>'+ (g.td??g.sacks??g.interceptions??0)+'</td></tr>').join('');
 const attributes=ev?Object.entries(p.attributes).map(([k,v])=>'<div class="attribute"><span>'+esc(k)+'</span><b>'+ (p.scoutLevel>=4?v:p.scoutLevel>=2?Math.round(v/10)*10+'–'+(Math.round(v/10)*10+9):'Unknown')+'</b></div>').join(''):'<div class="empty">Attributes are hidden until you scout this prospect.</div>';
 const interview=p.interview?'<div class="intel"><b>Interview notes</b><p>Work ethic: '+esc(p.interview.workEthic)+' · Coachability: '+esc(p.interview.coachability)+'</p><p>'+esc(p.interview.goal)+'</p></div>':'';
 return '<div class="detail-head"><div><span class="eyebrow">PROSPECT FILE · '+esc(p.id)+'</span><h2>'+esc(p.name)+'</h2><p>'+esc(p.position)+' · '+esc(p.school)+' · Class of '+p.classYear+'</p><div class="stars">'+('★'.repeat(p.stars))+('☆'.repeat(5-p.stars))+' <small>'+p.stars+' STAR</small></div></div><div class="rating-box"><strong>'+(ev?ev.overallLow+'–'+ev.overallHigh:'?')+'</strong><small>SCOUTED OVR RANGE</small></div></div><div class="meter-label"><span>Program interest</span><b>'+interest+'%</b></div><div class="meter"><i style="width:'+interest+'%"></i></div><div class="button-row"><button class="btn primary" data-action="attend" data-id="'+p.id+'">Attend game</button><button class="btn" data-action="scout" data-id="'+p.id+'">Send scout · $1M</button><button class="btn" data-action="interview" data-id="'+p.id+'">Interview</button><button class="btn" data-action="offer" data-id="'+p.id+'">Offer scholarship</button></div><h3>Evaluation & attributes</h3><div class="attributes">'+attributes+'</div>'+interview+'<h3>Game-by-game scouting log</h3><div class="table-wrap"><table><thead><tr><th>Week</th><th>Opponent</th><th>Grade</th><th>Production</th><th>TD / plays</th></tr></thead><tbody>'+(stats||'<tr><td colspan="5">No games recorded yet. Advance the season to generate prospect games.</td></tr>')+'</tbody></table></div><h3>Game film highlights</h3><div class="notes">'+(p.games.length?p.games.slice(-3).reverse().map(g=>'<p><b>Week '+g.week+' vs '+esc(g.opponent)+'</b><br>'+((g.plays||[]).map(esc).join('<br>'))+'</p>').join(''):'Attend a prospect game to add simulated play-by-play highlights.')+'</div><h3>Scouting notes</h3><div class="notes">'+(p.notes.length?p.notes.map(n=>'<p><b>Week '+n.week+' · '+esc(n.source)+'</b> '+esc(n.note)+' <small>Confidence '+n.confidence+'%</small></p>').join(''):'No reports yet. Attend a game or send a scout.')+'</div><h3>Recruiting status</h3><p>'+(p.commitment?esc(SCHOOLS.find(s=>s.id===p.commitment)?.name||p.commitment):p.offers.length?'Offers: '+p.offers.map(x=>esc(SCHOOLS.find(s=>s.id===x)?.name||x)).join(', '):'No scholarship offers yet.')+'</p>';
}
function render(){
 const root=$('app');if(!root)return;
 const p=prospect(selectedId)||state.prospects[0];if(p)selectedId=p.id;
 root.innerHTML='<header class="topbar"><a class="brand" href="classic.html"><span>ER</span> ERA RIVALS</a><div class="top-meta"><span>COLLEGE FOOTBALL</span><b>RECRUITING CENTER</b></div><a class="back" href="classic.html">← Classic Careers</a></header><main class="page"><section class="hero"><div><div class="eyebrow">THE NEXT GENERATION STARTS HERE</div><h1>BUILD YOUR<br><em>PROGRAM.</em></h1><p>Find overlooked talent, attend Friday-night games, send scouts, build trust and compete for the next class.</p></div><div class="hero-stat"><small>RECRUITING SEASON</small><strong>WEEK '+state.week+'/12</strong><span>CLASS OF '+(2027+Math.floor((state.week-1)/12))+'</span></div></section><section class="stats"><div><small>PROGRAM</small><b>'+esc(school().name)+'</b></div><div><small>RECRUITING BUDGET</small><b>$'+state.budget+'M</b></div><div><small>SCOUTING STAFF</small><b>'+state.scouts+' scouts</b></div><div><small>COMMITMENTS</small><b>'+state.prospects.filter(x=>x.commitment===state.schoolId).length+'</b></div></section><div class="notice" role="status">'+esc(notice||'Your board updates as the high school season advances. All prospects in this prototype are fictional.')+'</div><nav class="tabs"><button data-tab="board" class="'+(tab==='board'?'active':'')+'">Recruiting board</button><button data-tab="visits" class="'+(tab==='visits'?'active':'')+'">Game visits & reports</button><button data-tab="program" class="'+(tab==='program'?'active':'')+'">Program & offers</button></nav><section class="layout"><div class="panel board-panel"><div class="panel-head"><div><span class="eyebrow">PROSPECT DATABASE</span><h2>'+ (tab==='visits'?'Game visits & scouting reports':tab==='program'?'Program recruiting board':'Find your next star')+'</h2></div><input id="search" placeholder="Search players, positions, schools…" value="'+esc($('search')?.value||'')+'"></div><div class="filters"><select id="position"><option value="">All positions</option>'+POSITIONS.map(x=>'<option '+(($('position')?.value||'')===x?'selected':'')+'>'+x+'</option>').join('')+'</select><select id="stars"><option value="">All star levels</option>'+[5,4,3,2,1].map(x=>'<option value="'+x+'" '+(($('stars')?.value||'')==x?'selected':'')+'>'+x+' star</option>').join('')+'</select><button class="btn" data-action="advance">Advance week →</button></div><div class="prospects">'+state.prospects.filter(x=>(!$('position')?.value||x.position===$('position').value)&&(!$('stars')?.value||x.stars==$('stars').value)&&(!($('search')?.value)||[x.name,x.school,x.hometown,x.position].join(' ').toLowerCase().includes($('search').value.toLowerCase()))).map(card).join('')+'</div></div><aside class="panel detail-panel">'+detail(p)+'</aside></section><section class="footer-note"><b>SIMULATION NOTE</b> Prospect identities, rankings and game results in this first prototype are fictional. Ratings and recruiting outcomes are simulated, not real-world scouting data. Saves stay in this browser for now; cloud sync is not connected.</section></main>';
}
document.addEventListener('click',e=>{
 const tabBtn=e.target.closest('[data-tab]');if(tabBtn){switchTab(tabBtn.dataset.tab);return;}
 const select=e.target.closest('[data-select]');if(select){selectedId=select.dataset.select;notice='';render();return;}
 const a=e.target.closest('[data-action]');if(!a)return;
 const id=a.dataset.id;
 if(a.dataset.action==='advance')advanceWeek();
 if(a.dataset.action==='attend')attend(id);
 if(a.dataset.action==='scout')assignScout(id);
 if(a.dataset.action==='interview')interview(id);
 if(a.dataset.action==='offer')offer(id);
});
document.addEventListener('input',e=>{if(['search','position','stars'].includes(e.target.id)){const pos=$('position')?.value,stars=$('stars')?.value,search=$('search')?.value;render();if($('position'))$('position').value=pos;if($('stars'))$('stars').value=stars;if($('search'))$('search').value=search;}});
window.ERRecruiting={freshState,gameStats,reveal,report,advanceWeek,attend,assignScout,interview,offer,load,save,getState:()=>state,positions:POSITIONS};
render();
})();