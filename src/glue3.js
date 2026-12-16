(function(){
var ov=document.getElementById('v3d'),cv=document.getElementById('v3cv'),go=document.getElementById('v3go'),hint=document.getElementById('v3hint'),hud=document.getElementById('v3hud'),outB=document.getElementById('v3out'),
    pn=document.getElementById('npcd'),nhead=document.getElementById('nhead'),ntxt=document.getElementById('ntxt'),nbtn=document.getElementById('nbtn'),city=null,tm=0,goKey=null,cur=null,gangKey='',toastT=0;
var NT={
 citizen:{rob:.6,scam:.55,heat:7,hurt:5,def:0,rec:null},oldie:{rob:.85,scam:.8,heat:10,hurt:2,def:-.1,rec:null},
 biz:{rob:.4,scam:.55,heat:12,hurt:6,def:.05,rec:'seller'},tourist:{rob:.7,scam:.85,heat:8,hurt:3,def:0,rec:null},
 student:{rob:.6,scam:.55,heat:7,hurt:4,def:0,rec:'crack'},dealer:{rob:.4,scam:.4,heat:6,hurt:12,def:.1,rec:'seller'},
 homeless:{rob:.75,scam:.45,heat:3,hurt:2,def:-.05,rec:'fist'},thug:{rob:.35,scam:.3,heat:8,hurt:16,def:.15,rec:'fist'},
 trader:{rob:.55,scam:.5,heat:9,hurt:5,def:0,rec:null},cop:{rob:.18,scam:.15,heat:45,hurt:12,def:.12,rec:null},thief:{rob:.4,scam:.4,heat:6,hurt:8,def:.05,rec:'crack'}
};
var LN={
 citizen:['„Zase prší. A nájem nikdo nesnížil.“','„Nechte mě. Jdu z noční a nemám náladu.“','„Prý v noci u nádraží zase někoho okradli.“'],
 oldie:['„Za mých časů se tu dalo v noci chodit.“','„Neměl byste pro starého člověka drobné?“','„Dávejte pozor na kapsáře, mladej.“'],
 biz:['„Čas jsou peníze. Mluvte rychle.“','„Já neřeším ulici. Já ji vlastním.“','„Máte vizitku? Ne? Tak asi nic.“'],
 tourist:['„Excuse me, kde je tady nejlevnější pivo?“','„Všichni říkali, že je to tu krásné. Zatím jsem viděl jen déšť.“','„Mám tu foťák, ale bojím se ho vytáhnout.“'],
 student:['„Mám zkoušku za týden a nulu v hlavě.“','„Brigáda? Já bych bral cokoliv, co platí.“','„Znám pár lidí, co vydělají i bez diplomu.“'],
 dealer:['„Nic jsem neviděl, nic neprodávám.“','„Seš odsud? Nebo jen kolem?“','„Ceny jdou nahoru. Jako všechno.“'],
 homeless:['„Nemáš drobný? Jídlo? Cokoliv.“','„Noc je dlouhá, když nemáš kam jít.“','„Viděl jsem věci a nikdo mi nevěří.“'],
 thug:['„Co čumíš?“','„Tohle je naše ulice. Chceš problém?“','„Poslouchej, kámo. Zvaž, s kým si povídáš.“'],
 trader:['„Čerstvé zboží, férové ceny. Přes noc třeba dražší.“','„Slyšel jsem, že policajti dělají kontroly.“','„Kdo nekupuje, ten nepřežije. To je moje heslo.“'],
 cop:['„Dobrý den. Máte nějaký problém?“','„Hlídka. Prosím, nezdržujte.“','„Máme hlášenou podezřelou aktivitu. Netušíte nic?“'],
 thief:['„Hmm? Nic nedělám. Jen tu stojím.“','„Pst. Ty vypadáš, že chápeš, jak to chodí.“','„Kapsy jsou lehký, když jsou plný.“']
};
var TD={
 trader:{sell:{jidlo:10,voda:6,lek:28,drevo:7},buy:{maso:20,drevo:5}},
 dealer:{drugs:'both'},
 student:{sell:{voda:6},drugsBuy:['weed','pills']},
 citizen:{sell:{jidlo:12,voda:7},buy:{maso:18}},
 oldie:{sell:{lek:24},buy:{maso:16}},
 biz:{drugsBuy:['powder','weed'],mult:1.25},
 tourist:{buy:{jidlo:20,voda:12}},
 homeless:{sell:{drevo:3},gift:['jidlo','voda']},
 thug:{drugsBuy:['pills','powder']},
 cop:{bribe:1},
 thief:{sell:{lek:20},drugsBuy:['pills']}
};
var IT={jidlo:'jídlo',voda:'vodu',lek:'lék',drevo:'dřevo',maso:'maso'};
function px(b){return Math.max(1,Math.round(b*((S.eco&&S.eco.m)||1)))}
function g(n,a,b){return n.fem?b:a}
function first(n){return n.name.split(' ')[0]}
window.__t3=function(t){if(ov.classList.contains('on'))toast(t)};
function lastLog(f){return S.log[0]||f||''}
function toast(t){hint.textContent=t;clearTimeout(toastT);toastT=setTimeout(function(){hint.textContent=city&&city.state().driving?'Klepni na cíl a pojedeš tam. Tahem otočíš kamerou.':'Klepni na budovu, osobu, auto nebo minimapu. Tahem otočíš kamerou.'},4500)}
function panel(head,text,btns){
  nhead.innerHTML=head;ntxt.textContent=text;nbtn.textContent='';
  btns.forEach(function(b){var e=document.createElement('button');e.className='act';e.textContent=b[0];if(b[2])e.disabled=true;e.onclick=function(){try{b[1]()}catch(x){console.error(x)}};nbtn.appendChild(e)});
  pn.classList.add('on');dlgOpen=true;
}
function closePanel(){pn.classList.remove('on');dlgOpen=false;if(cur&&cur.rig&&city)city.endTalk(cur);cur=null;sig='';draw()}
function headOf(n){var st='★'.repeat(n.rapport)+'☆'.repeat(Math.max(0,3-n.rapport));return avatar(n.seed,'me')+'<div><b>'+esc(n.name)+'</b><small>'+esc(n.label)+' · '+moodTxt(n)+' · důvěra '+st+'</small></div>'}
function back(n){clamp();if(!S.alive){closePanel();return}if(n.alive&&n.present)menu(n);else closePanel()}
function res(n,t){clamp();sig='';panel(headOf(n),t,[['Pokračovat',function(){back(n)}]])}
function menu(n){
  cur=n;var t=NT[n.role]||NT.citizen;
  var mr=[];
  if(n.md==='love')mr.push(['😍 Flirtovat',function(){flirt(n)}]);
  else if(n.md==='calm'&&n.role!=='cop')mr.push(['😉 Zkusit flirt',function(){flirt(n)}]);
  if(n.md==='angry'||n.md==='aggr')mr.push(['🕊️ Uklidnit',function(){calm3(n)}]);
  if(n.role!=='cop')mr.push(['😈 Zastrašit',function(){threat(n)}]);
  var CN=window.__crewNpc;
  if(CN&&!CN.isFriend(n))mr.push(['🤝 Přidat do přátel',function(){befriend(n)}]);
  if(CN&&CN.canRecruit()&&n.role!=='cop')mr.push(['👥 Do gangu '+CN.name()+' (100 Kč)',function(){crewRec(n)},S.money<100]);
  panel(headOf(n),(MGREET[n.md]||'')+(n.greet||'Co chceš?'),mr.concat([
   ['💬 Promluvit',function(){talk3(n)}],
   ['🛒 Obchodovat',function(){trade(n)}],
   ['🤝 Verbovat',function(){recr(n)}],
   ['🕶️ Okrást',function(){rob(n)}],
   ['🎭 Podvést',function(){scam(n)}],
   ['☠️ Zabít',function(){killAsk(n)}],
   ['↩ Odejít',function(){closePanel()}]
  ]));
}
function befriend(n){var CN=window.__crewNpc;
  if(n.md==='aggr'||n.md==='angry')return res(n,first(n)+' si odfrkne. „Kámoši? S tebou? Zapomeň.“ Zkus ho nejdřív uklidnit.');
  if(n.md==='love'||n.rapport>=1||Math.random()<.35+S.cha*.05){CN.addFriend(n);n.rapport=Math.min(3,n.rapport+1);S.mood+=3;city.setMood(n,n.md==='love'?'love':'calm');return res(n,first(n)+' se usmál'+g(n,'','a')+' a vyměnili jste si čísla. Je teď mezi tvými přáteli.')}
  return res(n,first(n)+' pokrčí rameny. „Neznáme se. Napřed si spolu pokecejme.“')}
function crewRec(n){var CN=window.__crewNpc;if(S.money<100)return res(n,'Nemáš 100 Kč.');
  var mb={love:.2,calm:.05,fear:.12,angry:-.15,aggr:n.role==='thug'?.1:-.1}[n.md]||0,p=Math.min(.9,Math.max(.08,.2+S.cha*.05+(S.resp-50)/200+n.rapport*.12+mb+(CN.isFriend(n)?.15:0)));
  if(Math.random()<p){S.money-=100;CN.add(n);S.resp+=1;clamp();city.removeNpc(n);cur=null;sig='';draw();
    nhead.innerHTML=headOf(n);ntxt.textContent=first(n)+' kýv'+g(n,'l','la')+'. „Beru. Od teď jsem '+CN.name()+'.“ Je v tvém gangu.';nbtn.textContent='';var b=document.createElement('button');b.className='act';b.textContent='Pokračovat';b.onclick=closePanel;nbtn.appendChild(b);return}
  n.rapport=Math.max(0,n.rapport-1);res(n,first(n)+' zavrtí hlavou. „Do gangu? Ještě ne.“ Získej víc důvěry nebo respektu.')}
var MGREET={fear:'Couvne o krok a třese se. ',aggr:'Zatíná pěsti a měří si tě. ',angry:'Mračí se a odsekne: ',love:'Usmívá se a nemůže z tebe spustit oči. ',calm:''};
function flirt(n){
  if(n.md==='love'){n.rapport=Math.min(3,n.rapport+1);S.mood+=8;S.sane+=1;
    if(Math.random()<.35){var m=20+Math.round(Math.random()*60);S.money+=m;return res(n,first(n)+' se začervenal'+g(n,'','a')+' a pozval'+g(n,'','a')+' tě na drink. Dal'+g(n,'','a')+' ti i '+m+' Kč „na taxík“.')}
    return res(n,first(n)+' se směje každému tvému slovu. Nálada +8.')}
  if(Math.random()<.18+S.cha*.05+n.rapport*.08){city.setMood(n,'love');S.mood+=5;return res(n,first(n)+' se zarazil'+g(n,'','a')+' a pak se usmál'+g(n,'','a')+'. Zdá se, že ses zalíbil.')}
  S.mood-=2;return res(n,first(n)+' zvedl'+g(n,'','a')+' obočí. „To jako vážně?“')
}
function calm3(n){
  if(Math.random()<.4+S.cha*.06+n.rapport*.1){city.setMood(n,'calm');n.rapport=Math.min(3,n.rapport+1);S.rep+=1;return res(n,'Pár klidných slov zabralo. '+first(n)+' vydechl'+g(n,'','a')+' a uklidnil'+g(n,'','a')+' se.')}
  if(n.md==='aggr'){S.hp-=6;return res(n,first(n)+' tě odstrčil'+g(n,'','a')+'. „Nekecej mi do toho!“ -6 zdraví.')}
  return res(n,first(n)+' tě nechce poslouchat.')
}
function threat(n){
  var p=Math.min(.92,Math.max(.08,.25+(S.resp-50)/120+S.str*.03+(wpCur&&wpCur!=='fist'?.25:0)+(n.md==='fear'?.25:0)-(n.md==='aggr'?.2:0)-(n.role==='thug'?.15:0)));
  REC().threat++;
  if(Math.random()<p){city.setMood(n,'fear');S.resp+=1;var m=0;if(n.wallet>0&&Math.random()<.6){m=Math.max(1,Math.floor(n.wallet*.3));n.wallet-=m;S.money+=m;S.wanted+=3}
    return res(n,first(n)+' zbledl'+g(n,'','a')+' a sklopil'+g(n,'','a')+' oči.'+(m?' Raději ti dal'+g(n,'','a')+' '+m+' Kč, ať má klid.':'')+' Respekt +1.')}
  S.resp-=1;if(n.md==='aggr'||n.role==='thug'){city.setMood(n,'aggr');closePanel();n.mode='fight';n.mt=12;toast('😠 '+first(n)+' se ti vysmál'+g(n,'','a')+' a jde po tobě!');return}
  city.setMood(n,'angry');return res(n,first(n)+' se ti vysmál'+g(n,'','a')+' do obličeje. Respekt -1.')
}
function talk3(n){
  var L=LN[n.role]||LN.citizen,line=L[Math.floor(Math.random()*L.length)];n.rapport=Math.min(3,n.rapport+1);S.mood+=2;
  var tip='';
  if(Math.random()<.4){var q=Math.floor(Math.random()*3);
    if(q===0)tip=' Dodá šeptem: „Tráva dnes jde za '+S.px.weed+' Kč.“';
    else if(q===1){var t=S.terr[Math.floor(Math.random()*S.terr.length)];tip=' Dodá šeptem: „'+t.n+' prý drží '+t.owner+'.“'}
    else tip=S.wanted>30?' Dodá šeptem: „Policajti tě hledají. Dávej bacha.“':' Dodá šeptem: „Dnes je klid, policajti jsou jinde.“'}
  res(n,line+tip);
}
function trade(n){
  cur=n;var d=TD[n.role]||{},mult=d.mult||1,rows=[];
  if(d.bribe){
    rows.push(['💶 Podplatit (150 Kč)',function(){
      if(S.money<150)return res(n,'Nemáš dost peněz.');
      S.money-=150;
      if(Math.random()<.55+S.cha*.04){S.wanted=Math.max(0,S.wanted-30);res(n,first(n)+' si obálku nenápadně vzal. Hledanost klesla.')}
      else{S.wanted+=15;res(n,first(n)+' obálku odmítl a zapsal si tě. Hledanost roste.')}
    },S.money<150]);
  }
  if(d.sell)Object.keys(d.sell).forEach(function(k){var p=px(d.sell[k]);rows.push(['Koupit '+IT[k]+' za '+p+' Kč',function(){S.money-=p;S.inv[k]=(S.inv[k]||0)+1;clamp();trade(n)},S.money<p])});
  if(d.buy)Object.keys(d.buy).forEach(function(k){var p=px(d.buy[k]),h=S.inv[k]||0;rows.push(['Prodat '+IT[k]+' ('+h+' ks) za '+p+' Kč',function(){S.inv[k]--;S.money+=p;clamp();trade(n)},h<1])});
  if(d.gift)d.gift.forEach(function(k){var h=S.inv[k]||0;rows.push(['Dát '+IT[k]+' ('+h+' ks)',function(){S.inv[k]--;S.mood+=6;S.rep=Math.min(100,S.rep+2);n.rapport=Math.min(3,n.rapport+1);res(n,first(n)+' ti děkuje. Dobrý pocit ti zvedl náladu.')},h<1])});
  if(d.drugs==='both'||d.drugsBuy){
    if(d.drugs==='both')Object.keys(DR).forEach(function(k){var p=S.px[k];rows.push(['Koupit '+DR[k].toLowerCase()+' za '+p+' Kč',function(){S.money-=p;S.inv[k]=(S.inv[k]||0)+1;S.wanted+=.5;clamp();trade(n)},S.money<p])});
    (d.drugs==='both'?Object.keys(DR):d.drugsBuy).forEach(function(k){var p=Math.round(sellPx(k)*mult),h=S.inv[k]||0;
      rows.push(['Prodat '+DR[k].toLowerCase()+' ('+h+' ks) za '+p+' Kč',function(){
        S.inv[k]--;S.money+=p;S.xp+=1;S.wanted+=HEAT[k]*(1.5-S.anon/100)*.7;S.rep-=.2;clamp();
        if(city.copsNear(18)>0&&Math.random()<.35){log('Policista si všiml prodeje.');arrest();return res(n,'Policista si všiml, jak prodáváš. Zatkli tě.')}
        trade(n)},h<1])})
  }
  if(!rows.length)rows.push(['Nemá co nabídnout ani koupit.',function(){},true]);
  rows.push(['↩ Zpět',function(){menu(n)}]);
  panel(headOf(n),'Obchod. Máš '+Math.round(S.money*100)/100+' Kč.',rows);
}
function recr(n){
  var t=NT[n.role]||NT.citizen,r=t.rec;
  if(S.gang)return res(n,'Už máš člena gangu ('+S.gang.n+'). Víc jich zatím nepotřebuješ.');
  if(!r)return res(n,first(n)+' se zasměje: „Do gangu? Já ne.“');
  var fee=ROLE[r][1];
  panel(headOf(n),first(n)+' by '+g(n,'šel','šla')+' do gangu jako '+ROLE[r][0].toLowerCase()+' ('+ROLE[r][2]+'). Cena '+fee+' Kč.',[
    ['Nabídnout místo za '+fee+' Kč',function(){
      if(S.money<fee)return res(n,'Nemáš dost peněz ('+fee+' Kč).');
      var p=Math.min(.92,Math.max(.08,.25+S.cha*.06+(S.resp-50)/250+n.rapport*.1+(S.rep-50)/400));
      if(Math.random()<p){recruit(r);if(S.gang){S.gang.n=first(n);city.setGang(S.gang);gangKey=JSON.stringify(S.gang)}city.removeNpc(n);cur=null;clamp();sig='';draw();
        nhead.innerHTML=headOf(n);ntxt.textContent=first(n)+' kýv'+g(n,'l','la')+' a přidal'+g(n,'','a')+' se k tobě.'+' Půjde za tebou městem.';nbtn.textContent='';var b=document.createElement('button');b.className='act';b.textContent='Pokračovat';b.onclick=closePanel;nbtn.appendChild(b)}
      else{n.rapport=Math.max(0,n.rapport-1);res(n,first(n)+' odmítl'+g(n,'','a')+'. Zkus nejdřív pokecat a získat důvěru.')}
    },S.money<fee],
    ['↩ Zpět',function(){menu(n)}]]);
}
function rob(n){
  var t=NT[n.role]||NT.citizen,w=n.wallet;
  if(w<=0)return res(n,'Nemá u sebe ani korunu.');
  var cops=Math.max(0,city.copsNear(16)-(n.role==='cop'?1:0)),m0=S.money;
  var mb=n.md==='fear'?.2:n.md==='aggr'?-.15:n.md==='love'?.05:0;
  crime(Math.max(.05,t.rob-t.def*.5+mb),[Math.max(1,Math.floor(w*.5)),w+1],t.heat+(cops?12:0),t.hurt,.12+(n.role==='cop'?.7:0)+cops*.2,'Okradl jsi '+first(n)+'','Neúspěšně. '+first(n)+' se ubránil'+g(n,'','a'),'steal');
  var ok=S.money>m0;if(ok){n.wallet=0;REC().rob++;city.setMood(n,'fear')}else city.setMood(n,n.role==='thug'?'aggr':'angry');city.fleeNpc(n,7);n.rapport=0;res(n,lastLog());
}
function scam(n){
  var t=NT[n.role]||NT.citizen,w=n.wallet;
  if(w<=0)return res(n,'Nemá co vzít, podvod nemá smysl.');
  var cops=Math.max(0,city.copsNear(16)-(n.role==='cop'?1:0)),m0=S.money;
  var mb2=n.md==='love'?.2:n.md==='angry'?-.2:n.md==='fear'?.05:0;
  crime(Math.max(.05,t.scam-t.def*.4+mb2+(n.rapport?.05*n.rapport:0)),[Math.max(1,Math.floor(w*.4)),Math.floor(w*.9)+1],4+(cops?6:0),0,.06+(n.role==='cop'?.5:0)+cops*.12,'Naboural jsi '+first(n)+' vymyšlenou historku','Nenaletěl ti. '+first(n)+' tě vyhnal','lie');
  if(S.money>m0){n.wallet=Math.floor(n.wallet*.4);REC().scam++}else{n.rapport=0;city.setMood(n,'angry')}res(n,lastLog());
}
function killAsk(n){
  var t=NT[n.role]||NT.citizen,wn=S.own.rifle?'puškou':S.own.gun?'pistolí':S.own.bat?'pálkou':'holýma rukama';
  panel(headOf(n),'Opravdu ho zabít '+wn+'? Hledanost vzroste a nikdo nezapomene.',[
    ['☠️ Ano, zabít',function(){kill(n)}],['↩ Ne',function(){menu(n)}]]);
}
function kill(n){
  var t=NT[n.role]||NT.citizen,wp=S.own.rifle?.45:S.own.gun?.3:S.own.bat?.15:0,
      p=Math.min(.95,Math.max(.1,.3+wp+S.str*.04-t.def+(S.resp-50)/300)),cops=Math.max(0,city.copsNear(24)-(n.role==='cop'?1:0));
  S.wanted+=(n.role==='cop'?60:35)*(1.5-S.anon/100);S.sane-=10;S.mood-=8;S.rep-=8;
  if(Math.random()<p){
    var loot=n.wallet;S.money+=loot;n.wallet=0;S.resp+=4;S.xp+=3;city.killNpc(n);REC().kill++;if(n.role==='cop')REC().cop++;
    var msg=first(n)+' pad'+g(n,'l','la')+' k zemi. U těla jsi našel '+loot+' Kč. Lidé kolem utíkají.';
    log('Zabil jsi '+n.name+'.');clamp();
    if(cops&&Math.random()<.7){arrest();msg+=' Policista to viděl a zatkl tě.'}
    clamp();sig='';draw();cur=n;
    panel(headOf(n),msg,[['Pokračovat',function(){closePanel()}]]);
  }else{
    var hp=Math.round(t.hurt*1.5+10)-(S.own.c1?3:0);S.hp-=hp;city.fleeNpc(n,6);n.rapport=0;
    log(first(n)+' se ubránil'+g(n,'','a')+' a zranil'+g(n,'','a')+' tě.');res(n,first(n)+' se ubránil'+g(n,'','a')+' a utekl'+g(n,'','a')+'. -'+hp+' zdraví.');
  }
}
function carPrompt(c){
  var head='<i class="ic" style="background:#1f3a5a;font-size:26px">🚗</i><div><b>'+(c.own?'Tvoje auto':'Zaparkované auto')+'</b><small>'+(c.own?'čeká před domem':'bez majitele')+'</small></div>';
  if(c.own)panel(head,'Nastoupit a řídit? Drž šipky vlevo dole (▲ plyn, ▼ brzda a couvání, ◀ ▶ zatáčení), nebo klepni na cíl.',[['🚗 Nastoupit',function(){pn.classList.remove('on');dlgOpen=false;city.enterCar(c)}],['↩ Odejít',function(){pn.classList.remove('on');dlgOpen=false}]]);
  else panel(head,'Cizí auto. Když ho ukradneš, přibude ti hledanost a hrozí alarm.',[
    ['🔧 Ukrást a nastoupit',function(){
      var p=(S.cls==='thief'?.9:.7);S.wanted+=10*(1.5-S.anon/100);S.rep-=2;clamp();
      if(Math.random()<p){REC().car++;log('Ukradl jsi auto.');pn.classList.remove('on');dlgOpen=false;city.enterCar(c)}
      else{S.wanted+=15;log('Spustil se alarm.');clamp();panel(head,'Spustil se alarm! Policie je na cestě.',[['Pokračovat',function(){pn.classList.remove('on');dlgOpen=false}]])}
    }],
    ['↩ Odejít',function(){pn.classList.remove('on');dlgOpen=false}]]);
}
function tick(){
  try{
    if(!S.alive){close3d();return}
    if(city&&city.hurt){if(tick.hp!==undefined&&S.hp<tick.hp-1.9)city.hurt(tick.hp-S.hp);tick.hp=S.hp}
    var r=Math.round,st=city?city.state():{driving:false,v:0};
    hud.textContent=document.getElementById('clock').textContent+'   💰 '+(r(S.money*100)/100)+' Kč   ❤️ '+r(S.hp)+'   🍖 '+r(S.food)+'   💧 '+r(S.water)+'   ⚡ '+r(S.energy)+'   👊 '+r(S.resp)+(S.wanted>=10?'   🚔 '+starStr(S.wanted):'')+(st.driving?'   🚗 '+r(Math.abs(st.v)*3.6)+' km/h':'');
    outB.hidden=!st.driving;if(st.driving)go.hidden=true;qBtn();
    var jn=Date.now();jobTick(tick.jt?Math.min(2,(jn-tick.jt)/1000):0);tick.jt=jn;
    if(city){var ins=city.inside(),sn=starsOf(S.wanted);city.setResp(S.resp);
      if(S.wanted>0&&(ins?sn<=2:city.copsNear(38)===0)){S.wanted=Math.max(0,S.wanted-(ins?.25:.5))}
      if(sn<lastStars&&sn<=2)toast(sn?'🔍 Policie ztrácí stopu.':'✅ Policie tě přestala hledat.');else if(sn>lastStars&&sn>=2)toast('🚨 Hledanost '+starStr(S.wanted)+(sn>=4?' Policie střílí!':sn>=3?' Jedou posily!':' Policie tě honí!'));lastStars=sn;
      if(wpCur&&wpCur!=='fist'&&!S.own[wpCur])wpSet(null)}
    if(city){
      city.setHour((S.min%1440)/60);city.setDay(S.day);city.setWeather(S.w||'sun');city.setWanted(S.wanted);
      city.setOwn({car:lv('car',3),house:lv('h',3)});
      var gk=JSON.stringify(S.gang||null);if(gk!==gangKey){gangKey=gk;city.setGang(S.gang)}
    }
  }catch(e){}
}
/* ===== Záznam zločinů, respekt, hledanost ===== */
function REC(){var r=S.rec=S.rec||{};['rob','scam','kill','cop','car','hurt','shot','heist','arrest','threat'].forEach(function(k){r[k]=r[k]||0});return r}
var MOODL={fear:'😨 má strach',aggr:'😠 agresivní',calm:'😌 klidný',love:'😍 zamilovaný',angry:'😤 naštvaný'};
function moodTxt(n){var t=MOODL[n.md]||MOODL.calm;if(n.fem)t=t.replace('klidný','klidná').replace('zamilovaný','zamilovaná').replace('naštvaný','naštvaná').replace('agresivní','agresivní');return t}
function starsOf(w){return w>=85?5:w>=65?4:w>=45?3:w>=25?2:w>=10?1:0}
function starStr(w){var k=starsOf(w);return '★'.repeat(k)+'☆'.repeat(5-k)}
function titleOf(r){return r<20?'Nula':r<40?'Pouliční kluk':r<55?'Drobný gauner':r<70?'Respektovaný':r<85?'Obávaný boss':'Legenda podsvětí'}
function bounty(){var r=REC();return Math.round(S.wanted*25+r.kill*150+r.cop*400+r.heist*300+r.rob*20)}
(function(){var a=window.arrest;if(typeof a==='function'&&!a.__w){var w=function(){try{REC().arrest++}catch(e){}return a.apply(this,arguments)};w.__w=1;window.arrest=w}})();

/* ===== Profil zločince ===== */
function profile(){
  var r=REC(),rs=Math.round(S.resp),W=[];
  if(S.own.knife)W.push('🔪 nůž');if(S.own.bat)W.push('🏏 pálka');if(S.own.gun)W.push('🔫 pistole');if(S.own.rifle)W.push('🎯 puška');
  var head=avatar(S.name||'Hráč','me')+'<div><b>'+esc(S.name||'Hráč')+'</b><small>Profil zločince · '+esc(titleOf(rs))+'</small></div>';
  panel(head,'',[['↩ Zavřít',function(){closePanel()}]]);
  ntxt.innerHTML='<span class="pf">🚔 Hledanost: <b style="color:#ff6a5a;letter-spacing:2px">'+starStr(S.wanted)+'</b> ('+Math.round(S.wanted)+')</span>'+
   '<span class="pf">💰 Odměna za dopadení: <b>'+bounty()+' Kč</b></span>'+
   '<span class="pf">👊 Respekt: <b>'+rs+'</b> / 100 · '+esc(titleOf(rs))+'</span><span class="pfbar"><i style="width:'+rs+'%"></i></span>'+
   '<span class="pf">⭐ Pověst u lidí: <b>'+Math.round(S.rep)+'</b> · 🕶️ Anonymita: <b>'+Math.round(S.anon)+'</b></span>'+
   '<span class="pfg"><span>🕶️ Krádeže: <b>'+r.rob+'</b></span><span>🎭 Podvody: <b>'+r.scam+'</b></span><span>🔧 Ukradená auta: <b>'+r.car+'</b></span><span>💥 Přepadení podniků: <b>'+r.heist+'</b></span>'+
   '<span>🩸 Zranění: <b>'+r.hurt+'</b></span><span>☠️ Zabití: <b>'+r.kill+'</b></span><span>👮 Útoky na policii: <b>'+r.cop+'</b></span><span>😈 Zastrašení: <b>'+r.threat+'</b></span>'+
   '<span>🔫 Výstřely: <b>'+r.shot+'</b></span><span>⛓️ Zatčení: <b>'+r.arrest+'</b></span></span>'+
   (S.crew?'<span class="pf" style="margin-top:8px">👥 Gang: <b>'+esc(S.crew.n)+'</b> ('+((S.crew.m||[]).length+1)+' členů)</span>':'')+
   '<span class="pf" style="margin-top:8px">Zbraně: '+(W.length?W.join(', '):'jen pěsti')+'</span>'+
   '<span class="pf" style="color:#9aa3bd;font-size:12px">Respekt roste za odvahu, rvačky a úspěšné akce. Lidé s vysokým respektem tě nechávají na pokoji a bojí se tě.</span>';
}

/* ===== Zbraně ===== */
var WI={fist:['👊','Pěsti'],knife:['🔪','Nůž'],bat:['🏏','Pálka'],gun:['🔫','Pistole'],rifle:['🎯','Puška']},wpCur=null;
var wpB=document.getElementById('v3wp'),fireB=document.getElementById('v3fire'),chE=document.getElementById('v3ch');
function wpList(){var l=['fist'];['knife','bat','gun','rifle'].forEach(function(k){if(S.own[k])l.push(k)});return l}
function wpSet(w){wpCur=w;if(city)city.setWeapon(w);wpB.textContent=w?WI[w][0]:'✋';fireB.hidden=!w;chE.classList.toggle('on',!!w&&w!=='fist');
  fireB.textContent=w==='gun'||w==='rifle'?'🔫':'💥'}
function wpNext(){var l=[null].concat(wpList()),i=l.indexOf(wpCur);var n=l[(i+1)%l.length];wpSet(n);toast(n?'Vytáhl jsi: '+WI[n][1]+'. Míř středem obrazovky a stiskni útok.':'Zbraň jsi schoval.')}
function fire(){
  if(!city||!wpCur||dlgOpen)return;var r=city.attack();if(!r)return;
  if(r.inside){if(r.gun){S.wanted+=20;REC().shot++;clamp();toast('Výstřel uvnitř! Lidé křičí a volají policii. Hledanost roste.')}else toast('Tady uvnitř se nebij. Promluv si s obsluhou.');return}
}
wpB.onclick=wpNext;fireB.onclick=fire;
fireB.addEventListener('pointerdown',function(e){e.preventDefault();fire()});fireB.onclick=null;
document.addEventListener('keydown',function(e){if(!ov.classList.contains('on')||dlgOpen)return;var k=e.key.toLowerCase();if(k===' '||k==='f'){e.preventDefault();fire()}else if(k==='r')wpNext()});

/* ===== Šipky pohybu (místo joysticku) ===== */
var pad=document.getElementById('v3pad'),PD={u:0,d:0,l:0,r:0},upT=0;
function padSend(){if(!city)return;var drv=city.state().driving,y=0,x=(PD.r?1:0)-(PD.l?1:0);
  if(PD.u)y=drv||(Date.now()-upT>1300)?-1:-.85;else if(PD.d)y=drv?1:.85;city.setStick(x,y)}
function joyEnd(){PD.u=PD.d=PD.l=PD.r=0;pad.querySelectorAll('button').forEach(function(b){b.classList.remove('on')});if(city)city.setStick(0,0)}
pad.querySelectorAll('button').forEach(function(b){var k=b.dataset.d;
  function on(e){e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch(_){}if(k==='u'&&!PD.u)upT=Date.now();PD[k]=1;b.classList.add('on');padSend()}
  function off(e){PD[k]=0;b.classList.remove('on');padSend()}
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
  b.addEventListener('contextmenu',function(e){e.preventDefault()})});
setInterval(function(){if(PD.u&&ov.classList.contains('on'))padSend()},250);

/* ===== Interiéry ===== */
var goSpot=null,ROBP={shop:[120,420,30],mall:[250,700,35],dark:[150,520,25],street:[100,380,25],bank:[900,3200,55]};
function enterPlace(k){
  if(S.busy){hint.textContent='Právě něco děláš, počkej, až skončíš.';return}
  if(city&&city.hasInterior(k)&&city.enterInterior(k)){go.hidden=true;goKey=null;document.getElementById('v3mini').style.display='none';
    toast('Jsi uvnitř: '+((city.places[k]||{}).name||'')+'. Klepni na obsluhu nebo na žlutý kruh.');return}
  enter(k);
}
function onSpot(sp){goSpot=sp;if(sp){go.hidden=false;go.textContent=sp.label}else if(!goKey)go.hidden=true}
function leaveInside(){city.exitInterior();goSpot=null;go.hidden=true;document.getElementById('v3mini').style.display='';toast('Jsi zpátky venku.')}
function staffMenu(n){
  var k=city.inside(),rp=ROBP[k],head=avatar(n.seed,n.role||'citizen')+'<div><b>'+esc(n.name)+'</b><small>'+esc(n.label)+'</small></div>',rows=[];
  rows.push(['💬 Obsluha / nabídka',function(){closePanel();enter(k)}]);
  if(rp&&n.role!=='cop'){
    var armed=wpCur&&wpCur!=='fist',done=(S.heistDay||{})[k]===S.day;
    rows.push([armed?'💥 Přepadnout ('+WI[wpCur][1].toLowerCase()+')':'💥 Přepadnout (vytáhni zbraň)',function(){
      if(done)return res2(head,'Dnes už tady byli opatrní. Kasa je zamčená a ochranka čeká.');
      var w=wpCur==='rifle'?.35:wpCur==='gun'?.28:wpCur==='bat'?.12:wpCur==='knife'?.1:0,p=Math.min(.9,Math.max(.08,.25+w+(S.resp-50)/200+S.str*.02-(k==='bank'?.15:0)));
      S.heistDay=S.heistDay||{};S.heistDay[k]=S.day;S.wanted+=rp[2]*(1.5-S.anon/100);REC().heist++;
      if(Math.random()<p){var m=Math.round(rp[0]+Math.random()*(rp[1]-rp[0]));S.money+=m;S.resp+=k==='bank'?8:4;S.xp+=k==='bank'?25:10;S.rep-=5;clamp();log('Přepadl jsi '+((city.places[k]||{}).name||k)+'. +'+m+' Kč.');
        res2(head,n.name+' ti třesoucíma rukama vysypal'+(n.fem?'a':'')+' kasu. Máš '+m+' Kč. Hledanost prudce roste, utíkej!')}
      else{var h=12+Math.round(Math.random()*12);S.hp-=h;S.resp-=2;clamp();if(Math.random()<.45){arrest();res2(head,'Spustil se tichý alarm a policie tě zatkla.')}else res2(head,n.name+' zmáčkl'+(n.fem?'a':'')+' alarm a ochranka tě zranila (-'+h+' zdraví). Utekl jsi bez peněz.')}
    },!armed]);
  }
  rows.push(['↩ Odejít',function(){closePanel()}]);
  panel(head,n.role==='cop'?'„Dobrý den. Tady je klid a tak to zůstane.“':'„Dobrý den, co si přejete?“',rows);
}
function res2(head,t){clamp();sig='';panel(head,t,[['Pokračovat',function(){closePanel()}]])}

/* ===== Události z 3D světa ===== */
var lastStars=0,hitT=0;
function ev3(type,n,x){
  var nm=n&&n.name?first(n):'';
  if(type==='shot'){REC().shot++;S.wanted+=4+(city.copsNear(45)>0?10:0);S.sane-=.5}
  else if(type==='drawn'){S.wanted+=5;toast('👮 Policista si všiml zbraně! Hledanost roste.')}
  else if(type==='hit'){x=Math.max(1,Math.round((x||5)*(1-((typeof SK==='function'?SK('tuhost'):0)*.2))));S.hp-=x;if(Date.now()-hitT>1500){hitT=Date.now();toast('🤜 '+nm+' tě udeřil'+g(n,'','a')+'! -'+(x||5)+' zdraví. Braň se nebo uteč.')}}
  else if(type==='copshot'){var d=Math.round((8+Math.random()*8)*(1-((typeof SK==='function'?SK('tuhost'):0)*.2)));S.hp-=d;toast('🚔 Policie po tobě střílí! -'+d+' zdraví.')}
  else if(type==='aggro'){toast('😠 '+nm+' tě napadl'+g(n,'','a')+'! Vytáhni zbraň nebo uteč.')}
  else if(type==='insult'){S.mood-=2;toast('😤 '+nm+': '+['„Co tu čumíš?“','„Uhni mi z cesty.“','„Tebe tu nikdo nechce.“','„Táhni, nebo uvidíš.“'][Math.floor(Math.random()*4)])}
  else if(type==='love'){if(Math.random()<.5){var m=10+Math.round(Math.random()*40);S.money+=m;toast('😍 '+nm+' ti dal'+g(n,'','a')+' '+m+' Kč „jen tak, pro radost“.')}else{S.mood+=5;toast('😍 '+nm+' se na tebe usmívá a chce si povídat. Nálada +5.')}}
  else if(type==='backup'){toast('🚓 Přijely posily policie!')}
  else return false;
  clamp();return true;
}
function onAttack(n,res,w){
  var r=REC(),cop=n.role==='cop',an=(1.5-S.anon/100);
  if(res==='kill'){
    r.kill++;if(cop)r.cop++;var loot=n.wallet||0;S.money+=loot;n.wallet=0;
    S.wanted+=(cop?60:32)*an;S.resp+=cop?6:4;S.sane-=8;S.mood-=5;S.rep-=7;S.xp+=3;log('Zabil jsi '+n.name+(w?' ('+WI[w][1].toLowerCase()+')':'')+'.');
    toast('☠️ '+first(n)+' je mrtv'+g(n,'ý','á')+'. U těla '+loot+' Kč. Hledanost roste!');
  }else{
    r.hurt++;if(cop)r.cop++;S.wanted+=(cop?22:7)*an;S.resp+=1;S.rep-=2;
    toast('🩸 Zasáhl jsi '+first(n)+(n.md==='aggr'?'. Brání se!':'. Utíká pryč.'));
  }
  clamp();
}

/* ===== Kvalita grafiky a FPS ukazatel ===== */
var qB=document.getElementById('v3q'),qP=document.getElementById('v3qp'),
    QN={auto:'Auto',low:'Nízká',mid:'Střední',high:'Vysoká'},
    QD={auto:'Hra sama pozná telefon nebo počítač.',low:'Bez stínů a filtrů, nižší rozlišení. Pro slabé telefony.',mid:'Lehčí materiály, stíny. Pro většinu telefonů.',high:'Plné materiály, odrazy oblohy. Pro počítače a silné telefony.'};
function qGet(){try{return localStorage.getItem('pl_q3')||'auto'}catch(e){return 'auto'}}
function qBtn(){
  var f=city&&city.fps?city.fps():0,q=qGet();
  qB.textContent=(f?f+' FPS':'-- FPS')+' · '+QN[q];
  qB.style.color=!f?'#cfd6ea':f>=45?'#8fe39a':f>=28?'#f5d36b':'#ff8a7a';
}
function qMenu(){
  if(qP.classList.contains('on')){qP.classList.remove('on');return}
  var q=qGet();qP.textContent='';
  var p=document.createElement('p');p.textContent='Kvalita grafiky. Barva čísla: zelená plynulé, žlutá ujde, červená trhané.';qP.appendChild(p);
  ['auto','low','mid','high'].forEach(function(k){
    var b=document.createElement('button');if(k===q)b.className='sel';
    b.textContent=(k===q?'✓ ':'')+QN[k];var sm=document.createElement('small');sm.textContent=QD[k];b.appendChild(sm);
    b.onclick=function(){
      qP.classList.remove('on');if(k===q)return;
      try{localStorage.setItem('pl_q3',k)}catch(e){}
      if(!city){qBtn();return}
      // engine profil se volí při vytvoření, proto uložit hru a znovu načíst
      try{localStorage.setItem('pocketlife1',JSON.stringify(S));sessionStorage.setItem('pl_re3d','1')}catch(e){}
      hint.textContent='Přepínám kvalitu na '+QN[k]+'…';setTimeout(function(){location.reload()},150);
    };
    qP.appendChild(b);
  });
  if(city&&city.setView){var vb=document.createElement('button'),tp=city.view()==='top';vb.textContent='🎥 Kamera: '+(tp?'shora':'1. osoba');var vs=document.createElement('small');vs.textContent='Klepni pro přepnutí na '+(tp?'pohled z 1. osoby':'pohled shora');vb.appendChild(vs);
    vb.onclick=function(){qP.classList.remove('on');city.setView(!tp);toast(tp?'Pohled z 1. osoby. Šipky ◀▶ otáčí.':'Pohled shora. Šipky posouvají postavu, tahem otáčíš kamerou a nahoru/dolů přibližuješ.')};qP.appendChild(vb)}
  qP.classList.add('on');
}
qB.onclick=qMenu;
function onNear(k,n,e){goKey=k;if(goSpot&&city&&city.inside())return;go.hidden=!k||(city&&city.state().driving);if(k)go.textContent='Vstoupit: '+e+' '+n}

/* ===== Záhada: Saša a Pavel Drtina u kadeřnického křesla ===== */
function MY(){return S.mys=S.mys||{n:0,trust:0,pavel:0,clue:0,key:0,done:0}}
function myMenu(kind){
  const M=MY();M.n++;S.xp+=3;
  if(kind==='cust')return custScene(M);
  if(kind==='pavel')return pavelScene(M);
  return sasaScene(M);
}
const SAY=[
 '„Já… promiňte. Nevím, kde jsem. Všechno je takové divné, jako bych tu ani nebyla.“ Pohled jí těká po okolí.',
 '„Pavel mi pořád říká, že si věci vymýšlím a že bez něj nejsem nic. Já už nevím, čemu mám věřit. Pořád slyším číslo sedmnáct.“',
 '„Něco jsem schovala. Pod sedák, říkala jsem si. Aby to nenašel. Když na mě zvýší hlas, všechno se mi rozpadne v hlavě.“',
 '„Je to klíček. Leží pod sedákem toho křesla. Teď jsem si na to vzpomněla. Děkuju, že na mě mluvíte tak klidně.“'
];
function sasaScene(M){
  const ch=[],d=M.done;
  if(d===1)return showDlg({who:'Saša',role:'citizen',t:'Saša stojí zpříma a poprvé se ti podívá do očí. „Děkuju vám. Pavel se tu už neukazuje tak často. Dýchá se mi líp. Přijďte, ostříhám vás zadarmo.“',ch:[['Nechat se ostříhat',()=>{S.mood+=8;S.clean+=10;S.rep+=1;return 'Střih byl skvělý. Nálada i čistota stouply.'}],['Popřát jí všechno dobré',()=>{S.mood+=3;return 'Usmála se a zavřela za tebou dveře salonu.'}]]});
  if(d===2)return showDlg({who:'Saša',role:'citizen',t:'Saša před tebou ustoupí, ruce zvedne před sebe. „Vy jste ten, co mu dal ten klíček. Nechte mě být. Prosím.“',ch:[['Omluvit se a ustoupit',()=>{S.sane+=2;return 'Neodpověděla. Dívá se do země a třese se.'}],['Odejít',()=>'']]});
  const t=Math.min(3,M.trust);
  ch.push(['Mluvit tiše a klidně',()=>{M.trust=Math.min(6,M.trust+1);S.mood+=2;return SAY[Math.min(3,M.trust)]}]);
  ch.push(['Dát jí vodu',()=>{if(!(S.inv.voda>0))return 'Nemáš žádnou vodu.';S.inv.voda--;M.trust=Math.min(6,M.trust+1);S.mood+=4;return 'Vzala si ji oběma rukama a napila se. „Díky. Že to nechcete nic na oplátku.“'}]);
  ch.push(['Postavit se Pavlovi',()=>{const p=.3+S.str*.05+(S.resp-50)/200+M.pavel*.05;if(Math.random()<p){M.pavel++;S.rep+=4;S.resp+=3;M.trust=Math.min(6,M.trust+1);return 'Pavel zbledl a ustoupil. Saša vydechla, jako by dlouho zadržovala dech.'}S.hp-=10;S.mood-=5;return 'Pavel tě odstrčil a Saša sebou škubla. Zdraví -10.'}]);
  if(M.clue&&M.trust>=3&&!M.key)ch.push(['Prohledat křeslo',()=>{M.key=1;S.sane+=2;return 'Pod sedákem jsi nahmatal malý mosazný klíček s číslem 17. Zákaznice si toho nevšimla.'}]);
  if(M.key)ch.push(['Dát klíček Saše',()=>{M.done=1;M.key=0;S.money+=400;S.rep+=8;S.mood+=10;S.sane+=5;return 'Saša se rozplakala úlevou. Klíček otevřel skříňku s obálkou. Dala ti 400 Kč a řekla: „Vzpomněla jsem si. Nejsem blázen.“'}]);
  ch.push(['Odejít',()=>'']);
  showDlg({who:'Saša',role:'citizen',t:t<1?'Blonďatá kadeřnice má ruce sevřené kolem těla a pohled sklopený. Při každém zvuku sebou trhne. Za jejími zády stojí uhlazený Pavel Drtina.':'Saša na tebe opatrně pohlédne a hned uhne očima. Je vidět, že je pořád ve střehu. Pavel jí dýchá na krk a tváří se, že ji jen chrání.',ch});
}
function pavelScene(M){
  const d=M.done,ch=[],NM='Pavel Drtina';
  if(d===1)return showDlg({who:NM,role:'biz',t:'Pavel si urazí vlasy a odfrkne. „Tohle si pamatuj. Já jsem tu ten, kdo ustoupil.“ Odstoupí od Saši.',ch:[['Kývnout',()=>'Pavel odešel s hlavou vztyčenou, jako by vyhrál.']]});
  if(d===2)return showDlg({who:NM,role:'biz',t:'Pavel se zazubí a poplácá tě po rameni. „Vidíš? Vždycky jsem věděl, že jsi chytrý. Podobáš se mi.“',ch:[['Odejít',()=>'']]});
  ch.push(['Co po ní chceš?',()=>{M.clue=1;return '„Já? Já jí pomáhám. Bez mě by nebyla nic. Chci jen zpátky ten klíč číslo sedmnáct. Jenže ona si pořád vymýšlí, že si nic nepamatuje. Je to vyčerpávající, věř mi.“'}]);
  ch.push(['Říct mu, že si Saša nic nevymýšlí',()=>{const p=.3+S.cha*.06+(S.resp-50)/250+M.pavel*.05;if(Math.random()<p){M.pavel++;M.trust=Math.min(6,M.trust+1);S.rep+=3;return 'Pavel zrudl a rozhodil rukama. „Já? Já že lžu?“ Před lidmi ztratil tvář a na chvíli ustoupil.'}S.mood-=4;return 'Pavel se jen pousmál. „Ty to nechápeš. Nikdo to nechápe. Jenom já.“ Saša sklopila oči.'}]);
  ch.push(['Zaplatit 100 Kč za klid',()=>{if(S.money<100)return 'Nemáš dost peněz.';S.money-=100;M.pavel++;M.trust=Math.min(6,M.trust+1);return 'Pavel peníze přijal jako hold. „Aspoň někdo tu má úctu.“ Saše dal na chvíli pokoj.'}]);
  ch.push(['Pohrozit mu',()=>{const p=.25+S.str*.05+(S.resp-50)/200+M.pavel*.05;if(Math.random()<p){M.pavel++;S.rep+=3;S.resp+=3;return 'Pavel zbledl. „Nevíš, s kým mluvíš.“ Ale ustoupil o krok.'}S.hp-=12;S.mood-=6;S.wanted+=3;return 'Pavel tě odstrčil. „Pozor, ať se nepopleteš.“ Zdraví -12.'}]);
  if(M.key)ch.push(['Prodat mu klíček',()=>{M.done=2;M.key=0;S.money+=300;S.rep-=6;S.sane-=8;S.wanted+=8;return 'Pavel klíček vzal a hodil ti 300 Kč. „Vidíš, jak je to jednoduché, když posloucháš.“ Saša se na tebe dívá s hrůzou.'}]);
  ch.push(['Zalichotit mu',()=>{S.money+=40;M.trust=Math.max(0,M.trust-2);S.rep-=2;S.sane-=2;return 'Pavel se vyhřívá v pochvale a hodil ti 40 Kč. „Konečně někdo s vkusem.“ Saša se zachvěla.'}]);
  ch.push(['Odejít',()=>'']);
  showDlg({who:NM,role:'biz',t:'Pavel Drtina si upravuje manžetu a ukloní se vlastnímu odrazu v kadeřnickém zrcátku. Za Sašou stojí tak blízko, že jí šeptá do ucha. Když si tě všimne, přeměří si tě pohledem shora.',ch});
}
function custScene(M){
  showDlg({who:'Zákaznice',role:'oldie',t:'Starší paní v modrém plášti tiše šeptá: „Sedím tu už půl hodiny. Nikdo mě nestříhá. Jen se hádají. A pořád dokola to číslo sedmnáct.“',ch:[
   ['Zeptat se, co slyšela',()=>{M.clue=1;return '„Ta blondýna něco schovala. Podle mě pod křeslo. A ten elegán jí pořád tvrdí, že si všechno vymýšlí.“'}],
   ['Pomoct jí odejít',()=>{S.rep+=2;S.mood+=3;S.money+=10;return 'Paní ti dala 10 Kč na pití a poděkovala. Křeslo zůstalo prázdné jen chvíli.'}],
   ['Nechat ji sedět',()=>'']]});
}
let mysKey='';
setInterval(()=>{try{
  if(!started||!S.alive||dlgOpen||ov.classList.contains('on'))return;
  const h=(S.min%1440)/60,w=(h>=9.5&&h<12)?1:(h>=16.5&&h<19)?2:0,k=S.day+':'+w;
  if(!w||k===mysKey)return;mysKey=k;if(Math.random()>.7)return;
  showDlg({who:'Zvědavost',role:'me',t:'Na náměstí se někdo hádá. U kadeřnického křesla sedí zákaznice, za ní stojí vyděšená blonďatá žena a nad ní se vypíná uhlazený chlap, který se pořád kochá sám sebou.',ch:[
   ['Jít se podívat',()=>{setTimeout(()=>{$('#dlg').classList.remove('on');dlgOpen=false;myMenu(Math.random()<.5?'sasa':'pavel')},0);return ''}],
   ['Nechat to být',()=>'Raději ses vyhnul. Možná příště.']]});
}catch(e){}},1500);


/* ===== Pochod Pride ===== */
const PL=[
 '„Ahoj! Dneska jdeme za to, aby se každý mohl cítit doma. Pojď s námi!“',
 '„Je tu skvělá nálada. Loni nás bylo míň. Pořád se to zlepšuje.“',
 '„Chceme jen to, co ostatní. Aby nás nikdo nesoudil kvůli tomu, koho milujeme.“',
 '„Máme tady vodu, vlajky a placky. A hlavně dobrou náladu. Vezmi si něco.“',
 '„Já jdu poprvé. Měl jsem strach, ale tolik lidí kolem mě mi dodává odvahu.“'];
function prideScene(n){
  const nm=n.name,fn=nm.split(' ')[0],ch=[];
  const done=(t)=>{clamp();sig='';draw();return t};
  ch.push(['Promluvit si',()=>{S.mood+=3;S.sane+=1;return done(PL[Math.floor(Math.random()*PL.length)])}]);
  ch.push(['Koupit vlajku nebo placku (10 Kč)',()=>{if(S.money<10)return 'Nemáš dost peněz.';S.money-=10;S.mood+=5;S.rep+=1;return done('Přišpendlil sis placku s duhou. '+fn+' se usmál'+(n.fem?'a':'')+': „Sluší ti to!“')}]);
  ch.push(['Podpořit pochod (50 Kč)',()=>{if(S.money<50)return 'Nemáš dost peněz.';S.money-=50;S.rep+=4;S.sane+=2;S.mood+=4;return done('Hodil jsi příspěvek do pokladničky. Lidé kolem ti zatleskali.')}]);
  ch.push(['Jít chvíli s pochodem',()=>{S.min+=30;S.mood+=8;S.sane+=3;S.rep+=2;S.food-=2;S.water-=2;return done('Půl hodiny jsi šel s davem, s vlajkami a hudbou. Nálada šla nahoru.')}]);
  ch.push(['Pomáhat hlídat pochod',()=>{S.min+=20;if(Math.random()<.4){const p=.3+S.str*.05+(S.resp-50)/200;if(Math.random()<p){S.rep+=5;S.resp+=3;return done('Provokatér začal pokřikovat, ale ty jsi ho klidně odvedl stranou. Organizátoři ti poděkovali.')}S.hp-=8;S.mood-=3;return done('Provokatér do tebe strčil. Zdraví -8, ale pochod pokračoval dál.')}S.rep+=3;return done('Všechno proběhlo klidně. Organizátoři ti poděkovali.')}]);
  if(!S.gang)ch.push(['Nabídnout místo v gangu',()=>{const fee=150;if(S.money<fee)return 'Nemáš dost peněz ('+fee+' Kč).';const p=Math.min(.8,.2+S.cha*.06+(S.rep-50)/300);if(Math.random()<p){recruit('seller');if(S.gang){S.gang.n=fn;city.setGang(S.gang);gangKey=JSON.stringify(S.gang)}city.prideHide(n);return done(fn+' se na tebe zamyslel'+(n.fem?'a':'')+' a pak kývl'+(n.fem?'a':'')+'. „Dobře. Zkusím to.“ Odešel'+(n.fem?'la':'')+' z pochodu s tebou.')}return done(fn+' se usmál'+(n.fem?'a':'')+' a zavrtěl'+(n.fem?'a':'')+' hlavou. „Díky, ale mám tady svou skupinu.“')}]);
  ch.push(['Odejít',()=>'']);
  showDlg({who:nm,role:'citizen',t:'Účastník pochodu Pride s duhovou vlajkou se na tebe přátelsky usmívá. Kolem hraje hudba a lidé skandují.',ch});
}
let prKey='';
setInterval(()=>{try{
  if(!started||!S.alive)return;
  const h=(S.min%1440)/60;if(!(h>=14&&h<16.5)||prKey===S.day)return;prKey=S.day;
  log('Dnes se '+['na náměstí','u západního chodníku','u východního chodníku'][S.day%3]+' koná pochod Pride. Je to od 14 do 16:30.')
}catch(e){}},2000);

function enter(k){
  if(S.busy){hint.textContent='Právě něco děláš, počkej, až skončíš.';return}
  S.loc=k;sig='';close3d();draw();
}
function onArrive(k){enterPlace(k)}
var T3='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',t3busy=0;
function need3(cb){
  if(window.THREE)return cb();
  if(t3busy)return;t3busy=1;hint.textContent='';
  var el=document.createElement('script');el.src=T3;
  el.onload=function(){t3busy=0;cb()};
  el.onerror=function(){t3busy=0;log('3D potřebuje připojení k internetu.');sig='';draw()};
  document.head.appendChild(el);
}
/* ===== Zakázky ve 3D (kurýr, balíček bez otázek, odvoz autem, vymáhání dluhu) ===== */
var JT={courier:{n:'📦 Kurýr',d:'Vyzvedni balíček a doruč ho včas.',c:'#ffd23a'},shady:{n:'🎒 Balíček bez otázek',d:'Dvojnásobná odměna. U předání nesmí být policie.',c:'#c07cff'},
  taxi:{n:'🚕 Odvoz autem',d:'Potřebuješ auto. Vyzvedni zákazníka a doveď ho bez nehod.',c:'#5ad0ff'},debt:{n:'💰 Vymáhání dluhu',d:'Najdi dlužníka a dostaň z něj peníze.',c:'#ff4a3a'}},
  jobN=null,jobOff=null,jobEl=null;
function jd(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function jobPos(){var p=city.pos();return [p[0],p[1]]}
function debtPick(){var me=jobPos(),c=city.npcs.filter(function(n){return n.alive&&n.present&&!n.dead&&!n.myst&&!n.staff&&!n.gang&&n.role!=='cop'&&n.rig&&(function(d){return d>25&&d<130})(jd(me,[n.rig.root.position.x,n.rig.root.position.z]))});
  return c.length?c[Math.floor(Math.random()*c.length)]:null}
function jobMake(k){
  var L=S.lvl||1,me=jobPos(),j={k:k,st:0,dmg:0};
  if(k==='debt'){var n=debtPick();if(!n)return null;j.tn=n.name;j.pay=Math.round((140+L*22+Math.random()*80)/10)*10;j.left=170;j.tot=170;return j}
  var a=city.randSpot(30,120),b=city.randSpot(40,180),t=0;for(;t<20&&jd(a,b)<60;t++)b=city.randSpot(40,180);
  var d=jd(me,a)+jd(a,b);j.a=a;j.b=b;j.d=Math.round(d);
  if(k==='taxi'){j.pay=Math.round((90+d*.75+L*10)*(S.cls==='driver'?1.3:1)/10)*10;j.left=Math.round(d/9+35)}
  else{j.pay=Math.round((40+d*.38+L*8)*(k==='shady'?2.2:1)/10)*10;j.left=Math.round(d/4+35)}
  j.tot=j.left;return j}
function jobMark(){
  if(!city)return;var j=S.job;if(!j){city.clearMark();return}var T=JT[j.k];
  if(j.k==='debt'){if(!jobN||!jobN.alive||!jobN.present){jobN=null;var n=null;city.npcs.forEach(function(x){if(x.name===j.tn&&x.alive&&x.present)n=x});if(!n){n=debtPick();if(n)j.tn=n.name}jobN=n}
    if(jobN)city.markNpc(jobN,T.c,'$');else city.clearMark();return}
  var p=j.st?j.b:j.a;city.setMark(p[0],p[1],T.c,j.st?'B':'A')}
function jobPay(t){var j=S.job,p=Math.max(10,Math.round(j.pay));S.money+=p;S.xp+=6+(S.lvl|0);S.rep+=j.k==='shady'||j.k==='debt'?-1:2;S.resp+=j.k==='shady'||j.k==='debt'?3:1;
  S.qs=S.qs||{};S.qs.job=(S.qs.job|0)+1;var r=REC();r.job=(r.job|0)+1;log('📱 Zakázka splněna: '+JT[j.k].n.slice(2)+' (+'+p+' Kč).');S.job=null;jobN=null;city.clearMark();clamp();sig='';toast('✅ '+t+' +'+p+' Kč');jobUi()}
function jobFail(t){var j=S.job;if(!j)return;S.rep-=2;S.mood-=3;log('📱 Zakázka nevyšla: '+JT[j.k].n.slice(2)+'.');S.job=null;jobN=null;if(city)city.clearMark();clamp();sig='';toast('❌ '+t);jobUi()}
function jobUi(){
  if(!jobEl){jobEl=document.getElementById('v3jt');jobEl.onclick=function(){if(S.job)jobGo()}}
  var j=S.job;if(!j){jobEl.style.display='none';return}var T=JT[j.k],m=Math.max(0,Math.ceil(j.left)),dd=city&&city.markDist?Math.round(city.markDist()):-1;
  var step=j.k==='debt'?'Najdi '+(j.tn||'dlužníka').split(' ')[0]:j.k==='taxi'?(j.st?'Dovez zákazníka do B':'Přijeď autem pro zákazníka (A)'):(j.st?'Doruč do B':'Vyzvedni balíček (A)');
  jobEl.style.display='block';jobEl.style.borderColor=T.c;jobEl.className=m<=15?'hot':'';
  jobEl.innerHTML='<b>'+T.n+'</b> · '+Math.floor(m/60)+':'+('0'+m%60).slice(-2)+'<br><small>'+esc(step)+(dd>=0?' · '+dd+' m':'')+' · 🧭</small>'}
function jobGo(){var m=city&&city.mark();if(!m)return;city.walkTo(m.x,m.z,null);toast('🧭 Jdeš k cíli zakázky.')}
function jobTick(dt){
  var j=S.job;if(!j||!city){jobUi();return}
  if(city.inside()){jobUi();return}
  j.left-=dt;if(j.left<=0){jobFail(j.k==='debt'?'Dlužník ti zmizel. Zakázka propadla.':'Nestihl jsi to. Zakázka propadla.');return}
  var st=city.state(),d=city.markDist();
  if(j.k==='debt'){if(!jobN||!jobN.alive||!jobN.present)jobMark();jobUi();return}
  var R0=st.driving?6:2.8;
  if(d>=0&&d<R0){
    if(j.k==='taxi'&&!st.driving){if(!jobTick.w||Date.now()-jobTick.w>5000){jobTick.w=Date.now();toast('🚕 Zákazník chce jet autem. Přijeď sem autem.')}}
    else if(st.driving&&Math.abs(st.v)>4){if(!jobTick.w||Date.now()-jobTick.w>4000){jobTick.w=Date.now();toast('Zpomal a zastav u značky.')}}
    else if(!j.st){j.st=1;j.left+=j.k==='taxi'?0:5;jobMark();toast(j.k==='taxi'?'🚕 Zákazník nastoupil. Jeď do B, opatrně!':j.k==='shady'?'🎒 Máš balíček. Nekoukej dovnitř a vyhni se policii.':'📦 Balíček vyzvednut. Doruč ho do B.')}
    else{
      if(j.k==='shady'&&city.copsNear(28)>0){S.wanted+=22;REC().threat++;if(Math.random()<.5){jobFail('👮 Policie u předávky! Balíček jsi musel zahodit.');return}toast('👮 Policie je blízko, ale předávka proběhla.')}
      if(j.k==='taxi'){var k=Math.max(.4,1-.12*j.dmg);j.pay*=k;jobPay(j.dmg?'Zákazník vystoupil (nárazy: '+j.dmg+', méně spropitného).':'Zákazník spokojen, dal ti spropitné.');if(!j.dmg)S.money+=20}
      else jobPay(j.k==='shady'?'Předáno. Nikdo se na nic neptal.':'Balíček doručen.');return}
  }
  jobUi()}
function jobCrash(){var j=S.job;if(j&&j.k==='taxi'&&j.st){j.dmg++;toast('💥 Zákazník: „Pozor! Já chci dojet živý!“')}}
function jobDebt(n){
  var j=S.job;cur=n;city.endTalk&&0;
  var head=avatar(n.seed,'me')+'<div><b>'+esc(n.name)+'</b><small>Dlužník · dluží '+j.pay+' Kč</small></div>';
  var thr=Math.min(.85,.3+S.str*.05+(S.resp-40)/220+(S.wanted>=25?.1:0));
  panel(head,'„Ty jsi od nich? Já to vrátím, fakt! Jen potřebuju ještě týden…“',[
    ['😠 Pohrozit ('+Math.round(thr*100)+' %)',function(){if(Math.random()<thr){pn.classList.remove('on');dlgOpen=false;city.endTalk(n);jobPay(first(n)+' zbledl'+g(n,'','a')+' a vysypal'+g(n,'','a')+' peníze.')}else{pn.classList.remove('on');dlgOpen=false;city.endTalk(n);city.fleeNpc(n,12);toast('🏃 '+first(n)+' se vysmál'+g(n,'','a')+' a utíká! Dožeň '+g(n,'ho','ji')+' a uhoď.')}}],
    ['🤜 Zmlátit '+g(n,'ho','ji'),function(){pn.classList.remove('on');dlgOpen=false;city.endTalk(n);S.wanted+=8*(1.5-S.anon/100);S.hp-=Math.round(Math.random()*6);REC().hurt++;city.bleed&&city.bleed(n.rig.root.position.x,1,n.rig.root.position.z,10,1.2);city.fleeNpc(n,10);jobPay('Pár ran a '+first(n)+' zaplatil'+g(n,'','a')+'.')}],
    ['🤝 Nechat '+g(n,'ho','ji')+' být',function(){pn.classList.remove('on');dlgOpen=false;city.endTalk(n);S.rep+=3;S.sane+=2;S.mood+=2;S.job=null;jobN=null;city.clearMark();clamp();log('Nechal jsi dlužníka '+n.name+' být.');toast('🤝 '+first(n)+' ti děkuje. Zakázku jsi vrátil.');jobUi()}]]);
}
function jobAttack(n,res){var j=S.job;if(!j||j.k!=='debt'||n!==jobN)return;if(res==='kill'){jobFail('Dlužník je mrtvý. Peníze nebudou.');return}jobPay(first(n)+' zakňučel'+g(n,'','a')+': „Dobře, dobře! Tady to máš!“')}
function jobMenu(){
  if(dlgOpen)return;
  var head='<div style="font-size:30px">📱</div><div><b>Zakázky</b><small>Zakázky z ulice · hotovo celkem '+((S.rec&&S.rec.job)|0)+'</small></div>';
  if(S.job){var j=S.job;panel(head,JT[j.k].n+': '+JT[j.k].d+' Odměna '+Math.round(j.pay)+' Kč, zbývá '+Math.ceil(j.left)+' s.',[
    ['🧭 Ukázat cestu',function(){closePanel();jobGo()}],['❌ Zrušit zakázku',function(){closePanel();jobFail('Zakázku jsi zrušil.')}],['Zavřít',closePanel]]);return}
  if(!jobOff||jobOff.t<Date.now()-90000){jobOff={t:Date.now(),l:[]};var ks=Object.keys(JT).sort(function(){return Math.random()-.5});ks.forEach(function(k){if(jobOff.l.length<3){var j=jobMake(k);if(j)jobOff.l.push(j)}})}
  var b=jobOff.l.map(function(j){return [JT[j.k].n+' · '+j.pay+' Kč · '+j.left+' s'+(j.d?' · '+j.d+' m':''),function(){closePanel();S.job=j;jobOff=null;jobN=null;jobMark();jobUi();toast(JT[j.k].d+' Cíl svítí a je na minimapě.')}]});
  b.push(['Zavřít',closePanel]);
  panel(head,'Vyber si zakázku. Klepnutím na lištu zakázky nahoře tě postava dovede k cíli. Nabídka se obnoví za chvíli.',b);
}
document.getElementById('v3job').onclick=function(){if(city)jobMenu()};
function open3d(){
  if(!started||!S.cls||!S.alive)return;
  if(!window.THREE){need3(open3d);return}
  if(!city&&window.City3D)city=City3D.create(cv,{onNear:onNear,onArrive:onArrive,mini:document.getElementById('v3mini'),
    onNpc:function(n){if(S.job&&S.job.k==='debt'&&n===jobN){jobDebt(n);return}if(n.staff){staffMenu(n);return}if(n.myst==='pride'){prideScene(n);return}if(n.myst){myMenu(n.myst);return}n.greet=(LN[n.role]||LN.citizen)[0];menu(n)},
    onCar:carPrompt,
    onRunOver:function(n){S.wanted+=30*(1.5-S.anon/100);S.sane-=6;S.hp-=5;S.rep-=6;clamp();log('Přejel jsi '+n.name+'.');toast('Přejel jsi '+n.name+'. Hledanost roste.')},
    onAttack:function(n,r,w){onAttack(n,r,w);jobAttack(n,r)},onSpot:onSpot,
    onEvent:function(type,n,x){
      if(type==='crash'){jobCrash();return}
      if(ev3(type,n,x))return;
      if(type==='pride'){if(n)toast('Dnes se '+arguments[2]+' koná pochod Pride. Klepni na účastníky.');return}
      if(type==='mystery'){if(n)toast('Na náměstí se zase něco děje. Kadeřnické křeslo, Saša a Pavel Drtina.');return}
      if(type==='pickpocket'){var m=Math.min(Math.floor(S.money),Math.round(5+Math.random()*35));S.money-=m;S.mood-=3;clamp();log('Kapsář ti vzal '+m+' Kč.');toast('Kapsář ti vzal '+m+' Kč!')}
      else if(type==='cop'){if(Math.random()<.55){arrest();toast('Policista tě zadržel. Noc v cele.')}else{S.wanted=Math.max(0,S.wanted-8);toast('Policista tě zastavil, ale vykroutil ses.')}clamp()}
    }});
  if(!city){log('3D pohled se nepodařilo spustit. Potřebuje WebGL a připojení k internetu.');sig='';draw();return}
  if(city.setPlayer&&city.__pc!==S.cls){city.__pc=S.cls;var PCR={thief:'thief',dealer:'dealer',fraud:'biz',nerd:'student',brawler:'thug',driver:'citizen',charmer:'tourist',medic:'citizen',boss:'biz'};var hs=0;for(var ci=0;ci<(S.name||'').length;ci++)hs=(hs*31+S.name.charCodeAt(ci))|0;city.setPlayer(PCR[S.cls]||'citizen',S.cls==='charmer',Math.abs(hs)%997+3)}
  window.__city=city;ov.classList.add('on');hint.textContent='Klepni na budovu, osobu, auto nebo minimapu. Tahem otočíš kamerou.';
  city.resize();city.setLoc(S.loc);goSpot=null;document.getElementById('v3mini').style.display='';wpSet(wpCur&&(wpCur==='fist'||S.own[wpCur])?wpCur:null);lastStars=starsOf(S.wanted);jobMark();tick();city.start();clearInterval(tm);tm=setInterval(tick,400);
}
function close3d(){
  pn.classList.remove('on');if(dlgOpen&&cur!==undefined)dlgOpen=false;
  if(city){if(city.state().driving)city.exitCar();city.setStick(0,0);city.stop()}joyEnd();
  ov.classList.remove('on');qP.classList.remove('on');clearInterval(tm);go.hidden=true;outB.hidden=true;cur=null;
}
window.open3d=open3d;
// po přepnutí kvality se 3D samo znovu otevře
try{if(sessionStorage.getItem('pl_re3d')){sessionStorage.removeItem('pl_re3d');var re3=setInterval(function(){if(started&&S&&S.cls){clearInterval(re3);open3d()}},300);setTimeout(function(){clearInterval(re3)},120000)}}catch(e){}
document.getElementById('b3d').onclick=open3d;
document.getElementById('v3x').onclick=close3d;
outB.onclick=function(){if(city)city.exitCar();outB.hidden=true};
go.onclick=function(){
  if(goSpot&&city&&city.inside()){if(goSpot.id==='exit')leaveInside();else{var k=city.inside();enter(k)}return}
  if(goKey)enterPlace(goKey)};
document.getElementById('v3pf').onclick=profile;
document.getElementById('bprof').onclick=function(){if(started&&S.cls)profile()};
})();

/* ===== Přátelé (podle jména i z ulice) a vlastní gang ===== */
(function(){
var cn=function(x,n){return String(x||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,n||16)};
function NF(){return S.npcf=Array.isArray(S.npcf)?S.npcf:[]}
function CR(){var c=S.crew;if(c&&!Array.isArray(c.m))c.m=[];return c}
function crewPow(){var c=CR();return c?c.m.reduce(function(a,m){return a+(m.p?6:4)},0):0}
window.__crewPow=crewPow;
function online(){return (typeof peers!=='undefined'&&peers)||[]}
// --- panel Přátelé: přidat podle jména + kamarádi z ulice ---
var frs=document.getElementById('frs'),fbox=frs&&frs.parentNode;
if(fbox){
  var f=document.createElement('div');f.style.cssText='display:flex;gap:6px;margin-top:10px';
  f.innerHTML='<input id="fradd" maxlength="16" placeholder="Jméno kamaráda ve hře"><button class="loc" id="fraddb">+ Přidat</button>';
  fbox.appendChild(f);
  var nf=document.createElement('div');nf.id='frnpc';nf.style.marginTop='10px';fbox.appendChild(nf);
  document.getElementById('fraddb').onclick=function(){var i=document.getElementById('fradd'),n=cn(i.value);if(!n||!started)return;
    if(n===(S.name||''))return log('Sám sebe si do přátel přidat nemůžeš.');
    if(S.friends.indexOf(n)<0&&S.friends.length<30){S.friends.push(n);S.xp+=1;var p=online().find(function(q){return String((q.presence||{}).n)===n});
      if(p&&room)room.emit('friend',{to:p.peer,n:S.name||'Hráč'}).catch(function(){});log('Přidal jsi do přátel: '+esc(n)+(p?' (je online).':'. Uvidíš ho, až bude online.'))}
    i.value='';lastFrSig='';draw()};
}
var nfSig='';
function drawNF(){var el=document.getElementById('frnpc');if(!el)return;var L=NF(),sg=L.map(function(x){return x.n}).join('|');if(sg===nfSig)return;nfSig=sg;
  el.innerHTML=L.length?'<small>Kamarádi z ulice (3D město):</small>'+L.map(function(x,i){return '<div class="dr">'+avatar(x.n,'me')+'<span class="grow">'+esc(x.n)+'<br><small>'+esc(x.r||'')+'</small></span><button class="loc" data-unn="'+i+'">✕</button></div>'}).join(''):'';}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-unn]');if(!b)return;NF().splice(+b.dataset.unn,1);nfSig='';drawNF()});

// --- panel Gang ---
var gbox=document.createElement('div');gbox.className='box';gbox.innerHTML='<h2>Gang 👥</h2><div id="crew"></div>';
if(fbox&&fbox.parentNode)fbox.parentNode.insertBefore(gbox,fbox.nextSibling);
var crew=document.getElementById('crew'),cSig='';
function drawCrew(){
  var c=CR(),on=online(),sg=JSON.stringify([c,on.map(function(p){return p.peer+':'+(p.presence||{}).n}),S.money>=300,S.resp>=30,started]);if(sg===cSig)return;cSig=sg;
  if(!c){crew.innerHTML='<small>Nemáš gang. Založ si vlastní: dostaneš jméno, členy z ulice i kamarády ze hry a víc síly při bojích o území. Stojí 300 Kč a potřebuješ respekt aspoň 30.</small>'+
    '<div style="display:flex;gap:6px;margin-top:8px"><input id="cname2" maxlength="20" placeholder="Jméno gangu"><button class="loc" id="cfound"'+(S.money<300||S.resp<30?' disabled':'')+'>Založit (300 Kč)</button></div>';
    document.getElementById('cfound').onclick=found;return}
  var h='<div class="dr"><span class="grow"><b>'+esc(c.n)+'</b><br><small>'+(c.boss?'Jsi šéf':'Šéf: '+esc(c.bossN||'?'))+' · členů: '+(c.m.length+1)+' · síla +'+crewPow()+'</small></span></div>';
  h+='<div class="dr">'+avatar(S.name||'Ty','me')+'<span class="grow">'+esc(S.name||'Ty')+'<br><small>'+(c.boss?'šéf':'člen')+'</small></span></div>';
  c.m.forEach(function(m,i){h+='<div class="dr">'+avatar(m.n,'me')+'<span class="grow">'+esc(m.n)+'<br><small>'+(m.p?'hráč':esc(m.r||'z ulice'))+'</small></span>'+(c.boss?'<button class="loc" data-ckick="'+i+'">Vyhodit</button>':'')+'</div>'});
  if(c.boss){var inv=on.filter(function(p){var n=String((p.presence||{}).n||'');return n&&!c.m.some(function(m){return m.n===n})});
    h+=inv.length?'<small>Pozvat hráče online:</small>'+inv.map(function(p){return '<div class="dr"><span class="grow">'+esc(String((p.presence||{}).n||'Hráč').slice(0,16))+'</span><button class="loc" data-cinv="'+esc(p.peer)+'">Pozvat do gangu</button></div>'}).join(''):'<small>Členy naverbuješ ve 3D městě (klepni na člověka → 👥 Do gangu) nebo sem pozveš hráče, až budou online.</small>';}
  h+='<button class="loc" id="cleave" style="margin-top:8px">'+(c.boss?'Rozpustit gang':'Odejít z gangu')+'</button>';
  crew.innerHTML=h;
  document.getElementById('cleave').onclick=function(){if(!confirm(c.boss?'Opravdu rozpustit gang '+c.n+'?':'Opravdu odejít z gangu '+c.n+'?'))return;log(c.boss?'Rozpustil jsi gang '+esc(c.n)+'.':'Odešel jsi z gangu '+esc(c.n)+'.');S.crew=null;S.resp-=3;clamp();cSig='';draw()};
}
crew.addEventListener('click',function(e){
  var c=CR();if(!c)return;var k=e.target.closest('[data-ckick]'),iv=e.target.closest('[data-cinv]');
  if(k&&c.boss){var m=c.m.splice(+k.dataset.ckick,1)[0];if(m)log(esc(m.n)+' už není v gangu.');cSig='';draw()}
  if(iv&&c.boss&&room){room.emit('ginv',{to:iv.dataset.cinv,g:c.n,n:S.name||'Hráč'}).catch(function(){});log('Poslal jsi pozvánku do gangu '+esc(c.n)+'.');iv.disabled=true}
});
function found(){
  var n=cn(document.getElementById('cname2').value,20);if(!n)return log('Napiš jméno gangu.');
  if(S.money<300||S.resp<30)return;S.money-=300;S.resp+=5;S.xp+=10;S.crew={n:n,boss:true,bossN:S.name||'Ty',m:[],d:S.day};
  if(S.gang)S.crew.m.push({n:S.gang.n,r:'pravá ruka'});
  clamp();log('Založil jsi gang '+esc(n)+'! Respekt +5.');cSig='';draw();
}
// pozvánky mezi hráči
var hooked=false;
setInterval(function(){try{
  drawNF();drawCrew();
  if(!hooked&&typeof room!=='undefined'&&room&&room.on){hooked=true;
    room.on('ginv',function(m){var d=m.data||{};if(m.isMe||d.to!==myPeer||!started)return;var g=cn(d.g,20),b=cn(d.n);
      showDlg({who:b||'Hráč',role:'thug',t:'Hráč '+b+' tě zve do svého gangu „'+g+'“. Budete silnější při bojích o území.'+(CR()?' Odejdeš tím ze svého současného gangu.':''),ch:[
        ['Přidat se',function(){S.crew={n:g,boss:false,bossN:b,m:[],d:S.day};S.resp+=2;clamp();room.emit('gacc',{to:m.peer,n:S.name||'Hráč'}).catch(function(){});cSig='';draw();return 'Jsi členem gangu '+g+'.'}],
        ['Odmítnout',function(){return 'Pozvánku jsi odmítl.'}]]})});
    room.on('gacc',function(m){var d=m.data||{},c=CR();if(m.isMe||d.to!==myPeer||!c||!c.boss)return;var n=cn(d.n);if(!n||c.m.some(function(x){return x.n===n})||c.m.length>=12)return;
      c.m.push({n:n,p:1});S.resp+=2;clamp();log('Hráč '+esc(n)+' se přidal k tvému gangu '+esc(c.n)+'.');cSig='';draw()});
  }
}catch(e){}},1000);

// volby pro 3D dialog s NPC
window.__crewNpc={
  isFriend:function(n){return NF().some(function(x){return x.n===n.name})},
  addFriend:function(n){var L=NF();if(L.length>=20||L.some(function(x){return x.n===n.name}))return false;L.push({n:n.name,r:n.label});nfSig='';return true},
  canRecruit:function(){var c=CR();return !!(c&&c.boss&&c.m.length<12)},
  name:function(){var c=CR();return c?c.n:''},
  add:function(n){var c=CR();c.m.push({n:n.name,r:n.label});cSig='';}
};
})();
