# Pocket Life Online – pravidla projektu pro Claude Code

Český temný simulátor života (RPG + survival v reálném čase). Uživatel mluví česky, pracuje většinou z telefonu a často diktuje (přepisy bývají zašuměné; jednej podle jasného záměru). Odpovídej česky, krátce a jednoduše.

## Struktura
- `index.html` – **celá hra v jednom souboru** (vanilla JS, žádný framework). Obsahuje i vložené 3D město a lepidlo. Tohle se nasazuje.
- `src/city3d.js` – 3D engine (three.js r128): město, NPC, auta, počasí, záhadná scéna, Pride pochod, výkonové profily.
- `src/glue3.js` – spojení 3D a hry (dialogy NPC, obchod, loupež, řízení, příběh Saša/Pavel, `S.mys`).
- `tools/build.py` – vloží `src/city3d.js` + `src/glue3.js` (minifikované terserem, pokud je `npm install`) do `index.html`. Je idempotentní: spusť po každé změně v `src/`: `npm run build`.
- `server.js` – Node/WebSocket server (místnost pro 2 hráče, přátelé, žebříček, `/api/config`). `sw.js` – service worker (PWA).
- `tools/t.html`, `tools/shot.py` – testovací stránka a screenshot 3D města.

## Nasazení
Render sleduje GitHub repo. Po `git push` se nasadí samo; **index.html musí být v commitu už sestavený** (Render nic nebuilduje). Při každé změně `index.html` zvyš číslo cache v `sw.js` (`pocketlife-vNN`), jinak telefony drží starou verzi. Odkaz na podporu se nastavuje proměnnou prostředí `SUPPORT_URL` na serveru (musí začínat `https://`).

## Důležité technické věci
- Autosave: `localStorage` klíč `pocketlife1`. Nerozbíjej formát stavu `S`.
- Tik 1 s = 10 herních minut, den = 144 tiků. Úbytek statistik už je zpomalený, neřež ho znovu.
- Globály, které lepidlo používá: `S, draw, sig, started, dlgOpen, log, clamp, crime, arrest, recruit, ROLE, DR, HEAT, sellPx, avatar, showDlg, lv, R, pick, NAMES, $, esc, night(), out()`.
- `showDlg({who,role,t,ch:[[label,fn→string]]})`: volba vrací výsledný text. Zřetězení dialogů jen přes `setTimeout(()=>{$('#dlg').classList.remove('on');dlgOpen=false;nextDialog()},0)`.
- three.js se načítá líně (`need3()`) z cdnjs, verze **r128** – nepřepínej na novější (API se liší).
- 3D engine má dva profily: **MOB** (telefon: lehčí Lambert materiály, méně NPC/ptáků, stíny co 2. snímek, menší dosah) a desktop (PBR materiály + odrazy oblohy). Přepsat jde `window.__Q='low'|'high'`. Adaptivní kvalita sama snižuje rozlišení; jako první vypíná barevný filtr.
- Statické objekty se v `mergeStatic()` slučují do větších meshů; co se za běhu hýbe nebo mění materiál, nesmí mít `userData.merge`.
- Materiály jsou cachované podle (color, emissive); nemutuj materiál sdílený mezi objekty.
- Styl: „neon noir" (fialová mlha, sytost, kontrast, vinětace), ve dne jemně. Řízeno v `applyWorld()`.
- Souřadnice (původní, dnes `LIMIT=205`, okruhy i 142 a 176): `LIMIT=125`, náměstí r≈20, kruh míst r=39, okruhy r=76 a 109, 4 třídy, park s jezerem na jihu, průmyslová zóna na severu.

## Obsahové rozhodnutí (platí)
Účastníci Pride pochodu mají jen přátelské interakce (mluvit, koupit vlajku/odznak, podpořit, jít s průvodem, pomoci hlídat, verbovat). Žádné okrádání/zabíjení/podvádění těchto postav. Ostatní NPC mají plné interakce.

## Testování před pushem
1. `npm run build`
2. `python3 tools/shot.py 14 low` a `... 23 high` – podívej se na `shot.png`, v konzoli nesmí být chyby.
3. Spusť server (`npm start`), otevři ve dvou oknech a zkus 3D tlačítko, dialog s NPC, nastoupení do auta.
4. Zvyš cache v `sw.js`, commit, push.

