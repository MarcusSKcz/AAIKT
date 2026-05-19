class AllyPartyIterator {
    constructor(allies) {
        this.allies = allies || [];
        this.index = 0;
    }

    hasNext() {
        return this.index < this.allies.length;
    }

    next() {
        if (!this.hasNext()) return null;
        return this.allies[this.index++];
    }
}

class CompendiumIterator {
    constructor(compendium) {
        this.entries = compendium instanceof Map
            ? Array.from(compendium.values())
            : [];
        this.index = 0;
    }

    hasNext() {
        return this.index < this.entries.length;
    }

    next() {
        if (!this.hasNext()) return null;
        return this.entries[this.index++];
    }
}

window.AllyPartyIterator = AllyPartyIterator;
window.CompendiumIterator = CompendiumIterator;
