class AttackStrategy {
    execute(user, target, gs) {
        return { dmg: 0, isWeak: false };
    }

    exec(enemy) {
        return this.execute(enemy, null, null);
    }
}

function normalizeWeaknessValue(value) {
    const normalized = String(value || '').trim().toLowerCase();
    if (normalized === 'elec' || normalized === 'electric' || normalized === 'zio') return 'electric';
    if (normalized === 'fire' || normalized === 'agi') return 'fire';
    return normalized || 'none';
}

function getPlayerBuffTurns(gs, buffKey) {
    if (!gs || !gs.playerBuffs) return 0;
    const turns = Number(gs.playerBuffs[buffKey]) || 0;
    return turns > 0 ? turns : 0;
}

function consumePlayerBuffTurn(gs, buffKey) {
    if (!gs || !gs.playerBuffs) return;
    if ((gs.playerBuffs[buffKey] || 0) > 0) {
        gs.playerBuffs[buffKey] = Math.max(0, gs.playerBuffs[buffKey] - 1);
    }
}

function applyWeaknessExploit(user, target, gs, dmg, elementName) {
    const enemyWeakness = normalizeWeaknessValue(target?.weakness || target?.weak || 'none');
    if (enemyWeakness !== elementName) {
        return { dmg, exploited: false };
    }

    const bonusDmg = 6;
    const spRecover = 3;
    const boostedDmg = dmg + bonusDmg;
    const nextSp = Math.min(user.msp, user.sp + spRecover);
    user.sp = nextSp;

    if (typeof log === 'function') {
        log('player', `WEAKNESS_EXPLOITED: ${elementName.toUpperCase()}`);
    }
    if (typeof flashBattlePanel === 'function') {
        flashBattlePanel('player-hit');
    }
    if (typeof gs?.notify === 'function') {
        gs.notify();
    }

    return { dmg: boostedDmg, exploited: true };
}

class AttackAction extends AttackStrategy {
    execute(user, target, gs) {
        let dmg = Number.isFinite(user.atk) ? user.atk : 0;
        const overclockTurns = getPlayerBuffTurns(gs, 'tarukaja');
        if (overclockTurns > 0) {
            dmg = Math.floor(dmg * 1.25);
            if (typeof log === 'function') {
                log('system', 'OVERCLOCK_BOOST: DAMAGE_OUTPUT_UP');
            }
        }
        const isCrit = Math.random() < 0.15;
        if (isCrit) dmg = Math.floor(dmg * 1.5);
        target.hp = Math.max(0, target.hp - dmg);
        consumePlayerBuffTurn(gs, 'tarukaja');
        if (gs) {
            gs.notifyMessage = isCrit
                ? `> CRITICAL HIT! EXECUTE_ATTACK.BIN -> ${dmg} DMG.`
                : `> EXECUTE_ATTACK.BIN -> ${dmg} DMG.`;
        }
        return { dmg, isWeak: isCrit };
    }
}

class CSkillAction extends AttackStrategy {
    constructor() {
        super();
        this.element = 'FIRE';
        this.cost = 5;
    }

    execute(user, target, gs) {
        if (user.sp < this.cost) {
            if (gs) gs.notifyMessage = '> ERROR: INSUFFICIENT SP_MEMORY!';
            return { dmg: 0, isWeak: false };
        }

        user.sp -= this.cost;
        const atk = Number.isFinite(user.atk) ? user.atk : 0;
        let dmg = Math.floor(atk * 1.5);
        const overclockTurns = getPlayerBuffTurns(gs, 'tarukaja');
        if (overclockTurns > 0) {
            dmg = Math.floor(dmg * 1.25);
            if (typeof log === 'function') {
                log('system', 'OVERCLOCK_BOOST: DAMAGE_OUTPUT_UP');
            }
        }
        let isWeak = false;

        const enemyWeakness = normalizeWeaknessValue(target?.weakness || target?.weak || 'none');
        if (enemyWeakness === 'fire') {
            dmg = Math.floor(dmg * 1.5);
            isWeak = true;
        }

        const exploit = applyWeaknessExploit(user, target, gs, dmg, 'fire');
        dmg = exploit.dmg;
        if (exploit.exploited) isWeak = true;

        target.hp = Math.max(0, target.hp - dmg);
        consumePlayerBuffTurn(gs, 'tarukaja');
        const statusChance = target && target.boss ? 0.10 : 0.20;
        if (Math.random() < statusChance && typeof StatusDecoratorManager !== 'undefined') {
            StatusDecoratorManager.add(target, new CorruptedDecorator(3));
        }
        if (gs) {
            gs.notifyMessage = isWeak
                ? `> INJECT_AGI.SH -> ${dmg} DMG! [WEAKNESS DETECTED]`
                : `> INJECT_AGI.SH -> ${dmg} DMG.`;
        }
        return { dmg, isWeak };
    }
}

