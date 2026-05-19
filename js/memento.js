class GameMemento {
    constructor(snapshot) {
        this.snapshot = snapshot;
        this.createdAt = new Date();
    }

    getSnapshot() {
        return this.snapshot;
    }
}

class GameCaretaker {
    constructor() {
        this.lastSave = null;
    }

    save(memento) {
        this.lastSave = memento;
    }

    load() {
        return this.lastSave;
    }

    hasSave() {
        return this.lastSave !== null;
    }

    clear() {
        this.lastSave = null;
    }
}

class GameMementoManager {
    static createSnapshot(gs, map) {
        return new GameMemento({
            player: JSON.parse(JSON.stringify(gs.player)),
            allies: [...(gs.allies || [])],
            activeAllyIndex: gs.activeAllyIndex || 0,
            ally: gs.ally || null,
            credits: gs.credits || 0,
            alignment: JSON.parse(JSON.stringify(gs.alignment || { order: 0, chaos: 0, null: 0 })),
            systemPhase: gs.systemPhase || 0,
            systemPhaseSteps: gs.systemPhaseSteps || 0,
            compendium: new Map(gs.compendium || []),
            map: map ? {
                currentFloor: map.currentFloor || 1,
                player: JSON.parse(JSON.stringify(map.player)),
                grid: JSON.parse(JSON.stringify(map.grid)),
                defeatedBossFloors: Array.from(map.defeatedBossFloors || []),
                allyPickups: Array.from(map.allyPickups || [])
            } : null
        });
    }

    static restoreSnapshot(gs, map, memento) {
        if (!memento) return false;
        const snapshot = memento.getSnapshot();

        // Restore Player as class instance so methods stay available.
        const restoredPlayer = new Player();
        const snapPlayer = snapshot.player || {};
        restoredPlayer.hp = Number(snapPlayer.hp) || restoredPlayer.hp;
        restoredPlayer.mhp = Number(snapPlayer.mhp) || restoredPlayer.mhp;
        restoredPlayer.atk = Number(snapPlayer.atk) || restoredPlayer.atk;
        const hwName = snapPlayer.hardware && snapPlayer.hardware.name;
        if (hwName === 'TESLA_CORE_v2') {
            restoredPlayer.hardware = new TeslaCore();
        } else if (hwName === 'PATCH_MODULE_v3') {
            restoredPlayer.hardware = new PatchModule();
        } else if (hwName === 'NULL_CORE_v0') {
            restoredPlayer.hardware = new NullModule();
        } else {
            restoredPlayer.hardware = new ThermalRig();
        }
        restoredPlayer.sp = Number(snapPlayer.sp);
        if (!Number.isFinite(restoredPlayer.sp)) {
            restoredPlayer.sp = restoredPlayer.hardware.msp;
        }
        restoredPlayer.sp = Math.max(0, Math.min(restoredPlayer.sp, restoredPlayer.hardware.msp));
        gs.player = restoredPlayer;

        gs.allies = [...(snapshot.allies || [])];
        gs.activeAllyIndex = snapshot.activeAllyIndex || 0;
        gs.ally = gs.allies[gs.activeAllyIndex] || snapshot.ally || null;
        gs.credits = snapshot.credits || 0;
        gs.alignment = JSON.parse(JSON.stringify(snapshot.alignment || { order: 0, chaos: 0, null: 0 }));
        gs.systemPhase = snapshot.systemPhase || 0;
        gs.systemPhaseSteps = snapshot.systemPhaseSteps || 0;
        gs.compendium = new Map(snapshot.compendium || []);
        gs.enemy = null;
        gs.commandHistory = [];
        gs.guardActive = false;
        gs.alreadyGotOneMore = false;
        gs.negotiationResolved = false;
        gs.rewardApplied = false;

        if (map && snapshot.map) {
            map.currentFloor = snapshot.map.currentFloor || 1;
            map.player = JSON.parse(JSON.stringify(snapshot.map.player));
            map.grid = JSON.parse(JSON.stringify(snapshot.map.grid));
            map.defeatedBossFloors = new Set(snapshot.map.defeatedBossFloors || []);
            map.allyPickups = new Map(snapshot.map.allyPickups || []);
            if (map.canvas && map.grid && map.grid.length > 0) {
                map.canvas.width = map.grid[0].length * map.tileSize;
                map.canvas.height = map.grid.length * map.tileSize;
            }
            gs.floor = map.currentFloor;
            if (typeof map.updateFloorUI === 'function') map.updateFloorUI();
            if (typeof map.draw === 'function') map.draw();
        }

        gs.phase = 'map';
        if (typeof gs.notify === 'function') {
            gs.notify();
        }

        return true;
    }
}

window.GameMemento = GameMemento;
window.GameCaretaker = GameCaretaker;
window.GameMementoManager = GameMementoManager;
window.saveCaretaker = new GameCaretaker();
