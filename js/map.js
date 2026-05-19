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
    allyPickups: new Map(),
    defeatedBossFloors: new Set(),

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

        this.allyPickups.clear();
        this.placeStairs();
        this.placeAllyPickup();
        this.placeFusionTerminal();
        this.placeShopTerminal();
        this.placeEventTiles();
        this.placeSaveTerminal();
    },

    tileKey(x, y) {
        return `${x},${y}`;
    },

    getAllyColor(ally) {
        const type = String(ally?.type || '').toUpperCase();

        if (type === 'ATTACK') return '#00ffff';
        if (type === 'SUPPORT') return '#44ff88';
        if (type === 'DEFENSE') return '#66aaff';

        return '#cc88ff';
    },

    getReachableTiles() {
        const start = { x: this.player.x, y: this.player.y };
        const visited = new Set();
        const queue = [start];
        const reachable = [];

        const key = (x, y) => `${x},${y}`;
        visited.add(key(start.x, start.y));

        while (queue.length > 0) {
            const current = queue.shift();
            reachable.push(current);

            const dirs = [
                { x: 0, y: -1 },
                { x: 0, y: 1 },
                { x: -1, y: 0 },
                { x: 1, y: 0 }
            ];

            for (const d of dirs) {
                const nx = current.x + d.x;
                const ny = current.y + d.y;

                if (
                    ny < 0 || ny >= this.grid.length ||
                    nx < 0 || nx >= this.grid[ny].length
                ) continue;

                if (visited.has(key(nx, ny))) continue;

                // 0 = floor, 2 = stairs, both walkable
                if (this.grid[ny][nx] === 0 || this.grid[ny][nx] === 2) {
                    visited.add(key(nx, ny));
                    queue.push({ x: nx, y: ny });
                }
            }
        }

        return reachable;
    },

    placeStairs() {
        // remove old stairs first
        for (let y = 0; y < this.grid.length; y++) {
            for (let x = 0; x < this.grid[y].length; x++) {
                if (this.grid[y][x] === 2) {
                    this.grid[y][x] = 0;
                }
            }
        }

        const reachable = this.getReachableTiles();

        let bestTile = null;
        let bestDistance = -1;

        for (const tile of reachable) {
            const dist =
                Math.abs(tile.x - this.player.x) +
                Math.abs(tile.y - this.player.y);

            // nech nie su hned vedla spawn pointu
            if (dist > bestDistance && dist >= 8) {
                bestDistance = dist;
                bestTile = tile;
            }
        }

        // fallback keby bola mapa moc mala/divna
        if (!bestTile && reachable.length > 1) {
            bestTile = reachable[reachable.length - 1];
        }

        if (bestTile) {
            this.grid[bestTile.y][bestTile.x] = 2;
        }
    },

    placeAllyPickup() {
        const reachable = this.getReachableTiles();
        const candidates = [];

        for (const tile of reachable) {
            const isSpawn = tile.x === this.player.x && tile.y === this.player.y;
            if (isSpawn) continue;
            if (this.grid[tile.y][tile.x] !== 0) continue;

            const dist = Math.abs(tile.x - this.player.x) + Math.abs(tile.y - this.player.y);
            candidates.push({ x: tile.x, y: tile.y, dist });
        }

        if (candidates.length === 0) return;

        const farCandidates = candidates.filter(t => t.dist >= 5);
        const pool = farCandidates.length > 0 ? farCandidates : candidates;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const ally = AllyFactory.rand();

        this.grid[pick.y][pick.x] = 3;
        this.allyPickups.set(this.tileKey(pick.x, pick.y), ally);
    },

    placeFusionTerminal() {
        const reachable = this.getReachableTiles();
        const candidates = [];

        for (const tile of reachable) {
            const isSpawn = tile.x === this.player.x && tile.y === this.player.y;
            if (isSpawn) continue;
            if (this.grid[tile.y][tile.x] !== 0) continue;

            const dist = Math.abs(tile.x - this.player.x) + Math.abs(tile.y - this.player.y);
            if (dist >= 3) {
                candidates.push(tile);
            }
        }

        if (candidates.length === 0) return;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        this.grid[pick.y][pick.x] = 4;
    },

    placeShopTerminal() {
        const reachable = this.getReachableTiles();
        const candidates = [];

        for (const tile of reachable) {
            const isSpawn = tile.x === this.player.x && tile.y === this.player.y;
            if (isSpawn) continue;
            if (this.grid[tile.y][tile.x] !== 0) continue;

            const dist = Math.abs(tile.x - this.player.x) + Math.abs(tile.y - this.player.y);
            if (dist >= 3) {
                candidates.push(tile);
            }
        }

        if (candidates.length === 0) return;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        this.grid[pick.y][pick.x] = 5;
    },

    placeEventTiles() {
        const eventTypes = [6, 7, 8];
        for (const eventType of eventTypes) {
            const reachable = this.getReachableTiles();
            const candidates = [];

            for (const tile of reachable) {
                const isSpawn = tile.x === this.player.x && tile.y === this.player.y;
                if (isSpawn) continue;
                if (this.grid[tile.y][tile.x] !== 0) continue;

                const dist = Math.abs(tile.x - this.player.x) + Math.abs(tile.y - this.player.y);
                if (dist >= 3) {
                    candidates.push(tile);
                }
            }

            if (candidates.length === 0) continue;
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            this.grid[pick.y][pick.x] = eventType;
        }
    },

    placeSaveTerminal() {
        const reachable = this.getReachableTiles();
        const candidates = [];

        for (const tile of reachable) {
            const isSpawn = tile.x === this.player.x && tile.y === this.player.y;
            if (isSpawn) continue;
            if (this.grid[tile.y][tile.x] !== 0) continue;

            const dist = Math.abs(tile.x - this.player.x) + Math.abs(tile.y - this.player.y);
            if (dist >= 2) {
                candidates.push(tile);
            }
        }

        if (candidates.length === 0) return;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        this.grid[pick.y][pick.x] = 9;
    },

    applyFloorTheme() {
        let theme = 'green';

        if (this.currentFloor >= 5 && this.currentFloor <= 9) {
            theme = 'blue';
        } else if (this.currentFloor >= 10 && this.currentFloor <= 14) {
            theme = 'red';
        } else if (this.currentFloor >= 15) {
            theme = 'white';
        }

        document.body.setAttribute('data-theme', theme);
    },

    themeRGBA(alpha = 1) {
        const css = getComputedStyle(document.body);
        const color = css.getPropertyValue('--theme-color').trim() || '#00ff00';

        if (color === '#00aaff') return `rgba(0, 170, 255, ${alpha})`;
        if (color === '#ffffff') return `rgba(255, 255, 255, ${alpha})`;
        if (color === '#ff3333') return `rgba(255, 51, 51, ${alpha})`;

        return `rgba(0, 255, 0, ${alpha})`;
    },

    updateFloorUI() {
        const floorEl = document.getElementById('floor-indicator');
        if (floorEl) {
            const formattedFloor = String(this.currentFloor).padStart(2, '0');
            floorEl.textContent = `> LOCATION: THE_MAINFRAME // SECTOR_[${formattedFloor}]/[15]`;
        }

        this.applyFloorTheme();
    },

    init() {
        this.canvas = document.getElementById('map-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextEncounter = 10 + Math.floor(Math.random() * 7);

        // Vygenerujeme prve poschodie
        this.generateFloor(20, 15);
        this.canvas.width = this.grid[0].length * this.tileSize;
        this.canvas.height = this.grid.length * this.tileSize;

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
        const css = getComputedStyle(document.body);
        const themeColor = css.getPropertyValue('--theme-color').trim() || '#00ff00';
        const themeGlow = css.getPropertyValue('--theme-glow').trim() || 'rgba(0,255,0,0.4)';
        const wallBright = this.themeRGBA(1);
        const wallDim = this.themeRGBA(0.28);
        const wallVeryDim = this.themeRGBA(0.12);
        const playerGlow = this.themeRGBA(0.85);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.animationFrame++;

        for (let row = 0; row < grid.length; row++) {
            for (let col = 0; col < grid[row].length; col++) {
                const x = col * tileSize;
                const y = row * tileSize;

                if (grid[row][col] === 1) {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.font = '10px monospace';
                    const shift1 = Math.floor((this.animationFrame + (col * 7) + (row * 3)) / 10);
                    const shift2 = Math.floor((this.animationFrame + (col * 3) + (row * 11)) / 12);
                    const char1 = (shift1 % 2 === 0) ? '1' : '0';
                    const char2 = (shift2 % 2 === 0) ? '0' : '1';
                    const brightness = Math.sin(this.animationFrame * 0.02 + col * 0.5 + row * 0.3);
                    ctx.fillStyle = brightness > 0 ? wallBright : wallDim;
                    ctx.fillText(char1, x + 6, y + 14);
                    ctx.fillText(char2, x + 18, y + 26);

                    ctx.strokeStyle = wallVeryDim;
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x, y, tileSize, tileSize);
                } else if (grid[row][col] === 2) {
                    // Schody / Gateway
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    const pulse = Math.sin(this.animationFrame * 0.1) * 5;
                    ctx.fillStyle = this.themeRGBA(0.5 + Math.sin(this.animationFrame * 0.1) * 0.5);
                    ctx.shadowBlur = 10 + Math.abs(pulse);
                    ctx.shadowColor = themeGlow;

                    ctx.beginPath();
                    ctx.moveTo(x + tileSize / 2, y + 6);
                    ctx.lineTo(x + 6, y + tileSize - 8);
                    ctx.lineTo(x + tileSize - 6, y + tileSize - 8);
                    ctx.closePath();
                    ctx.fill();

                    ctx.shadowBlur = 0;
                } else if (grid[row][col] === 3) {
                    // Ally pickup
                    const ally = this.allyPickups.get(this.tileKey(col, row));
                    const color = this.getAllyColor(ally);

                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.shadowBlur = 14;
                    ctx.shadowColor = color;
                    ctx.fillStyle = color;
                    ctx.font = 'bold 18px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('◆', x + tileSize / 2, y + tileSize / 2);
                    ctx.shadowBlur = 0;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'alphabetic';
                } else if (grid[row][col] === 4) {
                    // Fusion terminal
                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#ffcc33';
                    ctx.fillStyle = '#ffcc33';
                    ctx.font = 'bold 18px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('◇', x + tileSize / 2, y + tileSize / 2);
                    ctx.shadowBlur = 0;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'alphabetic';
                } else if (grid[row][col] === 5) {
                    // Shop terminal
                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#44ff88';
                    ctx.fillStyle = '#44ff88';
                    ctx.font = 'bold 18px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('$', x + tileSize / 2, y + tileSize / 2);
                    ctx.shadowBlur = 0;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'alphabetic';
                } else if (grid[row][col] === 6) {
                    // Data trap
                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#ff3333';
                    ctx.fillStyle = '#ff3333';
                    ctx.font = 'bold 18px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('!', x + tileSize / 2, y + tileSize / 2);
                    ctx.shadowBlur = 0;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'alphabetic';
                } else if (grid[row][col] === 7) {
                    // Memory cache
                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#44ff88';
                    ctx.fillStyle = '#44ff88';
                    ctx.font = 'bold 18px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('+', x + tileSize / 2, y + tileSize / 2);
                    ctx.shadowBlur = 0;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'alphabetic';
                } else if (grid[row][col] === 8) {
                    // Glitch event
                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#cc88ff';
                    ctx.fillStyle = '#cc88ff';
                    ctx.font = 'bold 18px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('?', x + tileSize / 2, y + tileSize / 2);
                    ctx.shadowBlur = 0;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'alphabetic';
                } else if (grid[row][col] === 9) {
                    // Save terminal
                    ctx.fillStyle = '#020205';
                    ctx.fillRect(x, y, tileSize, tileSize);

                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#00ffff';
                    ctx.fillStyle = '#00ffff';
                    ctx.font = 'bold 18px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('S', x + tileSize / 2, y + tileSize / 2);
                    ctx.shadowBlur = 0;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'alphabetic';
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
            ctx.shadowColor = playerGlow;

            ctx.fillStyle = themeColor;
            ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
            ctx.shadowBlur = 0;

            ctx.fillStyle = '#000000';
            ctx.font = 'bold 14px monospace';
            ctx.fillText('$', px + tileSize / 2 - 4, py + tileSize / 2 + 5);
        } else {
            ctx.strokeStyle = wallDim;
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
        }
    },

    bindKeys() {
        if (this._keysBound) return;
        this._keysBound = true;

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (typeof closeSaveTerminal === 'function') {
                    closeSaveTerminal();
                }
                if (typeof closeFusionTerminal === 'function') {
                    closeFusionTerminal();
                }
                if (typeof closeShopTerminal === 'function') {
                    closeShopTerminal();
                }
                if (typeof closeHelpOverlay === 'function') {
                    closeHelpOverlay();
                }
                return;
            }

            const helpOverlay = document.getElementById('help-overlay');
            if (helpOverlay && helpOverlay.classList.contains('show')) {
                return;
            }

            if (typeof gs !== 'undefined') {
                if ((e.key === 'q' || e.key === 'Q') && (gs.phase === 'map' || gs.phase === 'player')) {
                    e.preventDefault();
                    if (typeof switchAlly === 'function') {
                        switchAlly();
                    }
                    return;
                }

                if (gs.phase !== 'map') return;
            }

            if (e.key === 'f' || e.key === 'F') {
                e.preventDefault();
                const currentTile = this.grid[this.player.y] ? this.grid[this.player.y][this.player.x] : null;
                if (currentTile === 4) {
                    if (typeof openFusionTerminal === 'function') {
                        openFusionTerminal();
                    } else {
                        console.error('openFusionTerminal is not defined');
                    }
                } else if (typeof log === 'function') {
                    log('system', 'FUSION_DENIED: NO_TERMINAL_HERE');
                }
                return;
            }

            if (e.key === 'e' || e.key === 'E' || e.key === 's' || e.key === 'S') {
                const currentTile = this.grid[this.player.y] ? this.grid[this.player.y][this.player.x] : null;
                if (currentTile === 9) {
                    e.preventDefault();
                    if (typeof openSaveTerminal === 'function') {
                        openSaveTerminal();
                    } else {
                        console.error('openSaveTerminal is not defined');
                    }
                    return;
                }

                if ((e.key === 'e' || e.key === 'E') && currentTile === 5) {
                    e.preventDefault();
                    if (typeof openShopTerminal === 'function') {
                        openShopTerminal();
                    } else {
                        console.error('openShopTerminal is not defined');
                    }
                    return;
                }
            }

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
        const tile = (this.grid[nextY] && typeof this.grid[nextY][nextX] !== 'undefined')
            ? this.grid[nextY][nextX]
            : null;

        if (nextY >= 0 && nextY < this.grid.length &&
            nextX >= 0 && nextX < this.grid[nextY].length &&
            (tile === 0 || tile === 2 || tile === 3 || tile === 4 || tile === 5 || tile === 6 || tile === 7 || tile === 8 || tile === 9)) {

            this.player.x = nextX;
            this.player.y = nextY;
            if (typeof advanceSystemPhase === 'function') {
                advanceSystemPhase();
            }

            // Ak stupil na schody (2), prejdeme na dalsie poschodie
            if (tile === 2) {
                this.currentFloor++;
                if (this.currentFloor > 15) this.currentFloor = 15; // cap at floor 15 (was 10)
                
                // Synchronizácia s gs.floor pre dalsiu logiku
                if (typeof gs !== 'undefined') {
                    gs.floor = this.currentFloor;
                }
                
                this.updateFloorUI();
                this.generateFloor(20, 15);
                this.canvas.width = this.grid[0].length * this.tileSize;
                this.canvas.height = this.grid.length * this.tileSize;
                this.steps = 0;

                const bossFloors = new Set([5, 10, 15]);
                if (bossFloors.has(this.currentFloor) && !this.defeatedBossFloors.has(this.currentFloor)) {
                    startBattle(this.currentFloor);
                    return;
                }

                if (typeof window.mediator !== 'undefined') {
                    window.mediator.broadcast('SYSTEM_LOG', { msg: `INFRASTRUCTURE LEAP: ENTERING FLOOR_${this.currentFloor}` });
                }
                return;
            }

            if (tile === 3) {
                const key = this.tileKey(nextX, nextY);
                const newAlly = this.allyPickups.get(key) || AllyFactory.rand();

                if (!Array.isArray(gs.allies)) {
                    gs.allies = [];
                }

                gs.allies.push(newAlly);
                if (!gs.ally) {
                    gs.ally = newAlly;
                    gs.activeAllyIndex = gs.allies.length - 1;
                }

                this.allyPickups.delete(key);
                this.grid[nextY][nextX] = 0;

                if (typeof log === 'function') {
                    log('system', `ALLY_PROCESS ACQUIRED: ${newAlly.name} [${newAlly.type}]`);
                }
                gs.notify();
            }

            if (tile === 4) {
                if (typeof openFusionTerminal === 'function') {
                    openFusionTerminal();
                } else {
                    console.error('openFusionTerminal is not defined');
                }
                return;
            }

            if (tile === 5) {
                if (typeof openShopTerminal === 'function') {
                    openShopTerminal();
                } else {
                    console.error('openShopTerminal is not defined');
                }
                return;
            }

            if (tile === 9) {
                if (typeof openSaveTerminal === 'function') {
                    openSaveTerminal();
                } else {
                    console.error('openSaveTerminal is not defined');
                }
                return;
            }

            if (tile === 6 || tile === 7 || tile === 8) {
                let eventCommand = null;
                if (tile === 6) eventCommand = new DataTrapCommand();
                if (tile === 7) eventCommand = new MemoryCacheCommand();
                if (tile === 8) eventCommand = new GlitchEventCommand();

                this.grid[nextY][nextX] = 0;

                let result = null;
                if (eventCommand && typeof eventCommand.execute === 'function') {
                    result = eventCommand.execute(gs);
                }

                if (result && result.startedBattle) {
                    return;
                }
            }

            this.steps++;
            this.checkEncounter();
        }
    },

    checkEncounter() {
        const blockingOverlayOpen = ['fusion-overlay', 'shop-overlay', 'save-overlay', 'help-overlay']
            .some(id => {
                const el = document.getElementById(id);
                return el && el.classList.contains('show');
            });
        if (blockingOverlayOpen) return;

        if (this.steps >= this.nextEncounter) {
            this.steps = 0;
            this.nextEncounter = 10 + Math.floor(Math.random() * 7);
            startBattle();
        }
    }
};
