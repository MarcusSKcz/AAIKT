const gs  = new GameState();
const ctx = new BattleContext();
const DEMO_BALANCE = true;

gs.attach(new PlayerObserver());
gs.attach(new EnemyObserver());
gs.attach(new TurnObserver());
gs.attach(new PhaseObserver());
gs.attach(new AllyObserver());
gs.attach(new CompendiumObserver());
gs.attach(new AlignmentObserver());
gs.attach(new SystemPhaseObserver());
gs.attach(new CreditsObserver());
gs.attach(new ObjectiveObserver());
window.mediator = new CyberGridMediator(gs);

function log(type, msg) {
    const panel = document.getElementById('log-panel');
    if (!panel) return;
    const el = document.createElement('div');
    el.className = 'log-entry log-' + type;
    el.textContent = msg;
    panel.appendChild(el);
    panel.scrollTop = panel.scrollHeight;
}

function registerCompendiumEnemy(enemy, source = 'UNKNOWN') {
    if (!enemy || !enemy.name) return;
    if (!gs || !(gs.compendium instanceof Map)) return;
    if (gs.compendium.has(enemy.name)) return;

    const entry = {
        name: enemy.name,
        type: enemy.type,
        weakness: enemy.weakness || enemy.weak || 'none',
        boss: !!enemy.boss,
        source: source
    };

    gs.compendium.set(enemy.name, entry);
    if (typeof log === 'function') {
        log('system', `COMPENDIUM_UPDATED: ${entry.name} [${String(entry.type || 'UNKNOWN').toUpperCase()}]`);
    }
    gs.notify();
}

function addAlignment(type, amount = 1) {
    if (!gs.alignment) {
        gs.alignment = { order: 0, chaos: 0, null: 0 };
    }

    if (type === 'order') gs.alignment.order += amount;
    if (type === 'chaos') gs.alignment.chaos += amount;
    if (type === 'null') gs.alignment.null += amount;

    if (typeof log === 'function') {
        log('system', `ALIGNMENT_SHIFT: ${type.toUpperCase()} +${amount}`);
    }

    if (typeof gs.notify === 'function') {
        gs.notify();
    }
}

function getAlignmentRoute() {
    const a = gs && gs.alignment ? gs.alignment : { order: 0, chaos: 0, null: 0 };
    const order = Number(a.order) || 0;
    const chaos = Number(a.chaos) || 0;
    const nul = Number(a.null) || 0;

    if (order > chaos && order > nul) return 'ORDER';
    if (chaos > order && chaos > nul) return 'CHAOS';
    return 'NULL';
}

function getSystemPhaseLabel() {
    if (!gs || typeof gs.systemPhase !== 'number') return 'UNKNOWN';
    if (gs.systemPhase === 0) return 'NEW';
    if (gs.systemPhase === 4) return 'HALF';
    if (gs.systemPhase === 8) return 'FULL';
    return `PHASE_${gs.systemPhase}`;
}

function advanceSystemPhase() {
    if (!gs) return;

    gs.systemPhaseSteps = (gs.systemPhaseSteps || 0) + 1;
    if (gs.systemPhaseSteps >= 4) {
        gs.systemPhaseSteps = 0;
        gs.systemPhase = ((gs.systemPhase || 0) + 1) % 9;
        if (typeof log === 'function') {
            log('system', `SYSTEM_PHASE_SHIFT: ${gs.systemPhase}/8 ${getSystemPhaseLabel()}`);
        }
        if (typeof gs.notify === 'function') {
            gs.notify();
        }
    }
}

function getNegotiationPhaseModifier() {
    const phase = gs && typeof gs.systemPhase === 'number' ? gs.systemPhase : 0;
    if (phase === 0 || phase === 1) return 0.15;
    if (phase === 7 || phase === 8) return -0.15;
    return 0;
}

function getNegotiationPersonalityModifier(enemy) {
    const personality = String(enemy?.personality || 'LOGICAL_KERNEL').toUpperCase();

    if (personality === 'AGGRESSIVE_PROCESS') {
        if (typeof log === 'function') {
            log('system', 'PERSONALITY_EFFECT: AGGRESSIVE_PROCESS RESISTS_NEGOTIATION');
        }
        return -0.10;
    }

    if (personality === 'CURIOUS_DAEMON') {
        if (enemy && enemy.scanned) {
            if (typeof log === 'function') {
                log('system', 'PERSONALITY_EFFECT: CURIOUS_DAEMON RESPONDS_TO_SCAN_DATA');
            }
            return 0.10;
        }
        if (typeof log === 'function') {
            log('system', 'PERSONALITY_EFFECT: CURIOUS_DAEMON STANDARD_PROTOCOL');
        }
        return 0;
    }

    if (personality === 'GREEDY_PACKET') {
        if ((gs.credits || 0) >= 10) {
            if (typeof log === 'function') {
                log('system', 'PERSONALITY_EFFECT: GREEDY_PACKET ACCEPTED_CACHE_CREDITS');
            }
            return 0.10;
        }
        if (typeof log === 'function') {
            log('system', 'PERSONALITY_EFFECT: GREEDY_PACKET STANDARD_PROTOCOL');
        }
        return 0;
    }

    if (typeof log === 'function') {
        log('system', 'PERSONALITY_EFFECT: LOGICAL_KERNEL STANDARD_PROTOCOL');
    }
    return 0;
}

function getFusionAccidentChance() {
    const phase = gs && typeof gs.systemPhase === 'number' ? gs.systemPhase : 0;
    return phase === 8 ? 0.25 : 0.05;
}

function showOverlay(win) {
    const ttl = document.getElementById('overlay-title');
    const sub = document.getElementById('overlay-sub');
    const overlay = document.getElementById('overlay');
    if (!ttl || !sub || !overlay) return;
    ttl.textContent = win ? 'VICTORY!' : 'DEFEATED';
    ttl.style.color = win ? '#e8c84a' : '#e84a4a';
    sub.textContent = win ? 'Shadow eliminated.' : 'Connection lost. Retry?';
    overlay.classList.add('show');
}

function saveGameState() {
    if (!window.saveCaretaker || !window.GameMementoManager) return;

    const memento = GameMementoManager.createSnapshot(gs, typeof MAP !== 'undefined' ? MAP : null);
    saveCaretaker.save(memento);

    if (typeof log === 'function') {
        log('system', 'SAVE_TERMINAL: GAME_STATE_SNAPSHOT_CREATED');
    }

    updateSaveStatus();
    if (typeof gs.notify === 'function') gs.notify();
}

function restoreLastSave() {
    if (!window.saveCaretaker || !saveCaretaker.hasSave()) {
        if (typeof log === 'function') log('system', 'RESTORE_FAILED: NO_SAVE_SNAPSHOT');
        return false;
    }

    const ok = GameMementoManager.restoreSnapshot(
        gs,
        typeof MAP !== 'undefined' ? MAP : null,
        saveCaretaker.load()
    );

    if (ok && typeof log === 'function') {
        log('system', 'RESTORE_COMPLETE: LAST_SAVE_SNAPSHOT_LOADED');
    }

    updateSaveStatus();
    return ok;
}

function updateSaveStatus() {
    const el = document.getElementById('save-status');
    if (!el) return;

    el.textContent = window.saveCaretaker && saveCaretaker.hasSave()
        ? 'SAVE: READY'
        : 'SAVE: NONE';
}

function toggleHelpOverlay() {
    const overlay = document.getElementById('help-overlay');
    if (!overlay) return;

    const isOpen = overlay.classList.contains('show');
    if (isOpen) {
        overlay.classList.remove('show');
        return;
    }

    overlay.classList.add('show');
}

function closeHelpOverlay() {
    const overlay = document.getElementById('help-overlay');
    if (overlay) overlay.classList.remove('show');
}

function listParty() {
    if (typeof AllyPartyIterator === 'undefined') return;

    const iterator = new AllyPartyIterator(gs.allies || []);
    let i = 1;

    if (typeof log === 'function') log('system', 'PARTY_LIST:');

    while (iterator.hasNext()) {
        const ally = iterator.next();
        if (typeof log === 'function' && ally) {
            log('system', `${i}. ${ally.name} [${ally.type}]`);
        }
        i++;
    }
}