class ZioSkillAction extends AttackStrategy {
    constructor() {
        super();
        this.element = 'ELEC';
        this.cost = 5;
    }

    execute(user, target, gs) {
        if (user.sp < this.cost) {
            if (gs) gs.notifyMessage = '> ERROR: INSUFFICIENT SP_MEMORY!';
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        const atk = Number.isFinite(user.atk) ? user.atk : 0;
        let dmg = Math.floor(atk * 1.5);
        const overclockTurns = getPlayerBuffTurns(gs, 'tarukaja');
        if (overclockTurns > 0) {
            dmg = Math.floor(dmg * 1.25);
            if (typeof log === 'function') {
                log('system', 'OVERCLOCK_BOOST: DAMAGE_OUTPUT_UP');
            }
        }
        let isWeak = false;
        const enemyWeakness = normalizeWeaknessValue(target?.weakness || target?.weak || 'none');
        if (enemyWeakness === 'electric') {
            dmg = Math.floor(dmg * 1.5);
            isWeak = true;
        }

        const exploit = applyWeaknessExploit(user, target, gs, dmg, 'electric');
        dmg = exploit.dmg;
        if (exploit.exploited) isWeak = true;
        target.hp = Math.max(0, target.hp - dmg);
        consumePlayerBuffTurn(gs, 'tarukaja');
        const statusChance = target && target.boss ? 0.10 : 0.20;
        if (Math.random() < statusChance && typeof StatusDecoratorManager !== 'undefined') {
            StatusDecoratorManager.add(target, new LaggedDecorator(2));
        }
        if (gs) {
            gs.notifyMessage = isWeak
                ? `> INJECT_ELECTRO_ZIO.SH -> ${dmg} DMG! [WEAKNESS DETECTED]`
                : `> INJECT_ELECTRO_ZIO.SH -> ${dmg} DMG.`;
        }
        return { dmg, isWeak };
    }
}

class HealAction extends AttackStrategy {
    constructor() {
        super();
        this.cost = 5;
    }

