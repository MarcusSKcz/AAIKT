const MAP = {
    canvas: null,
    ctx: null,
    tileSize: 32,
    player: { x: 2, y: 2 },
    steps: 0,
    nextEncounter: 0,
    animationFrame: 0,
    currentFloor: 1, // Sledovanie poschodia Tartarusu

    grid: [], // Dynamicky generovaná mapa

    // 🧱 Procedurálny generátor (Random Walk Miner)
    generateFloor(cols = 20, rows = 15) {
        // 1. Naplni mapu stenami
        this.cols = cols;
        this.rows = rows;
        this.grid = Array(rows).fill(null).map(() => Array(cols).fill(1));

        // Bezpecny start
        this.player.x = 2;
        this.player.y = 2;
        this.grid[this.player.y][this.player.x] = 0;

        let minerX = this.player.x;
        let minerY = this.player.y;
        let emptyTilesTarget = Math.floor((cols * rows) * 0.45);
        let emptyTilesCount = 1;
        let safetyTimeout = 0;

        while (emptyTilesCount < emptyTilesTarget && safetyTimeout < 2000) {
            safetyTimeout++;
            const dirs = [{x:0,y:-1},{x:0,y:1},{x:-1,y:0},{x:1,y:0}];
            const dir = dirs[Math.floor(Math.random() * dirs.length)];

            minerX += dir.x;
            minerY += dir.y;

            // Nenechame robota v rohu
            if (minerX <= 1 || minerX >= cols - 2 || minerY <= 1 || minerY >= rows - 2) {
                minerX = this.player.x;
                minerY = this.player.y;
                continue;
            }

            if (this.grid[minerY][minerX] === 1) {
                this.grid[minerY][minerX] = 0;
                emptyTilesCount++;
            }
        }

        // 2. Umiestnenie schodov (2)
        let stairsX, stairsY;
        let stairsSafety = 0;
        do {
            stairsX = Math.floor(Math.random() * this.cols);
            stairsY = Math.floor(Math.random() * this.rows);
            stairsSafety++;
            if (stairsSafety > 5000) break;
        } while (this.grid[stairsY][stairsX] !== 0 || (Math.abs(stairsX - this.player.x) + Math.abs(stairsY - this.player.y) <= 8));

        if (this.grid[stairsY] && this.grid[stairsY][stairsX] === 0) {
            this.grid[stairsY][stairsX] = 2; // 2 = SCHODY UP
        }
    },

    updateFloorUI() {
        const floorEl = document.getElementById('floor-indicator');
        if (floorEl) {
            const formattedFloor = String(this.currentFloor).padStart(2, '0');
            floorEl.textContent = `> LOCATION: THE_MAINFRAME // SECTOR_[${formattedFloor}]/[15]`;
        }
    },

    init() {
        this.canvas = document.getElementById('map-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextEncounter = 4 + Math.floor(Math.random() * 5);

        // Vygenerujeme prve poschodie
        this.generateFloor(20, 15);

        this.bindKeys();

        this.updateFloorUI();

        if (this._loopStarted) return;
        this._loopStarted = true;
        const loop = () => {
            if (typeof gs === 'undefined' || gs.phase === 'map') {
                this.draw();
            }
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    },

    draw() {
        const { ctx, grid, tileSize, player } = this;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.animationFrame++;

        const floor = (typeof gs !== 'undefined' && gs.floor) ? gs.floor : 1;
        let brightColor, dimColor, wallBg;
        if (floor >= 11) {
            brightColor = '#ff3333'; dimColor = '#550000'; wallBg = '#080202';
        } else if (floor >= 6) {
            brightColor = '#00aaff'; dimColor = '#003366'; wallBg = '#020508';
        } else {
            brightColor = '#00ff00'; dimColor = '#005500'; wallBg = '#050a05';
        }
        if (floor >= 15) {
            brightColor = '#ffffff'; dimColor = '#444444'; wallBg = '#050505';
        }

        for (let row = 0; row < grid.length; row++) {
            for (let col = 0; col < grid[row].length; col++) {
                const x = col * tileSize;
                const y = row * tileSize;

                if (grid[row][col] === 1) {
                    ctx.fillStyle = wallBg;
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.font = '10px monospace';
                    const shift1 = Math.floor((this.animationFrame + (col * 7) + (row * 3)) / 10);
                    const shift2 = Math.floor((this.animationFrame + (col * 3) + (row * 11)) / 12);
                    const char1 = (shift1 % 2 === 0) ? '1' : '0';
                    const char2 = (shift2 % 2 === 0) ? '0' : '1';
                    const brightness = Math.sin(this.animationFrame * 0.02 + col * 0.5 + row * 0.3);
                    ctx.fillStyle = brightness > 0 ? brightColor : dimColor;
                    ctx.fillText(char1, x + 6, y + 14);
                    ctx.fillText(char2, x + 18, y + 26);

                    ctx.strokeStyle = dimColor;
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x, y, tileSize, tileSize);
                } else if (grid[row][col] === 2) {
                    // Schody / Gateway
                    ctx.fillStyle = wallBg;
                    ctx.fillRect(x, y, tileSize, tileSize);

                    const pulse = Math.sin(this.animationFrame * 0.1) * 5;
                    ctx.fillStyle = `rgba(0, 255, 255, ${0.5 + Math.sin(this.animationFrame * 0.1) * 0.5})`;
                    ctx.shadowBlur = 10 + Math.abs(pulse);
                    ctx.shadowColor = '#00ffff';

                    ctx.beginPath();
                    ctx.moveTo(x + tileSize / 2, y + 6);
                    ctx.lineTo(x + 6, y + tileSize - 8);
                    ctx.lineTo(x + tileSize - 6, y + tileSize - 8);
                    ctx.closePath();
                    ctx.fill();

                    ctx.shadowBlur = 0;
                } else {
                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.strokeStyle = '#111122';
                    ctx.lineWidth = 0.5;
                    ctx.strokeRect(x, y, tileSize, tileSize);

                    if ((row % 3 === 0) && (col % 3 === 0)) {
                        ctx.fillStyle = '#222244';
                        ctx.fillRect(x + tileSize / 2 - 1, y + tileSize / 2 - 1, 2, 2);
                    }
                }
            }
        }

        const px = player.x * tileSize;
        const py = player.y * tileSize;

        if (Math.floor(this.animationFrame / 20) % 2 === 0) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#33ff33';

            ctx.fillStyle = '#33ff33';
            ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
            ctx.shadowBlur = 0;

            ctx.fillStyle = '#000000';
            ctx.font = 'bold 14px monospace';
            ctx.fillText('$', px + tileSize / 2 - 4, py + tileSize / 2 + 5);
        } else {
            ctx.strokeStyle = '#116611';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
        }
    },

    bindKeys() {
        if (this._keysBound) return;
        this._keysBound = true;

        window.addEventListener('keydown', (e) => {
            if (typeof gs !== 'undefined' && gs.phase !== 'map') return;

            let dx = 0;
            let dy = 0;

            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dy = -1;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dy = 1;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dx = -1;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dx = 1;

            if (dx !== 0 || dy !== 0) {
                e.preventDefault();
                this.movePlayer(dx, dy);
            }
        });
    },

    movePlayer(dx, dy) {
        const nextX = this.player.x + dx;
        const nextY = this.player.y + dy;

        if (nextY >= 0 && nextY < this.grid.length &&
            nextX >= 0 && nextX < this.grid[nextY].length &&
            (this.grid[nextY][nextX] === 0 || this.grid[nextY][nextX] === 2)) {

            this.player.x = nextX;
            this.player.y = nextY;

            // Ak stupil na schody (2), prejdeme na dalsie poschodie
            if (this.grid[nextY][nextX] === 2) {
                this.currentFloor++;
                if (this.currentFloor > 15) this.currentFloor = 15; // cap at floor 15 (was 10)
                
                // Synchronizácia s gs.floor pre Tartarus theming
                if (typeof gs !== 'undefined') {
                    gs.floor = this.currentFloor;
                    if (typeof updateTartarusTheme === 'function') {
                        updateTartarusTheme(); // Prepne farby podľa podlažia
                    }
                }
                
                this.updateFloorUI();
                this.generateFloor(20, 15);
                this.steps = 0;

                if (typeof window.mediator !== 'undefined') {
                    window.mediator.broadcast('SYSTEM_LOG', { msg: `INFRASTRUCTURE LEAP: ENTERING FLOOR_${this.currentFloor}` });
                }
                return;
            }

            this.steps++;
            this.checkEncounter();
        }
    },

    checkEncounter() {
        if (this.steps >= this.nextEncounter) {
            this.steps = 0;
            this.nextEncounter = 6 + Math.floor(Math.random() * 6);
            console.log('GLITCH DETECTED! Spustam boj...');
            startBattle();
        }
    }
};