function listCompendium() {
    if (typeof CompendiumIterator === 'undefined') return;

    const iterator = new CompendiumIterator(gs.compendium);
    let i = 1;

    if (typeof log === 'function') log('system', 'COMPENDIUM_LIST:');

    while (iterator.hasNext()) {
        const e = iterator.next();
        if (typeof log === 'function' && e) {
            log('system', `${i}. ${e.name} [${e.type}] WEAK: ${e.weakness}`);
        }
        i++;
    }
}

function openSaveTerminal() {
    if (typeof gs === 'undefined') return;

    if (gs.phase !== 'map') {
        if (typeof log === 'function') log('system', 'SAVE_TERMINAL_DENIED: NOT_ON_MAP_PHASE');
        return;
    }

    const requiredIds = [
        'save-overlay',
        'save-sector',
        'save-hpsp',
        'save-allies',
        'save-credits',
        'save-alignment',
        'save-phase',
        'save-current-status',
        'save-warning',
        'btn-save-restore'
    ];

    const missing = requiredIds.some(id => !document.getElementById(id));
    if (missing) {
        console.error('Save UI elements missing');
        return;
    }

    updateSaveTerminalUI();

    const overlay = document.getElementById('save-overlay');
    if (overlay) overlay.classList.add('show');
}

function closeSaveTerminal() {
    const overlay = document.getElementById('save-overlay');
    if (overlay) overlay.classList.remove('show');
}

function updateSaveTerminalUI(message = '') {
    const sectorEl = document.getElementById('save-sector');
    const hpSpEl = document.getElementById('save-hpsp');
    const alliesEl = document.getElementById('save-allies');
    const creditsEl = document.getElementById('save-credits');
    const alignmentEl = document.getElementById('save-alignment');
    const phaseEl = document.getElementById('save-phase');
    const currentStatusEl = document.getElementById('save-current-status');
    const warningEl = document.getElementById('save-warning');
    const restoreBtn = document.getElementById('btn-save-restore');

    if (!sectorEl || !hpSpEl || !alliesEl || !creditsEl || !alignmentEl || !phaseEl || !currentStatusEl || !warningEl || !restoreBtn) {
        console.error('Save UI elements missing');
        return;
    }

    const floor = typeof MAP !== 'undefined' && MAP.currentFloor ? MAP.currentFloor : 1;
    const p = gs.player || {};
    const alliesCount = gs.allies ? gs.allies.length : 0;
    const alignment = gs.alignment || { order: 0, chaos: 0, null: 0 };

    sectorEl.textContent = String(floor).padStart(2, '0');
    hpSpEl.textContent = `${p.hp}/${p.mhp} | ${p.sp}/${p.msp}`;
    alliesEl.textContent = alliesCount;
    creditsEl.textContent = gs.credits || 0;
    alignmentEl.textContent = `ORDER ${alignment.order || 0} / CHAOS ${alignment.chaos || 0} / NULL ${alignment.null || 0}`;
    phaseEl.textContent = `${gs.systemPhase || 0}/8`;
    warningEl.textContent = message;

    const hasSave = window.saveCaretaker && saveCaretaker.hasSave();
    currentStatusEl.textContent = hasSave ? 'LAST_SNAPSHOT: READY' : 'LAST_SNAPSHOT: NONE';
    restoreBtn.disabled = !hasSave;
    updateSaveStatus();
}

function confirmSaveGame() {
    if (!window.saveCaretaker || !window.GameMementoManager) {
        updateSaveTerminalUI('SAVE_FAILED: MEMENTO_SYSTEM_MISSING');
        return;
    }

    const memento = GameMementoManager.createSnapshot(
        gs,
        typeof MAP !== 'undefined' ? MAP : null
    );

    saveCaretaker.save(memento);

    if (typeof log === 'function') {
        log('system', 'SAVE_TERMINAL: GAME_STATE_SNAPSHOT_CREATED');
    }

    if (typeof gs.notify === 'function') {
        gs.notify();
    }

    updateSaveTerminalUI('SAVE_COMPLETE: SNAPSHOT_READY');
}

function confirmRestoreGame() {
    if (!window.saveCaretaker || !saveCaretaker.hasSave()) {
        updateSaveTerminalUI('RESTORE_FAILED: NO_SAVE_SNAPSHOT');
        if (typeof log === 'function') log('system', 'RESTORE_FAILED: NO_SAVE_SNAPSHOT');
        return false;
    }

    const ok = GameMementoManager.restoreSnapshot(
        gs,
        typeof MAP !== 'undefined' ? MAP : null,
        saveCaretaker.load()
    );

    if (!ok) {
        updateSaveTerminalUI('RESTORE_FAILED: INVALID_SNAPSHOT');
        return false;
    }

    if (typeof log === 'function') {
        log('system', 'RESTORE_COMPLETE: LAST_SAVE_SNAPSHOT_LOADED');
    }

    closeSaveTerminal();
    updateSaveStatus();

    if (typeof gs.notify === 'function') {
        gs.notify();
    }

    return true;
}

function flashBattlePanel(type) {
    const panel = document.getElementById('enemy-view-window');
    if (!panel) return;

    panel.classList.remove(
        'battle-hit-cyan',
        'battle-hit-red',
        'flash-effect',
        'shake-effect',
        'pulse'
    );

    // force animation reset
    void panel.offsetWidth;

    if (type === 'player-hit') {
        panel.classList.add('battle-hit-cyan');
    } else {
        panel.classList.add('battle-hit-red');
    }

    setTimeout(() => {
        panel.classList.remove('battle-hit-cyan', 'battle-hit-red');
    }, 420);
}

function switchAlly() {
    if (!gs.allies || gs.allies.length <= 1) {
        if (typeof log === 'function') {
            log('system', 'NO_OTHER_ALLY_PROCESS_AVAILABLE.');
        }
        return;
    }

    gs.activeAllyIndex = (gs.activeAllyIndex + 1) % gs.allies.length;
    gs.ally = gs.allies[gs.activeAllyIndex];
    if (gs.ally) {
        gs.ally.sync = Math.min(100, (typeof gs.ally.sync === 'number' ? gs.ally.sync : 50) + 1);
        if (typeof log === 'function') {
            log('system', `ALLY_SYNC_INCREASED: ${gs.ally.name} +1`);
        }
    }

    if (typeof log === 'function') {
        log('system', `ACTIVE_ALLY_CHANGED: ${gs.ally.name} [${gs.ally.type}]`);
    }

    gs.notify();
}

function executeActiveAllyAction() {
    const ally = gs.ally;
    if (!ally || typeof ally.act !== 'function') return;
    if (!gs.enemy || gs.enemy.hp <= 0) return;

    if (typeof ally.sync !== 'number') ally.sync = 50;
    const sync = ally.sync;

    if (sync < 40 && Math.random() < 0.25) {
        ally.sync = Math.min(100, ally.sync + 1);
        if (typeof log === 'function') {
            log('system', `ALLY_SYNC_LOW: ${ally.name} REFUSED_COMMAND`);
        }
        if (typeof gs.notify === 'function') gs.notify();
        return;
    }

    ally.act(gs);
    ally.sync = Math.min(100, ally.sync + 2);

    if (sync >= 70 && gs.enemy && gs.enemy.hp > 0 && Math.random() < 0.15) {
        if (typeof log === 'function') {
            log('system', `ALLY_SYNC_BONUS: ${ally.name} FOLLOW_UP_PROTOCOL`);
        }
        ally.act(gs);
        ally.sync = Math.min(100, ally.sync + 2);
    }

    if (typeof gs.notify === 'function') gs.notify();
}

let pendingFusionA = null;
let pendingFusionB = null;
let pendingFusionResult = null;

function openShopTerminal() {
    if (!gs || gs.phase !== 'map') return;
    const overlay = document.getElementById('shop-overlay');
    updateShopUI();
    if (overlay) overlay.classList.add('show');
}

function closeShopTerminal() {
    const overlay = document.getElementById('shop-overlay');
    if (overlay) overlay.classList.remove('show');
}

