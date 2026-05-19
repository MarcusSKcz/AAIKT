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

function normalizeEnemy(enemy) {
    if (!enemy) return enemy;
    enemy.weakness = enemy.weakness || enemy.weak || 'none';
    enemy.weak = enemy.weak || enemy.weakness;
    enemy.maxHp = enemy.maxHp || enemy.mhp || enemy.hp;
    enemy.mhp = enemy.mhp || enemy.maxHp || enemy.hp;
    enemy.scanned = false;
    enemy.boss = false;
    if (!enemy.personality) {
        const personalityMap = {
            'CACHE_IMP.BIN': 'GREEDY_PACKET',
            'STATIC_GHOST.NET': 'CURIOUS_DAEMON',
            'NULL_SLIME.tmp': 'LOGICAL_KERNEL',
            'STACK_SERPENT.dll': 'AGGRESSIVE_PROCESS',
            'BLUE_SCREEN_SHADE': 'AGGRESSIVE_PROCESS',
            'REGISTRY_MIMIC': 'GREEDY_PACKET',
            'PACKET_BAT': 'CURIOUS_DAEMON',
            'HEAP_GOLEM': 'LOGICAL_KERNEL',
            'CORRUPTED BYTE': 'AGGRESSIVE_PROCESS',
            'KERNEL WARDEN': 'LOGICAL_KERNEL',
            'DAEMON PRIME': 'CURIOUS_DAEMON',
            'REPLICA CORE': 'AGGRESSIVE_PROCESS'
        };
        enemy.personality = personalityMap[enemy.name] || 'LOGICAL_KERNEL';
    }
    if (!enemy.statusDecorators) enemy.statusDecorators = [];
    if (typeof enemy.canClone === 'undefined') enemy.canClone = false;
    return enemy;
}

function normalizeAlly(ally, defaultSync = 50) {
    if (!ally) return ally;
    if (typeof ally.sync !== 'number') ally.sync = defaultSync;
    ally.sync = Math.max(0, Math.min(100, ally.sync));
    return ally;
}

