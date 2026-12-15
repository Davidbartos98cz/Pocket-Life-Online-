# Pocket Life Online – herní server

Node.js server pro multiplayer hry Pocket Life Online. Dělá tři věci:

1. **Servíruje hru** (soubory index.html, manifest, sw.js a ikony ve stejné složce).
2. **Živá místnost přes WebSocket** (`/ws`): seznam hráčů online, chat, dary, přepadení,
   loupež ve dvou a sdílená území. Server jen přeposílá zprávy mezi hráči.
3. **Trvalý žebříček** (`/api/leaderboard`), ukládá se do `data.json`.

## Spuštění

    npm install
    npm start            # http://localhost:3000

Otevři adresu ve dvou oknech (nebo na dvou zařízeních) a hráči se uvidí navzájem.

## Nasazení

- **Docker:** `docker build -t pocketlife .` a `docker run -p 3000:3000 -v pl-data:/data pocketlife`
- **Render / Railway / Fly.io:** nahraj složku, start příkaz `npm start`, port z proměnné `PORT`.
  Hosting musí podporovat WebSocket (všechny tři ano). HTTPS dostaneš automaticky,
  klient pak používá `wss://`.

## Nastavení (proměnné prostředí)

| Proměnná | Výchozí | Význam |
|---|---|---|
| `PORT` | 3000 | port serveru |
| `DATA_FILE` | `./data.json` | kam se ukládá žebříček |
| `MAX_CLIENTS` | 200 | maximum souběžných hráčů |
| `ALLOWED_ORIGINS` | (vše) | čárkami oddělené povolené originy, např. `https://hra.example.cz` |

## Bezpečnost a omezení

- Povolené jsou jen témata zpráv, která hra používá, zprávy mají limit 4 KB a každý
  hráč má limit zhruba 40 zpráv za sekundu.
- Server **nehlídá pravidla hry**. Stav postavy (peníze, zdraví, kasa) žije v prohlížeči
  hráče a server věří tomu, co hráč o sobě pošle. Pro hru s kamarády to stačí,
  pro veřejnou soutěž by bylo potřeba přesunout výpočty na server.
- Jména nejsou ověřená a kdokoli si může zvolit cizí přezdívku. Žebříček proto
  ukládá jen nejlepší skóre pod daným jménem.
- Společná kasa je pořád jen součet vkladů z živého stavu hráčů, ne společný účet.
