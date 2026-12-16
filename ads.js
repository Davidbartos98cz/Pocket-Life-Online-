/* =========================================================
   Bartechxx Ads – společný modul reklam pro všechny hry
   ---------------------------------------------------------
   Režimy:
   - 'demo'    : ukázková 5s reklama (žádné peníze) – výchozí
   - 'adsense' : Google AdSense pro hry (H5 Games Ads, adBreak API)
   Zapnutí AdSense: na Renderu nastav proměnnou ADSENSE_CLIENT=ca-pub-…
   (server ji pošle přes /api/config). ADS_TEST=1 = testovací reklamy.
   ========================================================= */
(function(){
  'use strict';
  const CFG=Object.assign({
    provider:'demo',
    client:'',
    test:false,
    interEvery:3,       // vnucená reklama nejvýš po každém 3. dokončeném kole
    interMinGapS:150,   // a nejdřív 150 s od minulé
    afterRewardedS:90,  // po dobrovolné reklamě chvíli žádná vnucená
    rewardSec:5         // délka ukázkové reklamy
  },window.BX_ADS_CFG||{});
  const KEY='bx_ads1';
  let st={lastInter:0,lastRew:0,since:0,noAds:false};
  try{Object.assign(st,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
  let busy=false,listeners=[];
  const setBusy=b=>{busy=b;window.__adPause=b;listeners.forEach(f=>{try{f(b)}catch(e){}})};

  /* ---- AdSense H5 ---- */
  let adsenseOk=false;
  function loadAdsense(client,test){
    if(adsenseOk||!/^ca-pub-\d{6,}$/.test(client))return;
    adsenseOk=true;CFG.provider='adsense';CFG.client=client;
    window.adsbygoogle=window.adsbygoogle||[];
    window.adBreak=window.adConfig=function(o){window.adsbygoogle.push(o)};
    const s=document.createElement('script');
    s.async=true;s.crossOrigin='anonymous';
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(client);
    s.setAttribute('data-ad-client',client);
    if(test)s.setAttribute('data-adbreak-test','on');
    s.setAttribute('data-ad-frequency-hint','60s');
    document.head.appendChild(s);
    window.adConfig({preloadAdBreaks:'on',sound:'on'});
  }
  // nastavení ze serveru (na claude.ai náhledu se nenačte = demo)
  if(location.protocol!=='file:')fetch('/api/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(c=>{
    if(c&&c.adsClient)loadAdsense(c.adsClient,!!c.adsTest);
  }).catch(()=>{});

  /* ---- ukázková reklama ---- */
  let ov=null;
  function demoUI(){
    if(ov)return ov;
    ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;z-index:99999;background:#000;display:none;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;color:#fff';
    ov.innerHTML='<div style="width:100%;max-width:420px;text-align:center"><span style="background:#f5c518;color:#000;font-weight:900;padding:2px 8px;border-radius:4px;font-size:12px">REKLAMA · UKÁZKA</span>'+
      '<div data-a style="height:220px;border-radius:16px;margin:12px 0;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;padding:20px;background:linear-gradient(135deg,#ff6b6b,#6c4bff)"></div>'+
      '<div data-t style="opacity:.8"></div><button data-c style="margin-top:14px;width:100%;padding:14px;border:0;border-radius:14px;font-size:17px;font-weight:800;background:#3a3160;color:#fff">Zavřít ✕</button></div>';
    document.body.appendChild(ov);return ov;
  }
  const TXT=['Tady bude skutečná reklama','Bartechxx Studio','Zkus i další naše hry!','Testovací reklama 📺'];
  function demo(kind,done){
    const o=demoUI(),btn=o.querySelector('[data-c]'),t=o.querySelector('[data-t]');
    o.querySelector('[data-a]').textContent=TXT[Math.floor(Math.random()*TXT.length)];
    let left=CFG.rewardSec;btn.disabled=true;btn.style.opacity=.5;
    const show=()=>{t.textContent=left>0?(kind==='reward'?'Odměna za '+left+' s…':'Přeskočit za '+left+' s…'):(kind==='reward'?'Odměna připravena ✓':'Můžeš zavřít')};
    show();o.style.display='flex';setBusy(true);
    const iv=setInterval(()=>{left--;show();if(left<=0){clearInterval(iv);btn.disabled=false;btn.style.opacity=1}},1000);
    btn.onclick=()=>{if(btn.disabled)return;o.style.display='none';setBusy(false);done(true)};
  }

  /* ---- veřejné API ---- */
  const BX={
    get provider(){return CFG.provider},
    get busy(){return busy},
    get noAds(){return st.noAds},
    onBusy(f){listeners.push(f)},
    // dobrovolná reklama za odměnu: onReward() jen když ji hráč dokouká
    rewarded(name,onReward,onFail){
      if(busy)return;
      const fail=m=>{onFail?onFail(m):BX.toast(m)};
      if(CFG.provider==='adsense'&&window.adBreak){
        let offered=false,viewed=false,answered=false;
        // pojistka: když SDK neodpoví (adblock, bez internetu), řekneme to hráči
        setTimeout(()=>{if(!answered&&!busy)fail('Reklama teď není k dispozici, zkus to za chvíli.')},3500);
        window.adBreak({type:'reward',name:name||'reward',
          beforeAd(){answered=true;setBusy(true)},afterAd(){setBusy(false)},
          beforeReward(showAdFn){answered=true;offered=true;showAdFn()},
          adDismissed(){},adViewed(){viewed=true},
          adBreakDone(){if(answered===false&&!offered){answered=true}else answered=true;setBusy(false);
            if(viewed){st.lastRew=Date.now();save();onReward()}
            else if(!offered)fail('Reklama teď není k dispozici, zkus to za chvíli.')}});
        return;
      }
      demo('reward',()=>{st.lastRew=Date.now();save();onReward()});
    },
    // přestávka mezi koly: počítá dokončená kola a reklamu pustí jen občas
    maybeInterstitial(name,cb){
      st.since++;save();
      const now=Date.now();
      if(st.noAds||st.since<CFG.interEvery||now-st.lastInter<CFG.interMinGapS*1000||now-st.lastRew<CFG.afterRewardedS*1000){cb();return}
      st.since=0;st.lastInter=now;save();
      if(CFG.provider==='adsense'&&window.adBreak){
        let called=false;const fin=()=>{if(!called){called=true;setBusy(false);cb()}};
        window.adBreak({type:'next',name:name||'next',beforeAd(){setBusy(true)},afterAd(){setBusy(false)},adBreakDone:fin});
        setTimeout(()=>{if(!busy)fin()},4000); // pojistka, kdyby SDK neodpovědělo
        return;
      }
      demo('inter',()=>cb());
    },
    // malý banner jen v ukázkovém režimu (AdSense pro hry bannery nedělá)
    banner(el,on){if(el)el.classList.toggle('on',!!(on&&CFG.provider==='demo'&&!st.noAds))},
    toast(m){const d=document.createElement('div');d.textContent=m;d.style.cssText='position:fixed;left:50%;top:70px;transform:translateX(-50%);background:#000d;color:#fff;padding:10px 16px;border-radius:12px;font:700 14px system-ui;z-index:100000;max-width:90%;text-align:center';document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}
  };
  window.BXAds=BX;
})();