function updateShopUI(message = '') {
    const creditsEl = document.getElementById('shop-credits');
    const warningEl = document.getElementById('shop-warning');
    if (creditsEl) creditsEl.textContent = `CACHE_CREDITS: ${gs.credits || 0}`;
    if (warningEl) warningEl.textContent = message;
}

function buyShopItem(type) {
    if (!gs || gs.phase !== 'map') return;

    let command = null;
    if (type === 'hp') command = new BuyHpCommand();
    if (type === 'sp') command = new BuySpCommand();
    if (type === 'full') command = new BuyFullRestoreCommand();
    if (!command) return;

    const success = command.execute(gs);
    if (!success) {
        updateShopUI('PURCHASE_DENIED: NOT_ENOUGH_CACHE_CREDITS');
        if (typeof log === 'function') {
            log('system', 'PURCHASE_DENIED: NOT_ENOUGH_CACHE_CREDITS');
        }
        return;
    }

    if (typeof log === 'function') {
        log('heal', `PURCHASE_COMPLETE: ${type.toUpperCase()}`);
    }
    if (typeof gs.notify === 'function') {
        gs.notify();
    }
    updateShopUI('PURCHASE_COMPLETE');
}

function openFusionTerminal() {
    if (typeof gs === 'undefined') return;
    if (gs.phase !== 'map') {
        if (typeof log === 'function') {
            log('system', 'FUSION_DENIED: NOT_ON_MAP_PHASE');
        }
        return;
    }

    const overlay = document.getElementById('fusion-overlay');
    const sourceAEl = document.getElementById('fusion-source-a');
    const sourceBEl = document.getElementById('fusion-source-b');
    const resultEl = document.getElementById('fusion-result');
    const warningEl = document.getElementById('fusion-warning');
    const confirmBtn = document.getElementById('btn-fusion-confirm');

    if (!overlay || !sourceAEl || !sourceBEl || !resultEl || !warningEl || !confirmBtn) {
        console.error('Fusion UI elements missing');
        return;
    }

    pendingFusionA = null;
    pendingFusionB = null;
    pendingFusionResult = null;

    if (!Array.isArray(gs.allies) || gs.allies.length < 2) {
        sourceAEl.textContent = gs.ally ? `${gs.ally.name} [${gs.ally.type}]` : 'NONE';
        sourceBEl.textContent = 'MISSING_SECOND_ALLY';
        resultEl.textContent = 'UNAVAILABLE';
        warningEl.textContent = 'FUSION_DENIED: NEED_TWO_ALLY_PROCESSES';
        confirmBtn.disabled = true;
        overlay.classList.add('show');
        return;
    }

    const firstIndex = gs.activeAllyIndex || 0;
    const secondIndex = (firstIndex + 1) % gs.allies.length;
    const a = gs.allies[firstIndex];
    const b = gs.allies[secondIndex];

    if (!a || !b || a === b) {
        sourceAEl.textContent = a ? `${a.name} [${a.type}]` : 'NONE';
        sourceBEl.textContent = b ? `${b.name} [${b.type}]` : 'NONE';
        resultEl.textContent = 'INVALID';
        warningEl.textContent = 'FUSION_DENIED: INVALID_SOURCE_PROCESSES';
        confirmBtn.disabled = true;
        overlay.classList.add('show');
        return;
    }

    const fusedPreview = FusionFactory.fuse(a, b);
    if (!fusedPreview) {
        sourceAEl.textContent = `${a.name} [${a.type}]`;
        sourceBEl.textContent = `${b.name} [${b.type}]`;
        resultEl.textContent = 'INVALID';
        warningEl.textContent = 'FUSION_DENIED: INVALID_SOURCE_PROCESSES';
        confirmBtn.disabled = true;
        overlay.classList.add('show');
        return;
    }

    pendingFusionA = a;
    pendingFusionB = b;
    pendingFusionResult = fusedPreview;

    sourceAEl.textContent = `${a.name} [${a.type}]`;
    sourceBEl.textContent = `${b.name} [${b.type}]`;
    resultEl.textContent = `${fusedPreview.name} [${fusedPreview.type}]`;
    if ((gs.systemPhase || 0) === 8) {
        warningEl.textContent = 'WARNING: FULL_PHASE MAY CORRUPT FUSION';
    } else {
        warningEl.textContent = 'READY: ACTIVE_ALLY + NEXT_ALLY WILL BE FUSED';
    }
    confirmBtn.disabled = false;
    overlay.classList.add('show');
}

function closeFusionTerminal() {
    const overlay = document.getElementById('fusion-overlay');
    if (overlay) overlay.classList.remove('show');

    pendingFusionA = null;
    pendingFusionB = null;
    pendingFusionResult = null;
}

function confirmFusion() {
    if (!pendingFusionA || !pendingFusionB || !pendingFusionResult) {
        if (typeof log === 'function') {
            log('system', 'FUSION_DENIED: NO_PENDING_FUSION');
        }
        closeFusionTerminal();
        return;
    }

    const a = pendingFusionA;
    const b = pendingFusionB;
    let fused = pendingFusionResult;

    const accidentChance = typeof getFusionAccidentChance === 'function'
        ? getFusionAccidentChance()
        : 0.05;

    if (Math.random() < accidentChance) {
        fused = new Ally('NULL_CHIMERA', 'GLITCH', new AllyAttackStrategy());
        fused.fused = true;
        fused.fusionAccident = true;
        if (typeof log === 'function') {
            log('system', 'FUSION_ACCIDENT: SYSTEM_PHASE_FULL_CORRUPTION');
        }
    }

    if (!Array.isArray(gs.allies) || !gs.allies.includes(a) || !gs.allies.includes(b)) {
        if (typeof log === 'function') {
            log('system', 'FUSION_DENIED: SOURCE_NOT_IN_PARTY');
        }
        closeFusionTerminal();
        return;
    }

    gs.allies = gs.allies.filter(ally => ally !== a && ally !== b);
    gs.allies.push(fused);
    gs.ally = fused;
    gs.activeAllyIndex = gs.allies.length - 1;

    if (typeof log === 'function') {
        log('system', `FUSION_COMPLETE: ${a.name} + ${b.name} => ${fused.name} [${fused.type}]`);
    }

    if (typeof gs.notify === 'function') {
        gs.notify();
    }

    closeFusionTerminal();
}

window.openFusionTerminal = openFusionTerminal;
window.closeFusionTerminal = closeFusionTerminal;
window.confirmFusion = confirmFusion;
window.openShopTerminal = openShopTerminal;
window.closeShopTerminal = closeShopTerminal;
window.buyShopItem = buyShopItem;
window.saveGameState = saveGameState;
window.restoreLastSave = restoreLastSave;
window.updateSaveStatus = updateSaveStatus;
window.toggleHelpOverlay = toggleHelpOverlay;
window.closeHelpOverlay = closeHelpOverlay;
window.listParty = listParty;
window.listCompendium = listCompendium;
window.openSaveTerminal = openSaveTerminal;
window.closeSaveTerminal = closeSaveTerminal;
window.updateSaveTerminalUI = updateSaveTerminalUI;
window.confirmSaveGame = confirmSaveGame;
window.confirmRestoreGame = confirmRestoreGame;
window.advanceSystemPhase = advanceSystemPhase;
window.getNegotiationPhaseModifier = getNegotiationPhaseModifier;
window.getFusionAccidentChance = getFusionAccidentChance;

