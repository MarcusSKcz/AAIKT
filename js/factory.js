class Enemy {
    constructor(name, sym, type, hp, atk, weak, aiStrategy) {
        this.name       = name;
        this.sym        = sym;
        this.type       = type;
        // Enforce base HP = 15 for consistency; individual enemies may override
        this.hp         = 15;
        this.maxHp      = 15;
        this.mhp        = 15;
        this.atk        = atk;
        const normalizedWeak = Enemy.normalizeWeakness(weak);
        this.weak       = normalizedWeak;
        this.weakness   = normalizedWeak;
        this.aiStrategy = aiStrategy;
        this.ascii      = '';
        this.hasCloned  = false;
        this.canClone   = false; // By default enemies cannot replicate
        this.scanned    = false;
        this.statusDecorators = [];
    }

    static normalizeWeakness(value) {
        const normalized = String(value || '').trim().toLowerCase();
        if (normalized === 'elec' || normalized === 'electric' || normalized === 'zio') return 'electric';
        if (normalized === 'fire' || normalized === 'agi') return 'fire';
        return normalized || 'none';
    }

    takeDamage(d) {
        this.hp = Math.max(0, this.hp - d);
    }

    isAlive() {
        return this.hp > 0;
    }
}

class CorruptedByte extends Enemy {
    constructor() {
        super('CORRUPTED BYTE', '⬡', 'byte', 15, 10, 'electric', new BerserkerStrategy());
        this.ascii =
` [X]-[0]-[X]
  |  X  |
 [0]-[X]-[0]
  |  0  |
 [X]-[0]-[X]`;
        this.canClone = false;
    }
}

class KernelWarden extends Enemy {
    constructor() {
       super('KERNEL WARDEN', '◈', 'warden', 15, 13, 'fire', new AggressiveStrategy());
        this.ascii =
`    .---.
   /     \\
  | () () |
   \\  ^  /
    |||||
   |||||||`;
       this.canClone = false;
   }
}

class DaemonPrime extends Enemy {
    constructor() {
       super('DAEMON PRIME', '✦', 'daemon', 15, 17, 'none', new SpellcasterStrategy());
        this.ascii =
`  _   _
 ( )_( )
  \\ o o /  _
   \\_ -_/_/ )
   (   _   /
    \\_/_\\_/`;
       this.canClone = false;
   }
}

// New replicating enemy type
class ReplicatingGlitch extends Enemy {
    constructor() {
        super('REPLICA CORE', '⎔', 'glitch', 15, 8, 'fire', new BerserkerStrategy());
        this.ascii = `  ▲_▲  \n <[0.0]>\n  ▼_▼  `;
        this.canClone = true;
    }
}

class EnemyFactory {
    static bossForFloor(floor) {
        const f = Number(floor) || 0;

        if (f === 5) {
            return EnemyFactory.createBossEnemy({
                name: 'FIREWALL_SENTINEL.EXE',
                type: 'SECURITY_DAEMON',
                hp: 55,
                atk: 8,
                weakness: 'electric',
                ascii:
`     .----------.
    /  [====]   \\
   |  FIREWALL   |
   |   0    0    |
   |  |------|   |
    \\__GUARD___/
       | || |
       |_||_|`
            });
        }

        if (f === 10) {
            return EnemyFactory.createBossEnemy({
                name: 'KERNEL_WRAITH.SYS',
                type: 'CORRUPTED_CORE',
                hp: 80,
                atk: 11,
                weakness: 'fire',
                ascii:
`      .-======-.
    .'  KERNEL  '.
   /   .-..-.     \\
  |    (o)(o)      |
  |      __        |
  |   .-'  '-.     |
   \\_/   SYS   \\___/
      \\______ /`
            });
        }

        if (f === 15) {
            return EnemyFactory.createBossEnemy({
                name: 'ROOT_DAEMON_666',
                type: 'FINAL_PROCESS',
                hp: 120,
                atk: 14,
                weakness: 'none',
                ascii:
`       /\\
      /##\\
     /####\\
  __/ ROOT \\__
 /  DAEMON_666 \\
|   0  ||  0    |
|     _||_      |
 \\___/____\\____/
     /_/  \\_\\`
            });
        }

        return null;
    }

