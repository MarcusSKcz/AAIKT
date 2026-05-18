class GameFacade {
    constructor() {
        this.battleScreen = document.getElementById('battle-screen');
        this.mapScreen = document.getElementById('map-screen');
    }

    static getInstance() {
        if (!GameFacade.instance) {
            GameFacade.instance = new GameFacade();
        }
        return GameFacade.instance;
    }

    showMap() {
        this.battleScreen.style.display = 'none';
        this.mapScreen.style.display = 'block';
        if (typeof gs !== 'undefined') gs.setState('map');
        MAP.init();
    }

    showBattle() {
        this.mapScreen.style.display = 'none';
        this.battleScreen.style.display = 'block';
        newBattle();
    }
}

GameFacade.instance = null;