function drawPlayer() {
    const canvas = document.getElementById('player-sprite');
    if (!canvas) return; // ⚡ BEZPEČNOSTNÁ POISTKA: Ak canvas neexistuje, vyskoč z funkcie

    const c = canvas.getContext('2d');
    c.clearRect(0, 0, 60, 80);

    c.fillStyle = '#111';
    c.fillRect(20, 0, 20, 6);

    c.fillStyle = '#c8845a';
    c.fillRect(20, 6, 20, 14);

    c.fillStyle = '#e84a4a';
    c.fillRect(20, 10, 8, 4);
    c.fillRect(32, 10, 8, 4);
    c.fillStyle = '#111';
    c.fillRect(28, 11, 4, 2);

    c.fillStyle = '#111';
    c.fillRect(16, 20, 28, 40);

    c.fillStyle = '#222';
    c.fillRect(22, 20, 16, 8);

    c.fillStyle = '#0a0a0a';
    c.fillRect(6, 20, 10, 35);
    c.fillRect(44, 20, 10, 35);

    c.fillStyle = '#0a0a0a';
    c.fillRect(18, 60, 10, 18);
    c.fillRect(32, 60, 10, 18);

    c.fillStyle = '#333';
    c.fillRect(16, 74, 14, 6);
    c.fillRect(30, 74, 14, 6);
}

function scaleEnemyByFloor(enemy) {
    if (!enemy) return;

    const floor = typeof MAP !== 'undefined' && MAP.currentFloor
        ? MAP.currentFloor
        : 1;

    const hpBonus = Math.floor(floor * 1);

    enemy.hp = (enemy.hp || 0) + hpBonus;

    if (typeof enemy.maxHp === 'number') {
        enemy.maxHp += hpBonus;
    }

    if (typeof enemy.mhp === 'number') {
        enemy.mhp += hpBonus;
    }

    // fallback keby enemy nemal maxHp ani mhp
    if (typeof enemy.maxHp !== 'number' && typeof enemy.mhp !== 'number') {
        enemy.maxHp = enemy.hp;
        enemy.mhp = enemy.hp;
    }

    if (typeof log === 'function') {
        log('system', `ENEMY_SCALING: +${hpBonus} HP FROM SECTOR ${floor}`);
    }
}

function rollEncounterAdvantage() {
    const phase = gs && typeof gs.systemPhase === 'number' ? gs.systemPhase : 0;

    let preemptive = 0.15;
    let ambush = 0.15;

    if (phase === 0 || phase === 1) {
        preemptive += 0.10;
        ambush -= 0.05;

        if (typeof log === 'function') {
            log('system', 'SYSTEM_PHASE_BONUS: PLAYER_INITIATIVE_UP');
        }
    } else if (phase === 7 || phase === 8) {
        ambush += 0.10;
        preemptive -= 0.05;

        if (typeof log === 'function') {
            log('system', 'SYSTEM_PHASE_WARNING: ENEMY_AMBUSH_RISK_UP');
        }
    }

    preemptive = Math.max(0.05, Math.min(0.35, preemptive));
    ambush = Math.max(0.05, Math.min(0.35, ambush));

    const roll = Math.random();
    if (roll < preemptive) return 'preemptive';
    if (roll < preemptive + ambush) return 'ambush';
    return 'normal';
}

function newBattle() {
    gs.player.hp = gs.player.mhp;
    gs.player.sp = gs.player.msp;
    startBattle();
}

function startBattle(bossFloor = null) {
    const oldEndScreen = document.getElementById('myth-pure-end-screen');
    if (oldEndScreen) oldEndScreen.remove();

    const overlay = document.getElementById('overlay');
    if (overlay) overlay.classList.remove('show');
    if (typeof closeFusionTerminal === 'function') closeFusionTerminal();
    if (typeof closeShopTerminal === 'function') closeShopTerminal();
    if (typeof closeSaveTerminal === 'function') closeSaveTerminal();
    if (typeof closeHelpOverlay === 'function') closeHelpOverlay();

    drawPlayer();
    gs.guardActive = false;
    gs.preemptiveStrike = false;
    gs.enemySkipNextTurn = false;
    gs.enemyAmbush = false;
    gs.encounterType = 'normal';
    if (bossFloor !== null) {
        gs.enemy = EnemyFactory.bossForFloor(bossFloor);
        if (!gs.enemy) {
            gs.enemy = EnemyFactory.rand();
            scaleEnemyByFloor(gs.enemy);
        } else if (typeof log === 'function') {
            log('system', `BOSS_ENCOUNTER: ${gs.enemy.name}`);
        }
        if (typeof BossIntroFactory !== 'undefined' && gs.enemy) {
            BossIntroFactory.forFloor(bossFloor).playIntro(gs.enemy);
        }
    } else {
        gs.enemy = EnemyFactory.rand();
        scaleEnemyByFloor(gs.enemy);
        const encounterType = rollEncounterAdvantage();
        gs.encounterType = encounterType;
        if (encounterType === 'preemptive') {
            gs.preemptiveStrike = true;
            gs.enemySkipNextTurn = true;
            if (typeof log === 'function') {
                log('system', 'PREEMPTIVE_STRIKE: PLAYER_ADVANTAGE');
            }
        } else if (encounterType === 'ambush') {
            gs.encounterType = 'ambush';
            gs.enemyAmbush = true;
            if (typeof log === 'function') {
                log('enemy', 'ENEMY_AMBUSH: HOSTILE_PROCESS_ADVANTAGE');
            }
        } else if (typeof log === 'function') {
            log('system', 'NORMAL_ENCOUNTER');
        }
    }
    if (!Array.isArray(gs.allies)) {
        gs.allies = [];
    }
    if (gs.allies.length === 0) {
        const starter = AllyFactory.rand();
        gs.allies.push(starter);
        gs.ally = starter;
        gs.activeAllyIndex = 0;
    } else if (!gs.ally) {
        gs.activeAllyIndex = Math.min(gs.activeAllyIndex || 0, gs.allies.length - 1);
        gs.ally = gs.allies[gs.activeAllyIndex];
    }

    if (gs.enemy && !gs.enemy.boss) {
        // Keep factory stats; only normalize missing fields.
        if (typeof gs.enemy.mhp !== 'number') gs.enemy.mhp = gs.enemy.hp || 1;
        if (typeof gs.enemy.maxHp !== 'number') gs.enemy.maxHp = gs.enemy.mhp;
        if (typeof gs.enemy.atk !== 'number') gs.enemy.atk = 2;
        gs.enemy.name = gs.enemy.name || "CORRUPTED BYTE";
    }
    if (gs.enemy) {
        gs.enemy.weakness = gs.enemy.weakness || gs.enemy.weak || "none";
        gs.enemy.weak = gs.enemy.weakness;
        gs.enemy.scanned = false;
    }

    gs.alreadyGotOneMore = false;
    gs.rewardApplied = false;
    gs.allyWinBonusApplied = false;
    gs.dropApplied = false;
    gs.negotiationResolved = false;
    if (gs.playerBuffs) {
        gs.playerBuffs.tarukaja = 0;
        gs.playerBuffs.rakukaja = 0;
        gs.playerBuffs.sukukaja = 0;
    }
    if (gs.enemyBuffs) {
        gs.enemyBuffs.tarukaja = 0;
        gs.enemyBuffs.rakukaja = 0;
        gs.enemyBuffs.sukukaja = 0;
    }
    gs.commandHistory = [];
    if (bossFloor === null && gs.encounterType === 'ambush') {
        gs.notifyMessage = '> ENEMY_AMBUSH: HOSTILE_PROCESS_ADVANTAGE';
    } else if (bossFloor === null && gs.encounterType === 'preemptive') {
        gs.notifyMessage = '> PREEMPTIVE_STRIKE: PLAYER_ADVANTAGE';
    } else {
        gs.notifyMessage = '> ENCOUNTER_LOG: GLITCH DETECTED';
    }
    gs.notify();
    log('system', '▶ A SHADOW APPEARED!');
    if (bossFloor === null && gs.encounterType === 'ambush') {
        gs.setState('enemy');
    } else {
        gs.setState('player');
    }
}

function maybePrepareEnemyClone() {
    if (gs.enemy && gs.enemy.canClone && gs.enemy.hp <= (gs.enemy.maxHp / 2) && !gs.enemy.hasCloned) {
        try {
            gs.enemy.hasCloned = true;
            const clone = (typeof gs.enemy.clone === 'function') ? gs.enemy.clone() : null;
            if (clone) {
                gs.spawnedClone = clone;
                if (typeof window.mediator !== 'undefined') {
                    window.mediator.broadcast('SYSTEM_LOG', { msg: `> WARNING: REPLICATION CELL GENERATED` });
                }
            }
        } catch (e) {
            console.error('Clone creation failed', e);
        }
    }
}