    static createBossEnemy({ name, type, hp, atk, weakness, ascii }) {
        const boss = new Enemy(name, '◆', type, hp, atk, weakness, new AggressiveStrategy());
        boss.hp = hp;
        boss.maxHp = hp;
        boss.mhp = hp;
        boss.atk = atk;
        boss.weakness = Enemy.normalizeWeakness(weakness || boss.weak || 'none');
        boss.weak = boss.weakness;
        boss.ascii = ascii || '';
        boss.scanned = false;
        boss.boss = true;
        boss.canClone = false;
        return boss;
    }

    static make(type) {
        const map = { byte: CorruptedByte, warden: KernelWarden, daemon: DaemonPrime, glitch: ReplicatingGlitch };
        const enemy = new map[type]();
        enemy.weakness = Enemy.normalizeWeakness(enemy.weakness || enemy.weak || 'none');
        enemy.weak = enemy.weakness;
        enemy.scanned = false;
        return enemy;
    }

    static rand() {
        const types = ['byte', 'warden', 'daemon', 'glitch'];
        return EnemyFactory.make(types[Math.floor(Math.random() * types.length)]);
    }
}

class Ally {
    constructor(name, type, strategy) {
        this.name = name;
        this.type = type;
        this.strategy = strategy;
    }

    act(gs) {
        if (this.strategy && typeof this.strategy.execute === 'function') {
            this.strategy.execute(gs);
        }
    }
}

class AllyFactory {
    static create(type) {
        switch (type) {
            case 'heal':
                return new Ally(
                    'PATCH_SPRITE',
                    'SUPPORT',
                    new AllyHealStrategy()
                );

            case 'guard':
                return new Ally(
                    'FIREWALL_DAEMON',
                    'DEFENSE',
                    new AllyGuardStrategy()
                );

            case 'attack':
            default:
                return new Ally(
                    'PIXEL_DAEMON',
                    'ATTACK',
                    new AllyAttackStrategy()
                );
        }
    }

    static rand() {
        const types = ['attack', 'heal', 'guard'];
        const pick = types[Math.floor(Math.random() * types.length)];
        return this.create(pick);
    }

    static fromEnemy(enemy) {
        if (!enemy || enemy.boss) return null;

        const weak = Enemy.normalizeWeakness(enemy.weakness || enemy.weak || 'none');
        let ally;
        if (weak === 'fire') {
            ally = new Ally('RECRUITED', 'SUPPORT', new AllyHealStrategy());
        } else if (weak === 'electric') {
            ally = new Ally('RECRUITED', 'ATTACK', new AllyAttackStrategy());
        } else {
            ally = new Ally('RECRUITED', 'DEFENSE', new AllyGuardStrategy());
        }

        const base = String(enemy.name || 'PROCESS').replace(/[^A-Z0-9_]/gi, '_').toUpperCase();
        ally.name = `${base}_ALLY`;
        return ally;
    }
}

class FusionFactory {
    static fuse(a, b) {
        const t1 = String(a?.type || '').toUpperCase();
        const t2 = String(b?.type || '').toUpperCase();
        const key = [t1, t2].sort().join('+');

        let fused;
        switch (key) {
            case 'ATTACK+SUPPORT':
                fused = new Ally('OVERCLOCK_SPRITE', 'HYBRID', new AllyAttackStrategy());
                fused.fusionBonus = 'balanced';
                break;
            case 'ATTACK+DEFENSE':
                fused = new Ally('STRIKE_FIREWALL', 'ASSAULT', new AllyAttackStrategy());
                break;
            case 'DEFENSE+SUPPORT':
                fused = new Ally('AEGIS_PATCH', 'GUARDIAN', new AllyHealStrategy());
                break;
            case 'ATTACK+ATTACK':
                fused = new Ally('DOUBLE_DAEMON', 'ATTACK', new AllyAttackStrategy());
                break;
            case 'SUPPORT+SUPPORT':
                fused = new Ally('MEDIC_KERNEL', 'SUPPORT', new AllyHealStrategy());
                break;
            case 'DEFENSE+DEFENSE':
                fused = new Ally('IRON_FIREWALL', 'DEFENSE', new AllyGuardStrategy());
                break;
            default:
                fused = new Ally('NULL_CHIMERA', 'HYBRID', new AllyAttackStrategy());
                break;
        }

        fused.fused = true;
        fused.parents = [a?.name || 'UNKNOWN_A', b?.name || 'UNKNOWN_B'];
        return fused;
    }
}

window.FusionFactory = FusionFactory;
