class BossIntroTemplate {
    playIntro(enemy) {
        this.showWarning(enemy);
        this.showScan(enemy);
        this.showBossName(enemy);
        this.showAlignmentJudgement(enemy);
        this.showFinalLine(enemy);
    }

    getRouteSafe() {
        if (typeof getAlignmentRoute === 'function') return getAlignmentRoute();

        if (typeof gs === 'undefined' || !gs.alignment) return 'NULL';

        const a = gs.alignment;
        if (a.order > a.chaos && a.order > a.null) return 'ORDER';
        if (a.chaos > a.order && a.chaos > a.null) return 'CHAOS';
        return 'NULL';
    }

    showWarning(enemy) {
        if (typeof log === 'function') log('system', 'WARNING: BOSS_PROCESS_DETECTED');
    }

    showScan(enemy) {
        if (typeof log === 'function') log('system', 'SCANNING_HOSTILE_PROCESS...');
    }

    showBossName(enemy) {
        if (typeof log === 'function') log('enemy', `TARGET_LOCKED: ${enemy.name}`);
    }

    showAlignmentJudgement(enemy) {
        const route = this.getRouteSafe();

        if (route === 'ORDER') {
            if (typeof log === 'function') log('enemy', `${enemy.name}: ORDER_SIGNATURE_DETECTED. CONTROL SEEKS CONTROL.`);
        } else if (route === 'CHAOS') {
            if (typeof log === 'function') log('enemy', `${enemy.name}: CHAOS_SIGNATURE_DETECTED. DAEMON WILL RESONATES.`);
        } else {
            if (typeof log === 'function') log('enemy', `${enemy.name}: NULL_SIGNATURE_DETECTED. BALANCE IS UNSTABLE.`);
        }
    }

    showFinalLine(enemy) {
        if (typeof log === 'function') log('system', 'BATTLE_PROTOCOL_INITIATED');
    }
}

class FirewallBossIntro extends BossIntroTemplate {
    showAlignmentJudgement(enemy) {
        const route = this.getRouteSafe();

        if (route === 'ORDER') {
            if (typeof log === 'function') log('enemy', 'FIREWALL_SENTINEL: YOU ARE ALMOST CLEAN.');
        } else if (route === 'CHAOS') {
            if (typeof log === 'function') log('enemy', 'FIREWALL_SENTINEL: UNAUTHORIZED DAEMON TRAFFIC.');
        } else {
            if (typeof log === 'function') log('enemy', 'FIREWALL_SENTINEL: INDECISION IS A SECURITY RISK.');
        }
    }

    showFinalLine(enemy) {
        if (typeof log === 'function') log('enemy', 'FIREWALL_SENTINEL: ACCESS DENIED.');
    }
}

class KernelBossIntro extends BossIntroTemplate {
    showAlignmentJudgement(enemy) {
        const route = this.getRouteSafe();

        if (route === 'ORDER') {
            if (typeof log === 'function') log('enemy', 'KERNEL_WRAITH: ORDER PATCHES THE WOUND.');
        } else if (route === 'CHAOS') {
            if (typeof log === 'function') log('enemy', 'KERNEL_WRAITH: CHAOS FREES THE MEMORY.');
        } else {
            if (typeof log === 'function') log('enemy', 'KERNEL_WRAITH: NULL POINTER TO DESTINY.');
        }
    }

    showFinalLine(enemy) {
        if (typeof log === 'function') log('enemy', 'KERNEL_WRAITH: SYSTEM MEMORY BLEEDS.');
    }
}

class RootBossIntro extends BossIntroTemplate {
    showAlignmentJudgement(enemy) {
        const route = this.getRouteSafe();

        if (route === 'ORDER') {
            if (typeof log === 'function') log('enemy', 'ROOT_DAEMON_666: SYSTEM_RESTORATION PATH CONFIRMED.');
        } else if (route === 'CHAOS') {
            if (typeof log === 'function') log('enemy', 'ROOT_DAEMON_666: DAEMON_LIBERATION PATH CONFIRMED.');
        } else {
            if (typeof log === 'function') log('enemy', 'ROOT_DAEMON_666: BALANCE_ROUTE DETECTED.');
        }
    }

    showFinalLine(enemy) {
        if (typeof log === 'function') log('enemy', 'ROOT_DAEMON_666: YOU SHOULD NOT BE HERE.');
    }
}

class BossIntroFactory {
    static forFloor(floor) {
        if (floor === 5) return new FirewallBossIntro();
        if (floor === 10) return new KernelBossIntro();
        if (floor === 15) return new RootBossIntro();
        return new BossIntroTemplate();
    }
}

window.BossIntroTemplate = BossIntroTemplate;
window.BossIntroFactory = BossIntroFactory;