function handleEnemyDefeatIfNeeded() {
    if (!(gs.enemy && gs.enemy.hp <= 0)) return false;
    registerCompendiumEnemy(gs.enemy, 'DEFEATED');
    if (!gs.negotiationResolved) {
        addAlignment('order', 1);
    }

    const enemyWindow = document.getElementById('enemy-view-window');
    const enemyAscii = document.getElementById('enemy-ascii-art');
 
    document.querySelectorAll('.cmd-btn').forEach(btn => { 
        if (btn) btn.disabled = true; 
    }); 

    if (enemyAscii && enemyAscii.textContent) {
        const originalText = enemyAscii.textContent;
        let iterations = 0;
        const maxIterations = 8;
 
        const dissolveInterval = setInterval(() => {
            iterations++;
            if (!enemyAscii || !enemyAscii.textContent) { 
                clearInterval(dissolveInterval); 
                return; 
            }
            const textArray = originalText.split("");
            for (let i = 0; i < textArray.length; i++) {
                if (textArray[i] === '\n') continue; 
                if (Math.random() < (iterations / maxIterations)) {
                    const glitchChars = ['0', '1', 'X', '·', ' '];
                    textArray[i] = glitchChars[Math.floor(Math.random() * glitchChars.length)];
                }
            }
            enemyAscii.textContent = textArray.join("");
            if (iterations >= maxIterations) {
                clearInterval(dissolveInterval);
            }
        }, 30);
    }

    if (gs.enemy.canClone && gs.spawnedClone && gs.enemy !== gs.spawnedClone) {  
        if (window.mediator) {  
            try { window.mediator.broadcast('SYSTEM_LOG', { msg: `> REPLICATING THREAD...` }); } catch (e) {}  
        }  
  
        if (enemyWindow) {
            enemyWindow.style.transition = "all 0.3s ease";
            enemyWindow.style.opacity = "0.1";
            enemyWindow.style.transform = "scale(0.9) skewX(10deg)";
        }

        setTimeout(() => {
            gs.enemy = gs.spawnedClone;  
            gs.spawnedClone = null;  

            if (enemyAscii) enemyAscii.textContent = gs.enemy.ascii;
            const nameElement = document.getElementById('e-name-txt');
            if (nameElement) nameElement.textContent = gs.enemy.name;

            if (enemyWindow) {
                enemyWindow.style.opacity = "1";
                enemyWindow.style.transform = "scale(1)";
                enemyWindow.style.transition = "";
            }

            document.querySelectorAll('.cmd-btn').forEach(btn => { 
                if (btn) btn.disabled = false; 
            });

            if (window.mediator) {  
                try { window.mediator.broadcast('SYSTEM_LOG', { msg: `> NEW REPLICA ACTIVE: ${gs.enemy.name}` }); } catch (e) {}  
            }  

            gs.notify();  
            gs.setState('enemy'); 
        }, 400);

        return true; 
    } else {
        if (window.mediator) {
            try { window.mediator.broadcast('SYSTEM_LOG', { msg: `> CORE MELTDOWN: ${gs.enemy.name} CRITICAL FAILURE.` }); } catch (e) {}
        }

        if (enemyWindow) {
            enemyWindow.style.transition = "all 0.4s ease";
            enemyWindow.style.transform = "scale(0)";
            enemyWindow.style.opacity = "0";
        }

        setTimeout(() => {
            if (enemyWindow) {
                enemyWindow.style.transform = "";
                enemyWindow.style.opacity = "";
                enemyWindow.style.transition = "";
            }
            triggerBattleEndScreen(true); 
        }, 500);

        return true; 
    }
}

function getNegotiationChance(enemy) {
    let chance = 0.45;
    const hpMax = enemy.mhp || enemy.maxHp || 1;
    const hpHalfOrLess = enemy.hp <= Math.floor(hpMax / 2);
    const enemyType = String(enemy.type || '').toUpperCase();
    const isBossType = enemyType === 'MINI_BOSS' || enemyType === 'MAJOR_BOSS' || enemyType === 'FINAL_BOSS';

    if (enemy.scanned) chance += 0.20;
    if (hpHalfOrLess) chance += 0.15;
    if (isBossType || enemy.boss) chance -= 0.20;

    if (typeof getNegotiationPhaseModifier === 'function') {
        const phaseMod = getNegotiationPhaseModifier();
        chance += phaseMod;
        if (typeof log === 'function') {
            if (phaseMod > 0) log('system', 'SYSTEM_PHASE_BONUS: NEGOTIATION +15%');
            if (phaseMod < 0) log('system', 'SYSTEM_PHASE_PENALTY: NEGOTIATION -15%');
        }
    }

    if (typeof getNegotiationPersonalityModifier === 'function') {
        chance += getNegotiationPersonalityModifier(enemy);
    }

    if (chance < 0.10) chance = 0.10;
    if (chance > 0.80) chance = 0.80;
    return chance;
}

function resolveNegotiation() {
    if (!gs.enemy) return;
    if (gs.negotiationResolved) return;

    if (gs.enemy.boss) {
        if (typeof log === 'function') log('system', 'NEGOTIATION_DENIED: BOSS_PROCESS_LOCKED');
        gs.notify();
        return;
    }

    const cost = 5;
    if (gs.player.sp < cost) {
        if (typeof log === 'function') log('system', 'NEGOTIATION_FAILED: NOT_ENOUGH_SP');
        gs.notify();
        return;
    }

    gs.negotiationResolved = true;
    gs.player.sp -= cost;
    gs.phase = 'negotiation';
    gs.notifyMessage = '> NEGOTIATION_PROTOCOL_ACTIVE...';
    gs.notify();

    const chance = getNegotiationChance(gs.enemy);
    const success = Math.random() < chance;

    if (success) {
        const recruited = AllyFactory.fromEnemy(gs.enemy);
        if (!recruited) {
            if (typeof log === 'function') log('system', 'NEGOTIATION_DENIED: BOSS_PROCESS_LOCKED');
            gs.notify();
            gs.setState('enemy');
            return;
        }

        if (!Array.isArray(gs.allies)) gs.allies = [];
        gs.allies.push(recruited);
        if (!gs.ally) {
            gs.ally = recruited;
            gs.activeAllyIndex = gs.allies.length - 1;
        }

        if (typeof log === 'function') {
            log('system', `NEGOTIATION_SUCCESS: ${recruited.name} JOINED AS ALLY_PROCESS`);
        }
        registerCompendiumEnemy(gs.enemy, 'RECRUITED');
        addAlignment('chaos', 1);
        if (String(gs.enemy.personality || '').toUpperCase() === 'GREEDY_PACKET' && (gs.credits || 0) >= 10) {
            gs.credits -= 10;
            if (typeof log === 'function') {
                log('system', 'GREEDY_PACKET_PAYMENT: -10 CACHE_CREDITS');
            }
        }
        gs.enemy.hp = 0;
        gs.notify();
        triggerBattleEndScreen(true);
        return;
    }

    if (typeof log === 'function') log('system', 'NEGOTIATION_FAILED: ENEMY_REJECTED_PROTOCOL');
    gs.notify();
    gs.setState('enemy');
}

