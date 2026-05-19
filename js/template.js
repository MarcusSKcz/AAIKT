class BossIntroTemplate {
    playIntro(enemy) {
        this.showWarning(enemy);
        this.showScan(enemy);
        this.showBossName(enemy);
        this.showFinalLine(enemy);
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

    showFinalLine(enemy) {
        if (typeof log === 'function') log('system', 'BATTLE_PROTOCOL_INITIATED');
    }
}

class FirewallBossIntro extends BossIntroTemplate {
    showFinalLine(enemy) {
        if (typeof log === 'function') log('enemy', 'FIREWALL_SENTINEL: ACCESS DENIED.');
    }
}

class KernelBossIntro extends BossIntroTemplate {
    showFinalLine(enemy) {
        if (typeof log === 'function') log('enemy', 'KERNEL_WRAITH: SYSTEM MEMORY BLEEDS.');
    }
}

class RootBossIntro extends BossIntroTemplate {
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
