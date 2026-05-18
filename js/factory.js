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
        this.weak       = weak;
        this.weakness   = weak;
        this.aiStrategy = aiStrategy;
        this.ascii      = '';
        this.hasCloned  = false;
        this.canClone   = false; // By default enemies cannot replicate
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
        super('CORRUPTED BYTE', '⬡', 'byte', 15, 10, 'ELEC', new BerserkerStrategy());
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
       super('KERNEL WARDEN', '◈', 'warden', 15, 13, 'FIRE', new AggressiveStrategy());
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
       super('DAEMON PRIME', '✦', 'daemon', 15, 17, 'ICE', new SpellcasterStrategy());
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
        super('REPLICA CORE', '⎔', 'glitch', 15, 8, 'FIRE', new BerserkerStrategy());
        this.ascii = `  ▲_▲  \n <[0.0]>\n  ▼_▼  `;
        this.canClone = true;
    }
}

class EnemyFactory {
    static make(type) {
        const map = { byte: CorruptedByte, warden: KernelWarden, daemon: DaemonPrime, glitch: ReplicatingGlitch };
        return new map[type]();
    }

    static rand() {
        // 🎮 BONUS: Boss arena na podlaží 15
        if (typeof gs !== 'undefined' && gs.floor === 15) {
            // Vytvoríme najsilnejšieho klonu na finálnom podlaží
            const boss = new ReplicatingGlitch();
            boss.hp = 25; // Silnejší boss
            boss.maxHp = 25;
            boss.mhp = 25;
            boss.atk = 18; // Silnejší útok
            boss.name = "FINAL_NEXUS.OVERDRIVE";
            return boss;
        }

        const types = ['byte', 'warden', 'daemon', 'glitch'];
        return EnemyFactory.make(types[Math.floor(Math.random() * types.length)]);
    }
}
