class BattleCommand {
    constructor(strategy, user, target, gs, ctx) {
        this.strategy = strategy;
        this.user = user;
        this.target = target;
        this.gs = gs;
        this.ctx = ctx;
        this.oldUserHp = user.hp;
        this.oldUserSp = user.sp;
        this.oldTargetHp = target.hp;
        this.oldTargetSp = target.sp;
        this.oldLog = '';
    }

    execute() {
        const turnText = document.getElementById('turn-text');
        this.oldLog = turnText ? turnText.textContent : '';
        return this.ctx.execute(this.strategy, this.user, this.target, this.gs);
    }

    undo() {
        this.user.hp = this.oldUserHp;
        this.user.sp = this.oldUserSp;
        this.target.hp = this.oldTargetHp;
        this.target.sp = this.oldTargetSp;
        const turnText = document.getElementById('turn-text');
        if (turnText) turnText.textContent = this.oldLog;
        this.gs.alreadyGotOneMore = false;
        this.gs.notify();
    }
}

class BuyHpCommand {
    execute(gs) {
        const cost = 10;
        if (!gs || gs.credits < cost) return false;
        gs.credits -= cost;
        gs.player.hp = Math.min(gs.player.mhp, gs.player.hp + 20);
        return true;
    }
}

class BuySpCommand {
    execute(gs) {
        const cost = 12;
        if (!gs || gs.credits < cost) return false;
        gs.credits -= cost;
        gs.player.sp = Math.min(gs.player.msp, gs.player.sp + 10);
        return true;
    }
}

class BuyFullRestoreCommand {
    execute(gs) {
        const cost = 30;
        if (!gs || gs.credits < cost) return false;
        gs.credits -= cost;
        gs.player.hp = gs.player.mhp;
        gs.player.sp = gs.player.msp;
        return true;
    }
}

class DataTrapCommand {
    execute(gs) {
        if (!gs || !gs.player) return false;
        gs.player.hp = Math.max(1, gs.player.hp - 8);
        if (typeof log === 'function') {
            log('system', 'DATA_TRAP_TRIGGERED: -8 HP');
        }
        if (typeof gs.notify === 'function') {
            gs.notify();
        }
        return true;
    }
}

class MemoryCacheCommand {
    execute(gs) {
        if (!gs || !gs.player) return false;
        gs.player.sp = Math.min(gs.player.msp, gs.player.sp + 8);
        if (typeof gs.credits === 'number') {
            gs.credits += 5;
        }
        if (typeof log === 'function') {
            log('system', 'MEMORY_CACHE_ACQUIRED: +8 SP / +5 CREDITS');
        }
        if (typeof gs.notify === 'function') {
            gs.notify();
        }
        return true;
    }
}

class GlitchEventCommand {
    execute(gs) {
        if (!gs || !gs.player) return false;

        const roll = Math.floor(Math.random() * 3);
        if (roll === 0) {
            if (typeof gs.credits === 'number') {
                gs.credits += 10;
            }
            if (typeof log === 'function') {
                log('system', 'GLITCH_EVENT: CACHE_SURGE +10 CREDITS');
            }
            if (typeof gs.notify === 'function') gs.notify();
            return { startedBattle: false };
        }

        if (roll === 1) {
            gs.player.hp = Math.max(1, gs.player.hp - 5);
            if (typeof log === 'function') {
                log('system', 'GLITCH_EVENT: FEEDBACK_SPIKE -5 HP');
            }
            if (typeof gs.notify === 'function') gs.notify();
            return { startedBattle: false };
        }

        if (typeof log === 'function') {
            log('system', 'GLITCH_EVENT: HOSTILE_THREAD_DETECTED');
        }
        if (typeof gs.notify === 'function') gs.notify();
        if (typeof startBattle === 'function') {
            startBattle();
            return { startedBattle: true };
        }
        return { startedBattle: false };
    }
}
