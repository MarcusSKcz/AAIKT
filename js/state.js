class HardwareState {
    constructor(name, maxSp, weakness, allowedSkills) {
        this.name = name;
        this.msp = maxSp;
        this.weakness = weakness;
        this.allowedSkills = allowedSkills;
    }
}

class ThermalRig extends HardwareState {
    constructor() {
        super('THERMAL_RIG_v1', 24, 'ICE', ['attack', 'skill', 'heal', 'guard']);
    }
}

class TeslaCore extends HardwareState {
    constructor() {
        super('TESLA_CORE_v2', 25, 'FIRE', ['attack', 'zio_skill', 'heal', 'guard']);
    }
}

class PatchModule extends HardwareState {
    constructor() {
        super('PATCH_MODULE_v3', 24, 'SUPPORT', ['attack', 'skill', 'heal', 'guard']);
    }
}

class NullModule extends HardwareState {
    constructor() {
        super('NULL_CORE_v0', 24, 'NULL', ['attack', 'skill', 'heal', 'guard']);
    }
}

class Player {
    constructor() {
        this.hp = 60;
        this.mhp = 60;
        this.atk = 10;
        this.hardware = new ThermalRig();
        this.sp = this.hardware.msp;
    }

    get msp() {
        return this.hardware.msp;
    }

    switchHardware(newHardware) {
        this.hardware = newHardware;
        this.sp = Math.min(this.sp, this.hardware.msp);
        if (typeof gs !== 'undefined') {
            gs.notifyMessage = `> SYSTEM: HARDWARE MUTATED TO [${this.hardware.name}]`;
            gs.notify();
        }
    }

    getAvailableSkills() {
        return this.hardware.allowedSkills;
    }

    get weakness() {
        return this.hardware.weakness;
    }
}

class GameState {
    constructor() {
        this.observers = [];
        this.phase = 'idle';
        this.guardActive = false;
        this.commandHistory = [];
        this.alreadyGotOneMore = false;
        this.player = new Player();
        this.enemy = null;
        this.ally = null;
        this.allies = [];
        this.activeAllyIndex = 0;
        this.negotiationResolved = false;
        this.playerBuffs = {
            tarukaja: 0,
            rakukaja: 0,
            sukukaja: 0
        };
        this.enemyBuffs = {
            tarukaja: 0,
            rakukaja: 0,
            sukukaja: 0
        };
        this.compendium = new Map();
        this.alignment = {
            order: 0,
            chaos: 0,
            null: 0
        };
        this.systemPhase = 0;
        this.systemPhaseSteps = 0;
        this.credits = 0;
    }

    attach(observer) {
        this.observers.push(observer);
    }

    notify() {
        this.observers.forEach(o => o.update(this));
    }

    setState(phase) {
        this.phase = phase;
        this.notify();
        if (phase === 'win')  showOverlay(true);
        if (phase === 'lose') showOverlay(false);
        if (phase === 'enemy') setTimeout(() => doEnemy(), 1000);
    }
}
