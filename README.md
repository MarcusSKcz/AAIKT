# MYTH.EXE

MYTH.EXE je retro dungeon crawler hra vytvorená v HTML, CSS a JavaScripte pre predmet Aplikované algoritmy v IKT. Hra je inšpirovaná staršími japonskými dungeon crawlermi a sériou Shin Megami Tensei. Cieľom projektu je ukázať praktické použitie návrhových vzorov GoF v jednoduchej interaktívnej hre.

## Spustenie

1. Stiahnite alebo rozbaľte projekt.
2. Otvorte `index.html` v modernom webovom prehliadači.
3. Odporúčané je spustiť projekt cez Live Server vo WebStorme alebo VS Code, aby sa všetky súbory načítali korektne.

Príklad cez Python server:

```bash
python3 -m http.server 8000
```

Potom otvorte `http://localhost:8000`.

## Ovládanie

- `WASD` alebo šípky: pohyb po mape
- `Q`: prepnutie aktívneho ally
- `F` alebo `E`: interakcia s terminálom
- `H`: zobrazenie / skrytie help overlay
- V boji:
  - `execute_attack.bin`
  - `scan_target.exe`
  - `negotiate_protocol.exe`
  - `emergency_escape.exe`
  - `buff_protocols.sys`
  - `shift_hardware.sys`

## Hlavné funkcie

- procedurálne generované poschodia
- náhodné strety a boss fighty na špeciálnych poschodiach
- scan a weakness systém
- negotiation a recruitovanie nepriateľov
- ally pickup, prepínanie ally a sync mechanika
- fusion terminal
- shop terminal
- save terminal s Memento vzorom
- alignment systém `ORDER / CHAOS / NULL`
- system phase mechanika
- status efekty, buffy a escape command
- compendium a drops
- final ending podľa alignment route

## Použité návrhové vzory GoF

- **Factory Method** - `EnemyFactory`, `AllyFactory`, `FusionFactory`, boss enemy factory
- **Strategy** - bojové akcie, skill akcie, buffy, scan, escape, enemy AI
- **Observer** - aktualizácia UI pre HP, SP, enemy panel, HUD a stavové informácie
- **State** - prepínanie medzi mapou, player turn, enemy turn, win a lose stavom
- **Command** - shop purchases, map event tiles, battle commands
- **Prototype** - klonovanie a replikácia nepriateľov
- **Mediator** - koordinácia battle logiky a UI udalostí
- **Template Method** - boss intro sekvencie
- **Iterator** - výpis party a compendium záznamov
- **Memento** - uloženie a obnovenie hry cez save terminal
- **Decorator** - status efekty ako CORRUPTED a LAGGED

## Štruktúra projektu

- `index.html` - hlavná stránka hry
- `css/` - štýly a animácie
- `js/` - herná logika a pattern súbory

## Poznámka

Projekt je školský prototyp a je navrhnutý tak, aby bol ľahko spustiteľný v prehliadači bez build procesu. Kód je rozdelený podľa návrhových vzorov, aby bolo vidno ich praktické použitie v jednej hre.