    execute(user, target, gs) {
        if (user.sp < this.cost) {
            if (gs) gs.notifyMessage = '> ERROR: INSUFFICIENT SP_MEMORY!';
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        let healAmount = 18;
        if (user && user.hardware instanceof PatchModule) {
            healAmount += 5;
            if (typeof log === 'function') {
                log('system', 'PATCH_MODULE_BONUS: +5 HP');
            }
        }
        user.hp = Math.min(user.mhp, user.hp + healAmount);
        if (gs) gs.notifyMessage = `> RUN_DIA_REPAIR.PATCH -> +${healAmount} HP SHIELD.`;
        return { dmg: 0, isWeak: false };
    }
}

class GuardAction extends AttackStrategy {
    execute(user, target, gs) {
        gs.guardActive = true;
        if (user && user.hardware instanceof NullModule && typeof log === 'function') {
            log('system', 'NULL_CORE_STABILIZED: GUARD_PROTOCOL_BOOSTED');
        }
        gs.notifyMessage = '> DEPLOY_FIREWALL.SYS -> DEFENSE MAXIMUM.';
        return { dmg: 0, isWeak: false };
    }
}

class ScanAction extends AttackStrategy {
    execute(user, target, gs) {
        if (!gs || !gs.enemy) {
            return { dmg: 0, isWeak: false };
        }

        gs.enemy.scanned = true;
        const weakness = normalizeWeaknessValue(gs.enemy.weakness || gs.enemy.weak || 'none').toUpperCase();
        const enemyType = String(gs.enemy.type || 'UNKNOWN').toUpperCase();
        if (typeof log === 'function') {
            log('system', `SCAN_COMPLETE: ${gs.enemy.name} [${enemyType}] WEAKNESS: ${weakness}`);
        }
        if (typeof registerCompendiumEnemy === 'function') {
            registerCompendiumEnemy(gs.enemy, 'SCAN');
        }
        if (!gs.enemy.alignmentScanCounted && typeof addAlignment === 'function') {
            addAlignment('null', 1);
            gs.enemy.alignmentScanCounted = true;
        }
        if (typeof gs.notify === 'function') {
            gs.notify();
        }
        gs.notifyMessage = `> SCAN_COMPLETE: TARGET ${gs.enemy.name} // WEAKNESS: ${weakness}`;
        return { dmg: 0, isWeak: false };
    }
}

class EscapeAction extends AttackStrategy {
    execute(user, target, gs) {
        if (!gs || !gs.enemy) {
            return { escaped: false, dmg: 0, isWeak: false };
        }

        if (gs.enemy.boss) {
            if (typeof log === 'function') {
                log('system', 'ESCAPE_DENIED: BOSS_PROCESS_LOCKED');
            }
            gs.notifyMessage = '> ESCAPE_DENIED: BOSS_PROCESS_LOCKED';
            if (typeof gs.notify === 'function') gs.notify();
            return { escaped: false, dmg: 0, isWeak: false };
        }

        let chance = 0.55;
        const phase = gs && typeof gs.systemPhase === 'number' ? gs.systemPhase : 0;
        const enemyLagged = Array.isArray(gs.enemy.statusDecorators)
            && gs.enemy.statusDecorators.some(s => s && s.name === 'LAGGED');
        if (getPlayerBuffTurns(gs, 'sukukaja') > 0) {
            chance += 0.15;
            if (typeof log === 'function') {
                log('system', 'LOW_LATENCY_PROTOCOL: ESCAPE_CHANCE_UP');
            }
        }
        if (enemyLagged) chance += 0.15;
        if (phase === 7 || phase === 8) chance -= 0.10;
        if (chance < 0.10) chance = 0.10;
        if (chance > 0.85) chance = 0.85;
        consumePlayerBuffTurn(gs, 'sukukaja');

        const success = Math.random() < chance;
        if (success) {
            if (typeof log === 'function') {
                log('system', 'ESCAPE_SUCCESS: RETURNING_TO_MAP');
            }
            gs.notifyMessage = '> ESCAPE_SUCCESS: RETURNING_TO_MAP';
            if (typeof gs.notify === 'function') gs.notify();
            return { escaped: true, dmg: 0, isWeak: false };
        }

        if (typeof log === 'function') {
            log('system', 'ESCAPE_FAILED: ENEMY_INTERCEPTED');
        }
        gs.notifyMessage = '> ESCAPE_FAILED: ENEMY_INTERCEPTED';
        if (typeof gs.notify === 'function') gs.notify();
        return { escaped: false, dmg: 0, isWeak: false };
    }
}

class TarukajaAction extends AttackStrategy {
    constructor() {
        super();
        this.cost = 4;
    }

    execute(user, target, gs) {
        if (!gs || !gs.playerBuffs) return { dmg: 0, isWeak: false };
        if (user.sp < this.cost) {
            if (typeof log === 'function') log('system', 'INSUFFICIENT_SP_MEMORY');
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        gs.playerBuffs.tarukaja = 3;
        if (typeof log === 'function') {
            log('system', 'OVERCLOCK_PROTOCOL_ACTIVE: DAMAGE_OUTPUT_UP');
        }
        if (typeof gs.notify === 'function') gs.notify();
        return { dmg: 0, isWeak: false };
    }
}

class RakukajaAction extends AttackStrategy {
    constructor() {
        super();
        this.cost = 4;
    }

    execute(user, target, gs) {
        if (!gs || !gs.playerBuffs) return { dmg: 0, isWeak: false };
        if (user.sp < this.cost) {
            if (typeof log === 'function') log('system', 'INSUFFICIENT_SP_MEMORY');
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        gs.playerBuffs.rakukaja = 3;
        if (typeof log === 'function') {
            log('system', 'FIREWALL_PROTOCOL_ACTIVE: INCOMING_DAMAGE_REDUCED');
        }
        if (typeof gs.notify === 'function') gs.notify();
        return { dmg: 0, isWeak: false };
    }
}

class SukukajaAction extends AttackStrategy {
    constructor() {
        super();
        this.cost = 3;
    }

    execute(user, target, gs) {
        if (!gs || !gs.playerBuffs) return { dmg: 0, isWeak: false };
        if (user.sp < this.cost) {
            if (typeof log === 'function') log('system', 'INSUFFICIENT_SP_MEMORY');
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        gs.playerBuffs.sukukaja = 3;
        if (typeof log === 'function') {
            log('system', 'LOW_LATENCY_PROTOCOL_ACTIVE: ESCAPE_VECTOR_OPTIMIZED');
        }
        if (typeof gs.notify === 'function') gs.notify();
        return { dmg: 0, isWeak: false };
    }
}

class DekajaAction extends AttackStrategy {
    constructor() {
        super();
        this.cost = 3;
    }