class CacheImpBin extends Enemy {
    constructor() {
        super('CACHE_IMP.BIN', 'IMP', 'DATA_GREMLIN', 24, 5, 'fire', new BerserkerStrategy());
        this.ascii =
`  .----.
 ( o  o )
  | -- |
 /|____|\\
   /  \\`;
        this.hp = 24;
        this.maxHp = 24;
        this.mhp = 24;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class StaticGhostNet extends Enemy {
    constructor() {
        super('STATIC_GHOST.NET', 'GHO', 'SIGNAL_SPIRIT', 28, 6, 'electric', new SpellcasterStrategy());
        this.ascii =
`   .--.
  ( .. )
   \\__/
  /|  |\\
   /  \\`;
        this.hp = 28;
        this.maxHp = 28;
        this.mhp = 28;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class NullSlimeTmp extends Enemy {
    constructor() {
        super('NULL_SLIME.tmp', 'SLM', 'CORRUPTED_DATA', 34, 4, 'fire', new BerserkerStrategy());
        this.ascii =
`  .~~~~.
 (  oo  )
 (  __  )
  '----'`;
        this.hp = 34;
        this.maxHp = 34;
        this.mhp = 34;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class StackSerpentDll extends Enemy {
    constructor() {
        super('STACK_SERPENT.dll', 'SER', 'MEMORY_BEAST', 38, 7, 'electric', new AggressiveStrategy());
        this.ascii =
`   __
  /  \\__
 /__/\\  \\
 \\  \\/__/
  \\____/`;
        this.hp = 38;
        this.maxHp = 38;
        this.mhp = 38;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class BlueScreenShade extends Enemy {
    constructor() {
        super('BLUE_SCREEN_SHADE', 'BSD', 'SYSTEM_ERROR', 42, 8, 'none', new SpellcasterStrategy());
        this.ascii =
` [ ERROR ]
 | 0  0 |
 |  !!  |
 [______]`;
        this.hp = 42;
        this.maxHp = 42;
        this.mhp = 42;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class RegistryMimic extends Enemy {
    constructor() {
        super('REGISTRY_MIMIC', 'RGM', 'FAKE_PROCESS', 30, 7, 'fire', new BerserkerStrategy());
        this.ascii =
`  ______
 | REG  |
 | o  o |
 |  <>  |
 |______|`;
        this.hp = 30;
        this.maxHp = 30;
        this.mhp = 30;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class PacketBat extends Enemy {
    constructor() {
        super('PACKET_BAT', 'BAT', 'NETWORK_DEMON', 26, 6, 'electric', new BerserkerStrategy());
        this.ascii =
` \\  ^^  /
  \\_oo_/
   /__\\
  /____\\`;
        this.hp = 26;
        this.maxHp = 26;
        this.mhp = 26;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class HeapGolem extends Enemy {
    constructor() {
        super('HEAP_GOLEM', 'HGM', 'MEMORY_GUARD', 50, 9, 'fire', new AggressiveStrategy());
        this.ascii =
`  [####]
  |0  0|
  | -- |
 /|____|\\
  _/  \\_`;
        this.hp = 50;
        this.maxHp = 50;
        this.mhp = 50;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class CorruptedByte extends Enemy {
    constructor() {
        super('CORRUPTED BYTE', '⬡', 'byte', 24, 6, 'electric', new BerserkerStrategy());
        this.ascii =
` [X]-[0]-[X]
  |  X  |
 [0]-[X]-[0]
  |  0  |
 [X]-[0]-[X]`;
        this.hp = 24;
        this.maxHp = 24;
        this.mhp = 24;
        this.canClone = false;
        normalizeEnemy(this);
    }
}

class KernelWarden extends Enemy {
    constructor() {
       super('KERNEL WARDEN', '◈', 'warden', 36, 8, 'fire', new AggressiveStrategy());
        this.ascii =
`    .---.
   /     \\
  | () () |
   \\  ^  /
    |||||
   |||||||`;
       this.hp = 36;
       this.maxHp = 36;
       this.mhp = 36;
       this.canClone = false;
       normalizeEnemy(this);
   }
}

class DaemonPrime extends Enemy {
    constructor() {
       super('DAEMON PRIME', '✦', 'daemon', 52, 10, 'none', new SpellcasterStrategy());
        this.ascii =
`  _   _
 ( )_( )
  \\ o o /  _
   \\_ -_/_/ )
   (   _   /
    \\_/_\\_/`;
       this.hp = 52;
       this.maxHp = 52;
       this.mhp = 52;
       this.canClone = false;
       normalizeEnemy(this);
   }
}

// New replicating enemy type
class ReplicatingGlitch extends Enemy {
    constructor() {
        super('REPLICA CORE', '⎔', 'glitch', 34, 7, 'fire', new BerserkerStrategy());
        this.ascii = `  ▲_▲  \n <[0.0]>\n  ▼_▼  `;
        this.hp = 34;
        this.maxHp = 34;
        this.mhp = 34;
        this.canClone = true;
        normalizeEnemy(this);
    }
}

class EnemyFactory {
    static bossForFloor(floor) {
        const f = Number(floor) || 0;

        if (f === 5) {
            return EnemyFactory.createBossEnemy({
                name: 'FIREWALL_SENTINEL.EXE',
                type: 'SECURITY_DAEMON',
                hp: 70,
                atk: 10,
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
                hp: 105,
                atk: 14,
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
                hp: 150,
                atk: 18,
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
        boss.personality = null;
        boss.boss = true;
        boss.canClone = false;
        return boss;
    }

    static make(type) {
        const map = {
            byte: CorruptedByte,
            warden: KernelWarden,
            daemon: DaemonPrime,
            glitch: ReplicatingGlitch,
            cache_imp: CacheImpBin,
            static_ghost: StaticGhostNet,
            null_slime: NullSlimeTmp,
            stack_serpent: StackSerpentDll,
            blue_screen: BlueScreenShade,
            registry_mimic: RegistryMimic,
            packet_bat: PacketBat,
            heap_golem: HeapGolem
        };
        const EnemyClass = map[type] || CorruptedByte;
        const enemy = new EnemyClass();
        return normalizeEnemy(enemy);
    }

    static rand() {
        const types = [
            'byte',
            'warden',
            'daemon',
            'glitch',
            'cache_imp',
            'static_ghost',
            'null_slime',
            'stack_serpent',
            'blue_screen',
            'registry_mimic',
            'packet_bat',
            'heap_golem'
        ];
        return EnemyFactory.make(types[Math.floor(Math.random() * types.length)]);
    }
}

class Ally {
    constructor(name, type, strategy, sync) {
        this.name = name;
        this.type = type;
        this.strategy = strategy;
        this.sync = typeof sync === 'number' ? sync : 50;
    }

    act(gs) {
        if (this.strategy && typeof this.strategy.execute === 'function') {
            this.strategy.execute(gs);
        }
    }
}

class AllyFactory {
    static create(type) {
        let ally;
        switch (type) {
            case 'heal':
                ally = new Ally(
                    'PATCH_SPRITE',
                    'SUPPORT',
                    new AllyHealStrategy()
                );
                break;

            case 'guard':
                ally = new Ally(
                    'FIREWALL_DAEMON',
                    'DEFENSE',
                    new AllyGuardStrategy()
                );
                break;

            case 'attack':
            default:
                ally = new Ally(
                    'PIXEL_DAEMON',
                    'ATTACK',
                    new AllyAttackStrategy()
                );
                break;
        }
        return normalizeAlly(ally, 50);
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
            ally = new Ally('RECRUITED', 'SUPPORT', new AllyHealStrategy(), 35);
        } else if (weak === 'electric') {
            ally = new Ally('RECRUITED', 'ATTACK', new AllyAttackStrategy(), 35);
        } else {
            ally = new Ally('RECRUITED', 'DEFENSE', new AllyGuardStrategy(), 35);
        }

        const base = String(enemy.name || 'PROCESS').replace(/[^A-Z0-9_]/gi, '_').toUpperCase();
        ally.name = `${base}_ALLY`;
        return normalizeAlly(ally, 35);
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
                fused = new Ally('OVERCLOCK_SPRITE', 'HYBRID', new AllyAttackStrategy(), 65);
                fused.fusionBonus = 'balanced';
                break;
            case 'ATTACK+DEFENSE':
                fused = new Ally('STRIKE_FIREWALL', 'ASSAULT', new AllyAttackStrategy(), 65);
                break;
            case 'DEFENSE+SUPPORT':
                fused = new Ally('AEGIS_PATCH', 'GUARDIAN', new AllyHealStrategy(), 65);
                break;
            case 'ATTACK+ATTACK':
                fused = new Ally('DOUBLE_DAEMON', 'ATTACK', new AllyAttackStrategy(), 65);
                break;
            case 'SUPPORT+SUPPORT':
                fused = new Ally('MEDIC_KERNEL', 'SUPPORT', new AllyHealStrategy(), 65);
                break;
            case 'DEFENSE+DEFENSE':
                fused = new Ally('IRON_FIREWALL', 'DEFENSE', new AllyGuardStrategy(), 65);
                break;
            default:
                fused = new Ally('NULL_CHIMERA', 'HYBRID', new AllyAttackStrategy(), 65);
                break;
        }

        fused.fused = true;
        fused.parents = [a?.name || 'UNKNOWN_A', b?.name || 'UNKNOWN_B'];
        normalizeAlly(fused, 65);
        return fused;
    }
}

window.FusionFactory = FusionFactory;
window.normalizeAlly = normalizeAlly;
