if (typeof Enemy !== 'undefined') {
    Enemy.prototype.clone = function() {
        // Only allow cloning if the instance supports it
        if (!this.canClone) {
            console.warn(`> Warning: ${this.name} doesn't support replication.`);
            return null;
        }

        // Construct a fresh instance of the same concrete class
        const cloned = new this.constructor();

        // Strictly copy and sanitize numeric properties
        cloned.maxHp = Number.isFinite(this.maxHp) ? this.maxHp : 15;
        cloned.mhp = cloned.maxHp;
        // Start clone at full of its own max HP (game design choice)
        cloned.hp = cloned.maxHp;
        cloned.atk = Number.isFinite(this.atk) ? this.atk : 5;

        // Copy identifying properties
        cloned.name = (this.name && this.name.includes('[CLONE]')) ? this.name : (this.name || 'CLONE') + ' [CLONE.sys]';
        cloned.sym = this.sym;
        cloned.type = this.type;
        cloned.weakness = this.weakness || 'ELEC';
        cloned.weak = this.weak || 'ELEC';
        cloned.ascii = this.ascii;
        cloned.aiStrategy = this.aiStrategy;

        // Prevent infinite replication chains
        cloned.hasCloned = true;
        cloned.canClone = false;

        return cloned;
    };
}
