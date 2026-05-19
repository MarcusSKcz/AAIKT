class StatusEffectDecorator {
    constructor(name, duration) {
        this.name = name;
        this.duration = duration;
    }

    onTurnStart(target, gs) {}

    onBeforeAct(target, gs) {
        return true;
    }

    tick() {
        this.duration--;
    }

    isExpired() {
        return this.duration <= 0;
    }
}

class CorruptedDecorator extends StatusEffectDecorator {
    constructor(duration = 3) {
        super('CORRUPTED', duration);
    }

    onTurnStart(target, gs) {
        const dmg = 3;
        target.hp = Math.max(0, target.hp - dmg);

        if (typeof log === 'function') {
            log('enemy', `${target.name || 'TARGET'} suffers CORRUPTION_DAMAGE: -${dmg} HP`);
        }
    }
}

class LaggedDecorator extends StatusEffectDecorator {
    constructor(duration = 2) {
        super('LAGGED', duration);
    }

    onBeforeAct(target, gs) {
        if (Math.random() < 0.30) {
            if (typeof log === 'function') {
                log('system', `${target.name || 'TARGET'} is LAGGED and skips action.`);
            }
            return false;
        }

        return true;
    }
}

class StatusDecoratorManager {
    static ensure(target) {
        if (!target.statusDecorators) {
            target.statusDecorators = [];
        }
    }

    static add(target, decorator) {
        if (!target || !decorator) return;

        this.ensure(target);

        const existing = target.statusDecorators.find(s => s.name === decorator.name);

        if (existing) {
            existing.duration = Math.max(existing.duration, decorator.duration);
        } else {
            target.statusDecorators.push(decorator);
        }

        if (typeof log === 'function') {
            log('system', `${target.name || 'TARGET'} affected by ${decorator.name}.`);
        }
    }

    static onTurnStart(target, gs) {
        if (!target) return;

        this.ensure(target);

        for (const decorator of target.statusDecorators) {
            decorator.onTurnStart(target, gs);
        }

        for (const decorator of target.statusDecorators) {
            decorator.tick();
        }

        target.statusDecorators = target.statusDecorators.filter(s => !s.isExpired());

        if (gs && typeof gs.notify === 'function') {
            gs.notify();
        }
    }

    static canAct(target, gs) {
        if (!target) return true;

        this.ensure(target);

        for (const decorator of target.statusDecorators) {
            if (!decorator.onBeforeAct(target, gs)) {
                decorator.tick();
                target.statusDecorators = target.statusDecorators.filter(s => !s.isExpired());

                if (gs && typeof gs.notify === 'function') {
                    gs.notify();
                }

                return false;
            }
        }

        return true;
    }

    static getStatusText(target) {
        if (!target || !target.statusDecorators || target.statusDecorators.length === 0) {
            return 'CLEAN';
        }

        return target.statusDecorators
            .map(s => `${s.name}(${s.duration})`)
            .join(', ');
    }
}

window.StatusEffectDecorator = StatusEffectDecorator;
window.CorruptedDecorator = CorruptedDecorator;
window.LaggedDecorator = LaggedDecorator;
window.StatusDecoratorManager = StatusDecoratorManager;