## Hotovo vs. otevřené
- Hotovo: třídy, obchod, policie/hledanost, gang, vztah, byznys, území, multiplayer, přátelé, PWA, 3D město (chůze, auta, NPC interakce), zvuky města, náhodné události, záhadná scéna, Pride, výkonový profil, neon noir.
- Hotovo i: FPS ukazatel a přepínač kvality v 3D (tlačítko vpravo nahoře vedle „Zavřít 3D“). Volba v `localStorage` `pl_q3` = `auto|low|mid|high`; `low` = mobilní profil bez stínů/filtru a s nižším rozlišením, `mid` = mobilní profil, `high` = PBR (adaptace jen snižuje rozlišení). Změna uloží hru a znovu načte stránku (profil se volí při vytvoření enginu), 3D se pak samo otevře (`sessionStorage` `pl_re3d`). `window.__Q` má přednost (`low`→mid, jinak high).
- Hotovo i (v22): **větší město** (3. okruh r=142, LIMIT=168, třídy prodloužené, nové řady domů 129.5/154/164.5); **joystick** vlevo dole (`city.setStick(x,y)`: nahoru/dolů chůze, do stran otáčení; v autě plyn/zatáčení); **zbraně** v pohledu z první osoby (`setWeapon('fist'|'knife'|'bat'|'gun'|'rifle'|null)`, `attack()` míří středem obrazovky, `opt.onAttack(n,'hurt'|'kill',w)`); nůž přidán do obchodu se zbraněmi (`S.own.knife`); **nálady NPC** `n.md` = fear/aggr/calm/love/angry s emoji spritem nad hlavou (agresivní útočí, vystrašení utíkají, zamilovaní chodí za tebou a dávají dárky, naštvaní nadávají; `setMood`, `setResp`); **hvězdy hledanosti** (10/25/45/65/85): od 2★ honička, od 3★ posily, od 4★ policie střílí, mimo dohled policie hledanost klesá; **respekt** `S.resp` v HUD, ovlivňuje NPC; **profil zločince** (📁 ve 3D i ve 2D, záznam `S.rec`, odměna za dopadení); **interiéry** budov (samostatná `THREE.Scene` v `buildInterior`, vstup přes `enterInterior(k)`, obsluha → 2D nabídka místa, přepadení podniku se zbraní, `S.heistDay`). Park a les interiér nemají.
- v24: **šipky** vlevo dole místo joysticku (`#v3pad`, posílají `setStick`; ▲ držená přes 1,3 s = běh; klávesové šipky ◀▶ otáčí). **Auto**: kamera ze třetí osoby za autem (`D.cy`, `D.cp`, nenaráží do budov), arkádové řízení (plyn 22, brzda, couvání, natočení i na místě při plynu), náraz jen zpomalí podle úhlu. Chůze zůstává z první osoby. **Realistická noc**: méně fialové mlhy (NOIR jen 0.2), teplé světelné znečištění nad městem, lesklé silnice v noci (PBR), odlesky lamp na silnici (`streakM`, natáčí se ke kameře), světla aut na silnici (`beamM`), slabší vinětace.
- Pride a záhadné postavy (hitM) nejdou zasáhnout zbraní: paprsek se o ně zastaví a výstřely je nestraší.
- v27: **Nová hra** (menu, potvrzení 2. klepnutím do 6 s, záloha v `pocketlife1_zaloha`); **přátelé** podle jména + kamarádi z ulice (`S.npcf`); **gang** (`S.crew`, založení za 300 Kč při respektu ≥30, pozvánky hráčům přes topic `ginv`/`gacc`, NPC členové z 3D; `window.__crewPow`). **9 postav** (+ Rváč, Řidič, Svůdce, Medik, Podnikatel se schopnostmi). **Dovednostní strom** `S.sk.t` (body = lvl-1 − utracené, 3 větve × 3 dovednosti po 3 úrovních + vylepšení superschopnosti `abl`), `SK(k)`, `skOpen()`. **Deštník** je v dlani a skupina se natáčí proti rotaci paže (svislá tyč); kufr/hůl/taška visí svisle (`R.hang`). **Kolize**: lampy, stromy, lavičky, koše, kašna; auto kontroluje předek/střed/záď (`collideCar`); hráč neprochází NPC. **Výkon**: `fzTick` zmrazí matice nehybných objektů (s hlídačem, který je při pohybu rozmrazí; `scene.matrixAutoUpdate=false`), `mergeKids` slučuje díly postav, vzdálené/za kamerou NPC se animují co 2.–3. snímek. Kód v city3d.js na nejvyšší úrovni nesmí volat `THREE` (načítá se líně).
- v29: **Úkoly dne** (`S.q`, `QT`, `qTick()` v tiku, čítače `S.qs` podle místa akce ve `finish()` + vydělané peníze, 3D čítače z `S.rec`); 3 úkoly denně, odměna XP + Kč, všechny 3 = bod dovedností navíc (`S.sk.b`). Tuhost snižuje i zranění ve 3D. `window.__t3(text)` ukáže hlášku ve 3D.
- v30: **Pohled shora** (styl Killzone Liberation, výchozí; `TOP`, `CY` natočení, `CD` vzdálenost, `CA` úhel; přepnutí v ⚙️ menu `city.setView`, `localStorage pl_cam`). Hráč je vidět (`PR` = `human()`, vzhled podle třídy přes `city.setPlayer(role,fem,seed)`), zbraň v ruce (`PRW`), kroužek pod nohama, obrys za zdí (`ghostPass`, jen když `occluded()`). Šipky = pohyb vůči kameře, tah = otočení kamery / přiblížení. Útok shora míří automaticky (`fwdNpc` / `nearestNpc`, `losClear`, `tracer`). Blízká ořezová rovina `setNear(CD*.74)` „rozřízne“ střechy mezi kamerou a hráčem. Interiéry zůstávají v 1. osobě. **Komiks**: všechny Lambert materiály → `MeshToonMaterial` (3 odstíny, sytější barvy), post-průchod `rnd3()` s render targetem + depth texturou: obrysy z hloubky, sytost, halftone (`CM`, `window.__nocomic` vypne). **Krev**: `bleed()` kapky + skvrny (max 70), rostoucí kaluže u mrtvých, `city.hurt(n)` červený okraj (glue volá při poklesu `S.hp`). **Minimapa GTA**: kruhová, otáčí se s kamerou, předkreslená mapa `mapBase()` (silnice, budovy z colliderů), blikající okraj při hledanosti, sever, trasa; klepnutí = velká mapa, klepnutí na cíl = cesta. **Větší město**: 4. okruh r=176, `LIMIT=205`, řady domů 188/198.5, střešní detaily (klimatizace, nádrže, komíny), semafory (`TL`), hydranty, popelnice. Oprava: proměnná `pr` (pixel ratio) se přepisovala v parku → obří rozlišení na desktopu/„Střední“.
- Otevřené: ověřit FPS na skutečném telefonu a podle toho doladit výchozí Auto; vyplnit `SUPPORT_URL` a skutečnou adresu z Renderu pro trailer a web; trailery a web (jsou mimo repo).

