class DropFactory {
    static create(enemy) {
        if (!enemy) return null;

        const isBoss = !!enemy.boss;
        const dropChance = isBoss ? 1 : 0.6;
        if (Math.random() > dropChance) return null;

        const pool = isBoss
            ? [
                { type: 'RARE_CACHE', weight: 40 },
                { type: 'CACHE_FRAGMENT', weight: 25 },
                { type: 'MEMORY_SHARD', weight: 20 },
                { type: 'REPAIR_DATA', weight: 15 }
            ]
            : [
                { type: 'CACHE_FRAGMENT', weight: 40 },
                { type: 'MEMORY_SHARD', weight: 25 },
                { type: 'REPAIR_DATA', weight: 25 },
                { type: 'RARE_CACHE', weight: 10 }
            ];

        const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
        let roll = Math.random() * totalWeight;

        for (const entry of pool) {
            roll -= entry.weight;
            if (roll <= 0) {
                return this.build(entry.type);
            }
        }

        return this.build('CACHE_FRAGMENT');
    }

    static build(type) {
        switch (type) {
            case 'CACHE_FRAGMENT':
                return {
                    type: 'CACHE_FRAGMENT',
                    label: 'CACHE_FRAGMENT (+5 CREDITS)',
                    apply(gs) {
                        gs.credits = (gs.credits || 0) + 5;
                    }
                };
            case 'MEMORY_SHARD':
                return {
                    type: 'MEMORY_SHARD',
                    label: 'MEMORY_SHARD (+3 SP)',
                    apply(gs) {
                        gs.player.sp = Math.min(gs.player.msp, gs.player.sp + 3);
                    }
                };
            case 'REPAIR_DATA':
                return {
                    type: 'REPAIR_DATA',
                    label: 'REPAIR_DATA (+5 HP)',
                    apply(gs) {
                        gs.player.hp = Math.min(gs.player.mhp, gs.player.hp + 5);
                    }
                };
            case 'RARE_CACHE':
            default:
                return {
                    type: 'RARE_CACHE',
                    label: 'RARE_CACHE (+15 CREDITS)',
                    apply(gs) {
                        gs.credits = (gs.credits || 0) + 15;
                    }
                };
        }
    }
}

window.DropFactory = DropFactory;