function act(type) {
    if (gs.phase !== 'player') return;

    const allowed = gs.player.getAvailableSkills ? gs.player.getAvailableSkills() : ['attack', 'skill', 'heal', 'guard'];
    if (!allowed.includes('scan')) {
        allowed.push('scan');
    }
    if (!allowed.includes('negotiate')) {
        allowed.push('negotiate');
    }
    if (!allowed.includes('escape')) {
        allowed.push('escape');
    }
    if (!allowed.includes('tarukaja')) {
        allowed.push('tarukaja');
    }
    if (!allowed.includes('rakukaja')) {
        allowed.push('rakukaja');
    }
    if (!allowed.includes('sukukaja')) {
        allowed.push('sukukaja');
    }
    if (!allowed.includes('dekaja')) {
        allowed.push('dekaja');
    }
    if (!allowed.includes(type)) return;

    if (type === 'negotiate') {
        resolveNegotiation();
        return;
    }

    if (type === 'escape') {
        const escapeStrategy = new EscapeAction();
        const cmd = new BattleCommand(escapeStrategy, gs.player, gs.enemy, gs, ctx);
        const result = cmd.execute();
        gs.commandHistory.push(cmd);

        if (result && result.escaped) {
            gs.guardActive = false;
            gs.alreadyGotOneMore = false;
            gs.enemySkipNextTurn = false;
            gs.preemptiveStrike = false;
            gs.enemy = null;
            gs.notifyMessage = '> ESCAPE_SUCCESS: RETURNING_TO_MAP';
            gs.notify();
            gs.setState('map');
            return;
        }

        gs.notify();
        gs.setState('enemy');
        return;
    }

    let strategy;
    switch (type) {
    case 'attack': strategy = new AttackAction(); break;
    case 'scan': strategy = new ScanAction(); break;
    case 'skill': strategy = new CSkillAction(); break;
    case 'zio_skill': strategy = new ZioSkillAction(); break;
    case 'tarukaja': strategy = new TarukajaAction(); break;
    case 'rakukaja': strategy = new RakukajaAction(); break;
    case 'sukukaja': strategy = new SukukajaAction(); break;
    case 'dekaja': strategy = new DekajaAction(); break;
    case 'heal': strategy = new HealAction(); break;
    case 'guard': strategy = new GuardAction(); break;
    default: return;
    }

    const prevEnemyHp = gs.enemy ? gs.enemy.hp : 0;
    const cmd = new BattleCommand(strategy, gs.player, gs.enemy, gs, ctx);
    const result = cmd.execute();
    gs.commandHistory.push(cmd);

    if (type === 'tarukaja' || type === 'rakukaja' || type === 'sukukaja' || type === 'dekaja') {
        if (typeof cancelBuffMenu === 'function') cancelBuffMenu();
    }

    const dmgDone = gs.enemy ? Math.max(0, prevEnemyHp - gs.enemy.hp) : 0;

    if (gs.enemy && dmgDone > 0) {
        gs.enemy.hp = Math.max(0, gs.enemy.hp);
    }

    maybePrepareEnemyClone();
    if (handleEnemyDefeatIfNeeded()) return;

    if (gs.notifyMessage) {
        const txt = document.getElementById('turn-text');
        if (txt) txt.textContent = gs.notifyMessage;
    }
    gs.notify();

    if (dmgDone > 0) {
        flashBattlePanel('player-hit');
        if (typeof window.mediator !== 'undefined') {
            setTimeout(() => {
                window.mediator.broadcast('PLAYER_ATTACK_SUCCESS', { msg: `> HIT: ${dmgDone} DAMAGE` });
            }, 30);
        }
    }

    if (gs.ally && typeof gs.ally.act === 'function' && gs.enemy && gs.enemy.hp > 0) {
        executeActiveAllyAction();
        maybePrepareEnemyClone();
        if (handleEnemyDefeatIfNeeded()) return;
    }

    if (result && result.isWeak && !gs.alreadyGotOneMore) {
        gs.alreadyGotOneMore = true;
        window.mediator.broadcast('ONE_MORE');
        return;
    }

    gs.alreadyGotOneMore = false;
    gs.setState('enemy');
}

function enemyTurn() {
    if (gs.phase !== 'enemy') return;

    if (typeof StatusDecoratorManager !== 'undefined') {
        StatusDecoratorManager.onTurnStart(gs.enemy, gs);
        if (gs.enemy && gs.enemy.hp <= 0) {
            if (handleEnemyDefeatIfNeeded()) return;
            return;
        }

        if (!StatusDecoratorManager.canAct(gs.enemy, gs)) {
            gs.setState('player');
            return;
        }
    }

    if (gs.enemySkipNextTurn) {
        gs.enemySkipNextTurn = false;
        gs.preemptiveStrike = false;
        if (typeof log === 'function') {
            log('system', 'PREEMPTIVE_BONUS: ENEMY_ACTION_SKIPPED');
        }
        gs.notifyMessage = '> PREEMPTIVE_BONUS: ENEMY_ACTION_SKIPPED';
        gs.notify();
        setTimeout(() => {
            gs.setState('player');
            gs.guardActive = false;
            gs.alreadyGotOneMore = false;
            const txt = document.getElementById('turn-text');
            if (txt) txt.textContent = '> SELECT NEXT COMMAND';
        }, 500);
        return;
    }

    if (gs.enemy && gs.enemy.canClone && gs.enemy.hp < (gs.enemy.mhp / 2) && Math.random() < 0.35) {
        const malwareClone = (typeof gs.enemy.clone === 'function') ? gs.enemy.clone() : null;

        if (malwareClone) {
            malwareClone.hp = Math.floor(gs.enemy.hp / 2);
            gs.enemy.hp = Math.floor(gs.enemy.hp / 2);
            malwareClone.name = `${gs.enemy.name}_[CLONE.sys]`;

            if (Array.isArray(gs.enemies)) {
                gs.enemies.push(malwareClone);
            } else {
                gs.spawnedClone = malwareClone;
            }

            window.mediator.broadcast('REPLICATION_ALERT', { name: gs.enemy.name });
            log('system', `▶ ${gs.enemy.name} replicated into ${malwareClone.name}`);
            gs.notify();

            setTimeout(() => {
                gs.setState('player');
            }, 1500);
            return;
        }
    }

    const prevHp = gs.player.hp;
    ctx.execute(gs.enemy.aiStrategy, gs.enemy, gs.player, gs);
    let dmg = Math.max(0, prevHp - gs.player.hp);
    if (gs.playerBuffs && (gs.playerBuffs.rakukaja || 0) > 0) {
        dmg = Math.floor(dmg * 0.75);
        gs.player.hp = Math.max(0, prevHp - dmg);
        if (typeof log === 'function') {
            log('system', 'FIREWALL_PROTOCOL: DAMAGE_REDUCED');
        }
        gs.playerBuffs.rakukaja = Math.max(0, gs.playerBuffs.rakukaja - 1);
    }
    if (gs.guardActive) {
        const guardMultiplier = gs.player && gs.player.hardware instanceof NullModule ? 0.35 : 0.5;
        dmg = Math.floor(dmg * guardMultiplier);
        gs.player.hp = Math.max(0, prevHp - dmg);
    }

    if (gs.player.hp <= 0) {
        if (hasSaveSnapshot()) {
            if (typeof log === 'function') log('system', 'RESTORE_AVAILABLE: LOADING_LAST_SNAPSHOT');
            restoreLastSave();
            return;
        }
        gs.setState('lose');
        endBattleScene('CRITICAL ERROR: HOST SYSTEM COMPROMISED', () => {
            resetGameRun('GAME_OVER_NO_SAVE');
        });
        return;
    }

    if (gs.notifyMessage) {
        const txt = document.getElementById('turn-text');
        if (txt) txt.textContent = '> ENEMY ACTION: ' + gs.enemy.name + ' counters!';
    }
    gs.notify();
    if (dmg > 0) {
        flashBattlePanel('enemy-hit');
    }
    window.mediator.broadcast('DAMAGE_TAKEN', { dmg: dmg });

    setTimeout(() => {
        if (gs.enemyAmbush) {
            gs.enemyAmbush = false;
        }
        gs.setState('player');
        gs.guardActive = false;
        gs.alreadyGotOneMore = false;
        const txt = document.getElementById('turn-text');
        if (txt) txt.textContent = '> SELECT NEXT COMMAND';
    }, 1200);
}

function doEnemy() {
    enemyTurn();
}

function endBattleScene(message, onComplete) {
    const txt = document.getElementById('turn-text');
    if (txt) txt.textContent = '> ' + message;
    setTimeout(() => {
        if (typeof onComplete === 'function') {
            onComplete();
            return;
        }
        gs.setState('map');
    }, 1200);
}