## Jumpa, web studia, reklamy (v25)
- `jumpa.html` – skákačka Jumpa (samostatná, vanilla JS): 100 levelů + režim **Do temna** (věž nahoru, každých 50 m nový svět a víc tmy, zespodu stoupá temnota). Online místnosti přes WebSocket `/jws` (server.js, max 8 hráčů, stejný seed = stejná mapa). Uložení `localStorage` `jumpa1`. Denní série (`D.streak`, `D.daily`), denní úkoly (`D.mis`, funkce `mis(k,v)`), žebříček `/api/jtop` + `/api/jscore` (ukládá se do `data.json` jako `jboard`). PWA: `jumpa.webmanifest`, `jumpa-192/512.png`.
- `bartechxx.html` – web studia, **servíruje se na hlavní adrese `/`** (Pocket Life je na `/index.html`); hry v poli `GAMES`, kontakt v `CONTACT`. `soukromi.html` – zásady ochrany osobních údajů (odkaz z webu, Jumpy i menu Pocket Life).
- `ads.js` – společný modul reklam (`window.BXAds`): `rewarded(name,onReward)`, `maybeInterstitial(name,cb)` (max po 3 kolech, ≥150 s odstup), `banner`. Bez nastavení běží ukázka; s proměnnou `ADSENSE_CLIENT=ca-pub-…` na Renderu se načte Google H5 Games Ads (adBreak). `ADS_TEST=1` = testovací reklamy. Server pak servíruje i `/ads.txt`. Během reklamy `window.__adPause=true` (Pocket Life tick stojí).
- Pocket Life: tlačítka `#adBonus` (peníze za reklamu, 10 min odstup) a `#adBail` (vrácení peněz po zatčení, týž den), vnucená reklama jen po spánku doma.
- WebSocket servery jsou `noServer` a směrují se v `server.on('upgrade')` podle cesty (`/ws` Pocket Life, `/jws` Jumpa).
- sw.js je pro ne-HTML soubory cache-first: při změně `ads.js` nebo obrázků zvyš číslo cache.

## Nightstalker (v28)
- `nightstalker.html` – samostatná 2D akční hra (vanilla JS, canvas) s hráčovou postavou (kulich, šátek, kabát, plazmová katana, kyber‑paže, žluté boty). Znak na mikině je vlastní (fialový diamant), **ne** cizí postava. Noci = vlny nepřátel (thug, gun, drone), každá 3. noc boss Enforcer. Ovládání: šipky/WASD, J útok (3‑komba, odráží střely), K úskok, L řetězový výboj (energie). Vstupy jdou přes frontu `Q` (krátké ťuknutí se neztratí).
- Uložení `localStorage` `nstalk1` (lvl, xp, cr, night, best, up{hp,blade,cyber,dash,armor}, snd). Reklamy přes `ads.js`: oživení, 2× kredity za noc, kredity v obchodě; vnucená až od 4. noci.
- Na webu studia v `GAMES`, server ji má ve `STATIC` (i `nightstalker-thumb.jpg`).
- v29: **zbraně** `WP` (katana, twin = dvojité dýky 4‑kombo, hammer = kladivo s rázovou vlnou, scythe = kosa s léčením 5 %), `D.w` v ruce, `D.own` koupené; kupují se v obchodě. **Žebříček** `/api/ntop` + `/api/nscore` (skóre = nejlepší noc*1000 + level, `nboard` v `data.json`; server má obecný handler `SB` pro Jumpu i Nightstalkera). Přezdívka `D.name`. Nepřátelé se vždy dostanou do arény (střelec už nezůstane mimo obrazovku).