    execute(user, target, gs) {
        if (!gs) return { dmg: 0, isWeak: false };
        if (user.sp < this.cost) {
            if (typeof log === 'function') log('system', 'INSUFFICIENT_SP_MEMORY');
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        const enemyBuffs = gs.enemyBuffs || {};
        const hasHostileBuffs = (enemyBuffs.tarukaja || 0) > 0 || (enemyBuffs.rakukaja || 0) > 0 || (enemyBuffs.sukukaja || 0) > 0;
        if (hasHostileBuffs) {
            gs.enemyBuffs.tarukaja = 0;
            gs.enemyBuffs.rakukaja = 0;
            gs.enemyBuffs.sukukaja = 0;
            if (typeof log === 'function') {
                log('system', 'PURGE_PROTOCOL_EXECUTED: HOSTILE_BUFFS_REMOVED');
            }
        } else if (typeof log === 'function') {
            log('system', 'PURGE_PROTOCOL_EXECUTED: NO_HOSTILE_BUFFS_FOUND');
        }
        if (typeof gs.notify === 'function') gs.notify();
        return { dmg: 0, isWeak: false };
    }
}

class AggressiveStrategy {
    execute(user, target, gs) {
        const dmg = user.atk + Math.floor(Math.random() * 7);
        target.hp = Math.max(0, target.hp - dmg);
        if (gs) gs.notifyMessage = `> ENEMY ACTION: ${user.name} -> ${dmg} DMG.`;
        return { dmg, isWeak: false };
    }
}

class SpellcasterStrategy {
    execute(user, target, gs) {
        const dmg = user.atk + Math.floor(Math.random() * 12);
        target.hp = Math.max(0, target.hp - dmg);
        if (gs) gs.notifyMessage = `> ENEMY ACTION: ${user.name} -> ${dmg} DMG.`;
        return { dmg, isWeak: false };
    }
}

class BerserkerStrategy {
    execute(user, target, gs) {
        const dmg = Math.floor((user.atk + Math.floor(Math.random() * 5)) * 1.2);
        target.hp = Math.max(0, target.hp - dmg);
        if (gs) gs.notifyMessage = `> ENEMY ACTION: ${user.name} -> ${dmg} DMG.`;
        return { dmg, isWeak: false };
    }
}

class BattleContext {
    execute(strategyOrType, user, target, gs) {
        if (typeof strategyOrType === 'string') {
            const map = {
                attack: new AttackAction(),
                skill: new CSkillAction(),
                zio_skill: new ZioSkillAction(),
                scan: new ScanAction(),
                escape: new EscapeAction(),
                tarukaja: new TarukajaAction(),
                rakukaja: new RakukajaAction(),
                sukukaja: new SukukajaAction(),
                dekaja: new DekajaAction(),
                heal: new HealAction(),
                guard: new GuardAction(),
            };
            const strategy = map[strategyOrType];
            if (!strategy) {
                if (typeof log === 'function') {
                    log('system', `UNKNOWN_ACTION: ${strategyOrType}`);
                }
                return { dmg: 0, isWeak: false };
            }
            return strategy.execute(user, target, gs);
        }
        return strategyOrType.execute(user, target, gs);
    }
}

class AllyStrategy {
    execute(gs) {
        throw new Error('AllyStrategy.execute() must be implemented');
    }
}

class AllyAttackStrategy extends AllyStrategy {
    execute(gs) {
        if (!gs.enemy || gs.enemy.hp <= 0) return;

        const dmg = 5;
        gs.enemy.hp = Math.max(0, gs.enemy.hp - dmg);

        if (typeof log === 'function') {
            log('player', `ALLY_PROCESS dealt ${dmg} bonus DMG.`);
        }

        if (typeof flashBattlePanel === 'function') {
            flashBattlePanel('player-hit');
        }
    }
}

class AllyHealStrategy extends AllyStrategy {
    execute(gs) {
        if (!gs.player || gs.player.hp >= gs.player.mhp) return;

        const heal = 6;
        gs.player.hp = Math.min(gs.player.mhp, gs.player.hp + heal);

        if (typeof log === 'function') {
            log('heal', `PATCH_SPRITE restored ${heal} HP.`);
        }
    }
}

class AllyGuardStrategy extends AllyStrategy {
    execute(gs) {
        gs.guardActive = true;

        if (typeof log === 'function') {
            log('system', 'FIREWALL_DAEMON reinforced your guard.');
        }
    }
}
