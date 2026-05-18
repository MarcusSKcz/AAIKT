class AttackStrategy {
    execute(user, target, gs) {
        return { dmg: 0, isWeak: false };
    }

    exec(enemy) {
        return this.execute(enemy, null, null);
    }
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

        if (target.weakness === this.element || target.weak === this.element) {
            dmg = Math.floor(dmg * 1.5);
            isWeak = true;
        }

        target.hp = Math.max(0, target.hp - dmg);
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
        if (target.weakness === this.element || target.weak === this.element) {
            dmg = Math.floor(dmg * 1.5);
            isWeak = true;
        }
        target.hp = Math.max(0, target.hp - dmg);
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
                heal: new HealAction(),
                guard: new GuardAction(),
            };
            return map[strategyOrType].execute(user, target, gs);
        }
        return strategyOrType.execute(user, target, gs);
    }
}