function triggerBattleEndScreen(isVictory) {
    let mythEndScreen = document.getElementById('myth-pure-end-screen');
    if (mythEndScreen) mythEndScreen.remove();
    const isBossVictory = Boolean(isVictory && gs && gs.enemy && gs.enemy.boss);
    const isFinalBossVictory = Boolean(isBossVictory && typeof MAP !== 'undefined' && MAP.currentFloor === 15);

    if (isBossVictory && typeof MAP !== 'undefined' && MAP.defeatedBossFloors) {
        MAP.defeatedBossFloors.add(MAP.currentFloor);
    }
    if (isFinalBossVictory && gs && gs.compendium instanceof Map && typeof log === 'function') {
        log('system', `COMPENDIUM_COMPLETE_CHECK: ${gs.compendium.size} ENTRIES RECORDED`);
    }

    if (isVictory && gs && gs.player && !gs.rewardApplied && !gs.negotiationResolved) {
        const hpGain = gs.enemy && gs.enemy.boss ? 15 : 10;
        const spGain = gs.enemy && gs.enemy.boss ? 12 : 8;
        const creditGain = gs.enemy && gs.enemy.boss ? 25 : 8;

        gs.rewardApplied = true;
        gs.player.hp = Math.min(gs.player.mhp, gs.player.hp + hpGain);
        gs.player.sp = Math.min(gs.player.msp, gs.player.sp + spGain);
        gs.credits = (gs.credits || 0) + creditGain;

        if (typeof log === 'function') {
            log('heal', `POST_BATTLE_RECOVERY: +${hpGain} HP / +${spGain} SP`);
            log('system', `CACHE_CREDITS_ACQUIRED: +${creditGain}`);
        }

        if (typeof gs.notify === 'function') {
            gs.notify();
        }
    }

    if (isVictory && gs && gs.ally && !gs.allyWinBonusApplied) {
        gs.allyWinBonusApplied = true;
        gs.ally.sync = Math.min(100, (typeof gs.ally.sync === 'number' ? gs.ally.sync : 50) + 3);
        if (typeof log === 'function') {
            log('system', `ALLY_SYNC_WIN_BONUS: ${gs.ally.name} +3`);
        }
        if (typeof gs.notify === 'function') {
            gs.notify();
        }
    }

    if (isVictory && gs && gs.enemy && !gs.dropApplied && !gs.negotiationResolved && typeof DropFactory !== 'undefined') {
        gs.dropApplied = true;
        const drop = DropFactory.create(gs.enemy);
        if (drop && typeof drop.apply === 'function') {
            drop.apply(gs);
            if (typeof log === 'function') {
                log('system', `DROP_ACQUIRED: ${drop.label}`);
            }
            if (typeof gs.notify === 'function') {
                gs.notify();
            }
        } else if (typeof gs.notify === 'function') {
            gs.notify();
        }
    }

    const currentThemeColor = document.documentElement.style.getPropertyValue('--theme-color') || "#00ff00";
    const finalColor = isVictory ? currentThemeColor : "#ff0000";

    mythEndScreen = document.createElement('div');
    mythEndScreen.id = 'myth-pure-end-screen';
    mythEndScreen.style.position = "fixed";
    mythEndScreen.style.top = "0";
    mythEndScreen.style.left = "0";
    mythEndScreen.style.width = "100vw";
    mythEndScreen.style.height = "100vh";
    mythEndScreen.style.backgroundColor = "rgba(6, 6, 12, 0.98)"; 
    mythEndScreen.style.display = "flex";
    mythEndScreen.style.flexDirection = "column";
    mythEndScreen.style.justifyContent = "center";
    mythEndScreen.style.alignItems = "center";
    mythEndScreen.style.zIndex = "999999"; 
    mythEndScreen.style.fontFamily = "'Courier New', monospace";
    mythEndScreen.style.color = finalColor;

    let finalEndingTitle = '';
    let finalEndingSubtitle = '';
    if (isFinalBossVictory) {
        const route = getAlignmentRoute();
        if (route === 'ORDER') {
            finalEndingTitle = 'ORDER ENDING';
            finalEndingSubtitle = 'SYSTEM_RESTORED: MAINFRAME SECURED';
        } else if (route === 'CHAOS') {
            finalEndingTitle = 'CHAOS ENDING';
            finalEndingSubtitle = 'DAEMON_NETWORK_RELEASED: CONTROL BROKEN';
        } else {
            finalEndingTitle = 'NULL ENDING';
            finalEndingSubtitle = 'BALANCE_REACHED: MYTH.EXE STABILIZED';
        }
    }

    const title = isFinalBossVictory
        ? finalEndingTitle
        : (isVictory ? `▲ TARTARUS_FLOOR_${gs.floor || 1}_CLEAR.EXE ▲` : "▼ SYSTEM_FATAL_FAILURE.SYS ▼");
    const rewards = isFinalBossVictory
        ? '+999xp Root Cache\nMainframe Status: Liberated'
        : (isVictory ? `+50xp Cached Data\nTartarus Progress: ${gs.floor || 1}/15` : "Core Status: Terminated");
    const message = isFinalBossVictory
        ? finalEndingSubtitle
        : (isVictory ? 'Hostile threat successfully purged. Access to next memory sector granted.' : 'Your sector connection has been severed.');

    mythEndScreen.innerHTML = `
        <div id="myth-end-card" style="text-align: center; padding: 30px; background: #000; border-radius: 4px; max-width: 450px; width: 85%;">
            <h1 id="myth-end-title" style="margin-top: 0; font-size: 1.3rem;">${title}</h1>
            <p style="color: #ffffff; font-size: 0.9rem; opacity: 0.85; margin: 15px 0; line-height: 1.4;">
                ${message}
            </p>
            <pre id="myth-end-rewards" style="border: 1px dashed #ffffff; padding: 12px; color: #ffffff; background: rgba(15, 15, 25, 0.6); font-size: 0.85rem; text-align: left; margin: 20px 0; white-space: pre-wrap;">${rewards}</pre>
            <button id="myth-close-btn" style="background: #000; border: 1px solid #ffffff; padding: 10px 25px; cursor: pointer; font-family: inherit; font-weight: bold; text-transform: uppercase; transition: all 0.2s;">
                [ Proceed into Mainframe ]
            </button>
        </div>
    `;

    document.body.appendChild(mythEndScreen);
    const endCard = document.getElementById('myth-end-card');
    const endTitle = document.getElementById('myth-end-title');
    const endRewards = document.getElementById('myth-end-rewards');
    const closeBtn = document.getElementById('myth-close-btn');
    if (endCard) {
        endCard.style.border = `1px solid ${finalColor}`;
        endCard.style.boxShadow = `0 0 20px ${finalColor}`;
    }
    if (endTitle) endTitle.style.textShadow = `0 0 10px ${finalColor}`;
    if (endRewards) endRewards.style.borderColor = finalColor;
    if (closeBtn) {
        closeBtn.style.color = finalColor;
        closeBtn.style.borderColor = finalColor;
        closeBtn.style.boxShadow = `0 0 5px ${finalColor}`;
    }

    document.getElementById('myth-close-btn').addEventListener('click', () => {
        mythEndScreen.remove();

        // Skry stary VICTORY/DEFEATED overlay, aby nezostal v dalsom battle
        const overlay = document.getElementById('overlay');
        if (overlay) {
            overlay.classList.remove('show');
        }

        document.querySelectorAll('.cmd-btn').forEach(btn => { 
            if (btn) btn.disabled = false; 
        });

        if (isFinalBossVictory) {
            resetGameAfterFinalBoss();
            return;
        }

        if (typeof gs !== 'undefined' && typeof gs.setState === 'function') {
            gs.setState('map');
        }
    });
}

function toggleHardwareMenu() {
    if (gs.phase !== 'player') return;
    document.getElementById('main-battle-menu').style.display = 'none';
    const buffMenu = document.getElementById('buff-options');
    if (buffMenu) buffMenu.style.display = 'none';
    document.getElementById('hardware-options').style.display = 'block';
    document.getElementById('turn-text').textContent = '> MIGRATION_MODE: SELECT DESTINATION HARDWARE RIG';
}

function cancelHardwareMenu() {
    document.getElementById('hardware-options').style.display = 'none';
    document.getElementById('main-battle-menu').style.display = 'block';
    gs.notify();
    document.getElementById('turn-text').textContent = '> SELECT NEXT COMMAND';
}

