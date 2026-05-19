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

function applyWeaknessExploit(user, target, gs, dmg, elementName) {
    const enemyWeakness = normalizeWeaknessValue(target?.weakness || target?.weak || 'none');
    if (enemyWeakness !== elementName) {
        return { dmg, exploited: false };
    }

    const bonusDmg = 5;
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
        const isCrit = Math.random() < 0.15;
        if (isCrit) dmg = Math.floor(dmg * 1.5);
        target.hp = Math.max(0, target.hp - dmg);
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
        this.cost = 6;
    }

    execute(user, target, gs) {
        if (user.sp < this.cost) {
            if (gs) gs.notifyMessage = '> ERROR: INSUFFICIENT SP_MEMORY!';
            return { dmg: 0, isWeak: false };
        }

        user.sp -= this.cost;
        const atk = Number.isFinite(user.atk) ? user.atk : 0;
        let dmg = Math.floor(atk * 1.6);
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
        if (Math.random() < 0.25 && typeof StatusDecoratorManager !== 'undefined') {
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
        this.cost = 6;
    }

    execute(user, target, gs) {
        if (user.sp < this.cost) {
            if (gs) gs.notifyMessage = '> ERROR: INSUFFICIENT SP_MEMORY!';
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        const atk = Number.isFinite(user.atk) ? user.atk : 0;
        let dmg = Math.floor(atk * 1.55);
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
        if (Math.random() < 0.25 && typeof StatusDecoratorManager !== 'undefined') {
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
        this.cost = 4;
    }

    execute(user, target, gs) {
        if (user.sp < this.cost) {
            if (gs) gs.notifyMessage = '> ERROR: INSUFFICIENT SP_MEMORY!';
            return { dmg: 0, isWeak: false };
        }
        user.sp -= this.cost;
        const healAmount = 25;
        user.hp = Math.min(user.mhp, user.hp + healAmount);
        if (gs) gs.notifyMessage = `> RUN_DIA_REPAIR.PATCH -> +${healAmount} HP SHIELD.`;
        return { dmg: 0, isWeak: false };
    }
}

class GuardAction extends AttackStrategy {
    execute(user, target, gs) {
        gs.guardActive = true;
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
                heal: new HealAction(),
                guard: new GuardAction(),
            };
            return map[strategyOrType].execute(user, target, gs);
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

        const dmg = 4;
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

        const heal = 5;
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