function toggleBuffMenu() {
    if (gs.phase !== 'player') return;
    const mainMenu = document.getElementById('main-battle-menu');
    const buffMenu = document.getElementById('buff-options');
    const hardwareMenu = document.getElementById('hardware-options');

    if (mainMenu) mainMenu.style.display = 'none';
    if (hardwareMenu) hardwareMenu.style.display = 'none';
    if (buffMenu) buffMenu.style.display = 'block';
}

function cancelBuffMenu() {
    const mainMenu = document.getElementById('main-battle-menu');
    const buffMenu = document.getElementById('buff-options');

    if (buffMenu) buffMenu.style.display = 'none';
    if (mainMenu) mainMenu.style.display = 'block';
}

function selectHardware(type) {
    if (type === 'thermal') {
        gs.player.switchHardware(new ThermalRig());
    } else if (type === 'tesla') {
        gs.player.switchHardware(new TeslaCore());
    } else if (type === 'patch') {
        gs.player.switchHardware(new PatchModule());
    } else if (type === 'nullcore') {
        gs.player.switchHardware(new NullModule());
    }

    if (typeof log === 'function') {
        const hw = gs.player.hardware || {};
        log('system', `MODULE_LOADED: ${hw.name || 'UNKNOWN'} [${String(hw.weakness || 'UNKNOWN').toUpperCase()}]`);
    }

    window.mediator.broadcast('RIG_SWAP', { name: gs.player.hardware.name });
    document.getElementById('hardware-options').style.display = 'none';
    document.getElementById('main-battle-menu').style.display = 'block';
    gs.notify();
}

function undoLastAction() {
    if (!gs.commandHistory || gs.commandHistory.length === 0 || gs.phase !== 'player') return;
    const lastCmd = gs.commandHistory.pop();
    lastCmd.undo();
}

function hasSaveSnapshot() {
    return !!(window.saveCaretaker
        && typeof saveCaretaker.hasSave === 'function'
        && saveCaretaker.hasSave());
}

function resetGameRun(reason = 'SYSTEM_REBOOT') {
    if (typeof closeFusionTerminal === 'function') closeFusionTerminal();
    if (typeof closeShopTerminal === 'function') closeShopTerminal();
    if (typeof closeSaveTerminal === 'function') closeSaveTerminal();
    if (typeof closeHelpOverlay === 'function') closeHelpOverlay();

    const mythEndScreen = document.getElementById('myth-pure-end-screen');
    if (mythEndScreen) mythEndScreen.remove();
    const overlay = document.getElementById('overlay');
    if (overlay) overlay.classList.remove('show');

    gs.phase = 'map';
    gs.player = new Player();
    gs.enemy = null;
    gs.ally = null;
    gs.allies = [];
    gs.activeAllyIndex = 0;
    gs.credits = 0;
    gs.alignment = { order: 0, chaos: 0, null: 0 };
    gs.systemPhase = 0;
    gs.systemPhaseSteps = 0;
    gs.compendium = new Map();
    gs.playerBuffs = { tarukaja: 0, rakukaja: 0, sukukaja: 0 };
    gs.enemyBuffs = { tarukaja: 0, rakukaja: 0, sukukaja: 0 };
    gs.guardActive = false;
    gs.alreadyGotOneMore = false;
    gs.negotiationResolved = false;
    gs.rewardApplied = false;
    gs.allyWinBonusApplied = false;
    gs.dropApplied = false;
    gs.preemptiveStrike = false;
    gs.enemyAmbush = false;
    gs.enemySkipNextTurn = false;
    gs.encounterType = 'normal';
    gs.commandHistory = [];
    gs.spawnedClone = null;
    gs.floor = 1;

    if (window.saveCaretaker && typeof saveCaretaker.clear === 'function') {
        saveCaretaker.clear();
    } else if (window.saveCaretaker) {
        saveCaretaker.lastSave = null;
    }

    if (typeof MAP !== 'undefined') {
        MAP.currentFloor = 1;
        MAP.steps = 0;
        MAP.nextEncounter = 10 + Math.floor(Math.random() * 7);
        MAP.animationFrame = 0;
        MAP.defeatedBossFloors = new Set();
        if (typeof MAP.generateFloor === 'function') {
            MAP.generateFloor(20, 15);
        }
        if (MAP.canvas && MAP.grid && MAP.grid[0]) {
            MAP.canvas.width = MAP.grid[0].length * MAP.tileSize;
            MAP.canvas.height = MAP.grid.length * MAP.tileSize;
        }
        if (typeof MAP.updateFloorUI === 'function') MAP.updateFloorUI();
        if (typeof MAP.draw === 'function') MAP.draw();
    }

    if (typeof log === 'function') {
        if (reason === 'GAME_OVER_NO_SAVE') {
            log('system', 'GAME_OVER_RESET: NO_SAVE_SNAPSHOT_FOUND');
        }
        log('system', 'NEW_RUN_INITIALIZED: SYSTEM_REBOOT_COMPLETE');
    }

    if (typeof updateSaveStatus === 'function') updateSaveStatus();
    if (typeof gs.notify === 'function') gs.notify();
    gs.setState('map');
}

function resetGameAfterFinalBoss() {
    resetGameRun('FINAL_BOSS_CLEAR');
}

function updateTartarusTheme() {
    try {
        if (typeof gs === 'undefined') {
            document.body.setAttribute('data-theme', 'green');
            return;
        }
        const floor = (gs && typeof gs.floor === 'number' && !isNaN(gs.floor)) ? gs.floor : 1;

        if (floor >= 1 && floor <= 5) {
            document.body.setAttribute('data-theme', 'green');
        } else if (floor >= 6 && floor <= 10) {
            document.body.setAttribute('data-theme', 'blue');
        } else if (floor >= 11 && floor <= 14) {
            document.body.setAttribute('data-theme', 'red');
        } else if (floor >= 15) {
            document.body.setAttribute('data-theme', 'white');
        }
    } catch (e) {
        console.error("🚨 Theme trigger error:", e);
        document.body.setAttribute('data-theme', 'green');
    }
}

// Global hooks
var TartarusThemeContext = {
    execute: function() {
        updateTartarusTheme();
    }
};

window.updateTartarusTheme = updateTartarusTheme;
window.TartarusThemeContext = TartarusThemeContext;
window.log = log;
window.registerCompendiumEnemy = registerCompendiumEnemy;
window.addAlignment = addAlignment;
window.getAlignmentRoute = getAlignmentRoute;
window.showOverlay = showOverlay;
window.flashBattlePanel = flashBattlePanel;
window.switchAlly = switchAlly;
window.newBattle = newBattle;
window.startBattle = startBattle;
window.act = act;
window.doEnemy = doEnemy;
window.toggleHardwareMenu = toggleHardwareMenu;
window.cancelHardwareMenu = cancelHardwareMenu;
window.selectHardware = selectHardware;
window.undoLastAction = undoLastAction;
window.hasSaveSnapshot = hasSaveSnapshot;
window.resetGameAfterFinalBoss = resetGameAfterFinalBoss;
window.__debugForceDefeat = function () {
    if (!gs || !gs.player) return false;
    gs.player.hp = 0;
    if (typeof gs.notify === 'function') gs.notify();
    return true;
};
window.__debugHasSave = function () {
    return hasSaveSnapshot();
};
window.toggleBuffMenu = toggleBuffMenu;
window.cancelBuffMenu = cancelBuffMenu;

window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (typeof toggleHelpOverlay === 'function') {
            toggleHelpOverlay();
        }
    }
});

const enemyWindowHTML = `<div id="enemy-view-window" class="terminal-box"></div>`;
void enemyWindowHTML;

const eViewWin = document.getElementById('enemy-view-window');
if (eViewWin) {
    eViewWin.style.color = '';
    eViewWin.style.borderColor = '';
    eViewWin.style.boxShadow = '';
}

// INITIALIZATION RUNTIME FLOW
gs.floor = 1;
updateTartarusTheme();
gs.setState('map');
MAP.init();
updateSaveStatus();
