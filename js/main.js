const gs  = new GameState();
const ctx = new BattleContext();

gs.attach(new PlayerObserver());
gs.attach(new EnemyObserver());
gs.attach(new TurnObserver());
gs.attach(new PhaseObserver());
window.mediator = new CyberGridMediator(gs);

function log(type, msg) {
    const panel = document.getElementById('log-panel');
    if (!panel) return;
    const el = document.createElement('div');
    el.className = 'log-entry log-' + type;
    el.textContent = msg;
    panel.appendChild(el);
    panel.scrollTop = panel.scrollHeight;
}

function showOverlay(win) {
    const ttl = document.getElementById('overlay-title');
    const sub = document.getElementById('overlay-sub');
    const overlay = document.getElementById('overlay');
    if (!ttl || !sub || !overlay) return;
    ttl.textContent = win ? 'VICTORY!' : 'DEFEATED';
    ttl.style.color = win ? '#e8c84a' : '#e84a4a';
    sub.textContent = win ? 'Shadow eliminated.' : 'Connection lost. Retry?';
    overlay.classList.add('show');
}

function drawPlayer() {
    const canvas = document.getElementById('player-sprite');
    if (!canvas) return; // ⚡ BEZPEČNOSTNÁ POISTKA: Ak canvas neexistuje, vyskoč z funkcie

    const c = canvas.getContext('2d');
    c.clearRect(0, 0, 60, 80);

    c.fillStyle = '#111';
    c.fillRect(20, 0, 20, 6);

    c.fillStyle = '#c8845a';
    c.fillRect(20, 6, 20, 14);

    c.fillStyle = '#e84a4a';
    c.fillRect(20, 10, 8, 4);
    c.fillRect(32, 10, 8, 4);
    c.fillStyle = '#111';
    c.fillRect(28, 11, 4, 2);

    c.fillStyle = '#111';
    c.fillRect(16, 20, 28, 40);

    c.fillStyle = '#222';
    c.fillRect(22, 20, 16, 8);

    c.fillStyle = '#0a0a0a';
    c.fillRect(6, 20, 10, 35);
    c.fillRect(44, 20, 10, 35);

    c.fillStyle = '#0a0a0a';
    c.fillRect(18, 60, 10, 18);
    c.fillRect(32, 60, 10, 18);

    c.fillStyle = '#333';
    c.fillRect(16, 74, 14, 6);
    c.fillRect(30, 74, 14, 6);
}

function newBattle() {
    gs.player.hp = gs.player.mhp;
    gs.player.sp = gs.player.msp;
    startBattle();
}

function startBattle() {
    drawPlayer();
    gs.guardActive = false;
    gs.enemy = EnemyFactory.rand();

    if (gs.enemy) {
        gs.enemy.mhp = 15;
        gs.enemy.hp = 15;
        gs.enemy.maxHp = 15;
        gs.enemy.atk = typeof gs.enemy.atk !== 'undefined' ? gs.enemy.atk : 2;
        gs.enemy.name = gs.enemy.name || "CORRUPTED BYTE";
        gs.enemy.weakness = gs.enemy.weakness || "ELEC";
    }

    gs.alreadyGotOneMore = false;
    gs.commandHistory = [];
    gs.notifyMessage = '> ENCOUNTER_LOG: GLITCH DETECTED';
    gs.notify();
    log('system', '▶ A SHADOW APPEARED!');
    gs.setState('player');
}

function act(type) {
    if (gs.phase !== 'player') return;

    const allowed = gs.player.getAvailableSkills ? gs.player.getAvailableSkills() : ['attack', 'skill', 'heal', 'guard'];
    if (!allowed.includes(type)) return;

    let strategy;
    switch (type) {
    case 'attack': strategy = new AttackAction(); break;
    case 'skill': strategy = new CSkillAction(); break;
    case 'zio_skill': strategy = new ZioSkillAction(); break;
    case 'heal': strategy = new HealAction(); break;
    case 'guard': strategy = new GuardAction(); break;
    default: return;
    }

    const prevEnemyHp = gs.enemy ? gs.enemy.hp : 0;
    const cmd = new BattleCommand(strategy, gs.player, gs.enemy, gs, ctx);
    const result = cmd.execute();
    gs.commandHistory.push(cmd);

    const dmgDone = gs.enemy ? Math.max(0, prevEnemyHp - gs.enemy.hp) : 0;

    if (gs.enemy && dmgDone > 0) {
        gs.enemy.hp = Math.max(0, gs.enemy.hp);
    }

    if (gs.enemy && gs.enemy.canClone && gs.enemy.hp <= (gs.enemy.maxHp / 2) && !gs.enemy.hasCloned) {
        try {
            gs.enemy.hasCloned = true;
            const clone = (typeof gs.enemy.clone === 'function') ? gs.enemy.clone() : null;
            if (clone) {
                gs.spawnedClone = clone;
                console.log(`⚠️ SMT REPLICATION: ${gs.enemy.name} spawned backup ${clone.name}`);
                if (typeof window.mediator !== 'undefined') {
                    window.mediator.broadcast('SYSTEM_LOG', { msg: `> WARNING: REPLICATION CELL GENERATED` });
                }
            }
        } catch (e) {
            console.error('Clone creation failed', e);
        }
    }

    if (gs.enemy && gs.enemy.hp <= 0) {
        const enemyWindow = document.getElementById('enemy-view-window');
        const enemyAscii = document.getElementById('enemy-ascii-art');
     
        document.querySelectorAll('.cmd-btn').forEach(btn => { 
            if (btn) btn.disabled = true; 
        }); 

        if (enemyAscii && enemyAscii.textContent) {
            let originalText = enemyAscii.textContent;
            let iterations = 0;
            const maxIterations = 8;
     
            const dissolveInterval = setInterval(() => {
                iterations++;
                if (!enemyAscii || !enemyAscii.textContent) { 
                    clearInterval(dissolveInterval); 
                    return; 
                }
                let textArray = originalText.split("");
                for (let i = 0; i < textArray.length; i++) {
                    if (textArray[i] === '\n') continue; 
                    if (Math.random() < (iterations / maxIterations)) {
                        const glitchChars = ['0', '1', 'X', '·', ' '];
                        textArray[i] = glitchChars[Math.floor(Math.random() * glitchChars.length)];
                    }
                }
                enemyAscii.textContent = textArray.join("");
                if (iterations >= maxIterations) {
                    clearInterval(dissolveInterval);
                }
            }, 30);
        }

        if (gs.enemy.canClone && gs.spawnedClone && gs.enemy !== gs.spawnedClone) {  
            if (window.mediator) {  
                try { window.mediator.broadcast('SYSTEM_LOG', { msg: `> REPLICATING THREAD...` }); } catch (e) {}  
            }  
      
            if (enemyWindow) {
                enemyWindow.style.transition = "all 0.3s ease";
                enemyWindow.style.opacity = "0.1";
                enemyWindow.style.transform = "scale(0.9) skewX(10deg)";
            }

            setTimeout(() => {
                gs.enemy = gs.spawnedClone;  
                gs.spawnedClone = null;  

                if (enemyAscii) enemyAscii.textContent = gs.enemy.ascii;
                const nameElement = document.getElementById('e-name-txt');
                if (nameElement) nameElement.textContent = gs.enemy.name;

                if (enemyWindow) {
                    enemyWindow.style.opacity = "1";
                    enemyWindow.style.transform = "scale(1)";
                    enemyWindow.style.transition = "";
                }

                document.querySelectorAll('.cmd-btn').forEach(btn => { 
                    if (btn) btn.disabled = false; 
                });

                if (window.mediator) {  
                    try { window.mediator.broadcast('SYSTEM_LOG', { msg: `> NEW REPLICA ACTIVE: ${gs.enemy.name}` }); } catch (e) {}  
                }  

                gs.notify();  
                gs.setState('enemy'); 
            }, 400);

            return; 
        } else {
            if (window.mediator) {
                try { window.mediator.broadcast('SYSTEM_LOG', { msg: `> CORE MELTDOWN: ${gs.enemy.name} CRITICAL FAILURE.` }); } catch (e) {}
            }

            if (enemyWindow) {
                enemyWindow.style.transition = "all 0.4s ease";
                enemyWindow.style.transform = "scale(0)";
                enemyWindow.style.opacity = "0";
            }

            setTimeout(() => {
                if (enemyWindow) {
                    enemyWindow.style.transform = "";
                    enemyWindow.style.opacity = "";
                    enemyWindow.style.transition = "";
                }
                triggerBattleEndScreen(true); 
            }, 500);

            return; 
        }
    }

    if (gs.notifyMessage) {
        const txt = document.getElementById('turn-text');
        if (txt) txt.textContent = gs.notifyMessage;
    }
    gs.notify();

    if (dmgDone > 0) {
        if (typeof window.mediator !== 'undefined') {
            setTimeout(() => {
                window.mediator.broadcast('PLAYER_ATTACK_SUCCESS', { msg: `> HIT: ${dmgDone} DAMAGE` });
            }, 30);
        }
    }

    if (result && result.isWeak && !gs.alreadyGotOneMore) {
        gs.alreadyGotOneMore = true;
        window.mediator.broadcast('ONE_MORE');
        return;
    }

    gs.alreadyGotOneMore = false;
    gs.setState('enemy');
}

function enemyTurn() {
    if (gs.phase !== 'enemy') return;

    if (gs.enemy && gs.enemy.canClone && gs.enemy.hp < (gs.enemy.mhp / 2) && Math.random() < 0.35) {
        const malwareClone = (typeof gs.enemy.clone === 'function') ? gs.enemy.clone() : null;

        if (malwareClone) {
            malwareClone.hp = Math.floor(gs.enemy.hp / 2);
            gs.enemy.hp = Math.floor(gs.enemy.hp / 2);
            malwareClone.name = `${gs.enemy.name}_[CLONE.sys]`;

            if (Array.isArray(gs.enemies)) {
                gs.enemies.push(malwareClone);
            } else {
                gs.spawnedClone = malwareClone;
            }

            window.mediator.broadcast('REPLICATION_ALERT', { name: gs.enemy.name });
            log('system', `▶ ${gs.enemy.name} replicated into ${malwareClone.name}`);
            gs.notify();

            setTimeout(() => {
                gs.setState('player');
            }, 1500);
            return;
        }
    }

    const prevHp = gs.player.hp;
    ctx.execute(gs.enemy.aiStrategy, gs.enemy, gs.player, gs);
    let dmg = Math.max(0, prevHp - gs.player.hp);
    if (gs.guardActive) {
        dmg = Math.floor(dmg * 0.3);
        gs.player.hp = Math.max(0, prevHp - dmg);
    }

    if (gs.player.hp <= 0) {
        gs.setState('lose');
        endBattleScene('CRITICAL ERROR: HOST SYSTEM COMPROMISED');
        return;
    }

    if (gs.notifyMessage) {
        const txt = document.getElementById('turn-text');
        if (txt) txt.textContent = '> ENEMY ACTION: ' + gs.enemy.name + ' counters!';
    }
    gs.notify();
    window.mediator.broadcast('DAMAGE_TAKEN', { dmg: dmg });

    setTimeout(() => {
        gs.setState('player');
        gs.guardActive = false;
        gs.alreadyGotOneMore = false;
        const txt = document.getElementById('turn-text');
        if (txt) txt.textContent = '> SELECT NEXT COMMAND';
    }, 1200);
}

function doEnemy() {
    enemyTurn();
}

function endBattleScene(message) {
    const txt = document.getElementById('turn-text');
    if (txt) txt.textContent = '> ' + message;
    setTimeout(() => {
        gs.setState('map');
    }, 1200);
}

function triggerBattleEndScreen(isVictory) {
    let mythEndScreen = document.getElementById('myth-pure-end-screen');
    if (mythEndScreen) mythEndScreen.remove();

    const currentThemeColor = document.documentElement.style.getPropertyValue('--theme-color') || "#00ff00";
    const finalColor = isVictory ? currentThemeColor : "#ff0000";

    mythEndScreen = document.createElement('div');
    mythEndScreen.id = 'myth-pure-end-screen';
    mythEndScreen.style.position = "fixed";
    mythEndScreen.style.top = "0";
    mythEndScreen.style.left = "0";
    mythEndScreen.style.width = "100vw";
    mythEndScreen.style.height = "100vh";
    mythEndScreen.style.backgroundColor = "rgba(6, 6, 12, 0.98)"; 
    mythEndScreen.style.display = "flex";
    mythEndScreen.style.flexDirection = "column";
    mythEndScreen.style.justifyContent = "center";
    mythEndScreen.style.alignItems = "center";
    mythEndScreen.style.zIndex = "999999"; 
    mythEndScreen.style.fontFamily = "'Courier New', monospace";
    mythEndScreen.style.color = finalColor;

    const title = isVictory ? `▲ TARTARUS_FLOOR_${gs.floor || 1}_CLEAR.EXE ▲` : "▼ SYSTEM_FATAL_FAILURE.SYS ▼";
    const rewards = isVictory ? `+50xp Cached Data\nTartarus Progress: ${gs.floor || 1}/15` : "Core Status: Terminated";
    const message = isVictory ? 'Hostile threat successfully purged. Access to next memory sector granted.' : 'Your sector connection has been severed.';

    mythEndScreen.innerHTML = `
        <div id="myth-end-card" style="text-align: center; padding: 30px; background: #000; border-radius: 4px; max-width: 450px; width: 85%;">
            <h1 id="myth-end-title" style="margin-top: 0; font-size: 1.3rem;">${title}</h1>
            <p style="color: #ffffff; font-size: 0.9rem; opacity: 0.85; margin: 15px 0; line-height: 1.4;">
                ${message}
            </p>
            <pre id="myth-end-rewards" style="border: 1px dashed #ffffff; padding: 12px; color: #ffffff; background: rgba(15, 15, 25, 0.6); font-size: 0.85rem; text-align: left; margin: 20px 0; white-space: pre-wrap;">${rewards}</pre>
            <button id="myth-close-btn" style="background: #000; border: 1px solid #ffffff; padding: 10px 25px; cursor: pointer; font-family: inherit; font-weight: bold; text-transform: uppercase; transition: all 0.2s;">
                [ Proceed into Mainframe ]
            </button>
        </div>
    `;

    document.body.appendChild(mythEndScreen);
    const endCard = document.getElementById('myth-end-card');
    const endTitle = document.getElementById('myth-end-title');
    const endRewards = document.getElementById('myth-end-rewards');
    const closeBtn = document.getElementById('myth-close-btn');
    if (endCard) {
        endCard.style.border = `1px solid ${finalColor}`;
        endCard.style.boxShadow = `0 0 20px ${finalColor}`;
    }
    if (endTitle) endTitle.style.textShadow = `0 0 10px ${finalColor}`;
    if (endRewards) endRewards.style.borderColor = finalColor;
    if (closeBtn) {
        closeBtn.style.color = finalColor;
        closeBtn.style.borderColor = finalColor;
        closeBtn.style.boxShadow = `0 0 5px ${finalColor}`;
    }

    document.getElementById('myth-close-btn').addEventListener('click', () => {
        mythEndScreen.remove();
        document.querySelectorAll('.cmd-btn').forEach(btn => { 
            if (btn) btn.disabled = false; 
        });

        if (typeof showOverlay === 'function') {
            showOverlay(true); 
        }
        
        if (typeof gs !== 'undefined' && typeof gs.setState === 'function') {
            gs.setState('map');
        }
    });
}

function toggleHardwareMenu() {
    if (gs.phase !== 'player') return;
    document.getElementById('main-battle-menu').style.display = 'none';
    document.getElementById('hardware-options').style.display = 'block';
    document.getElementById('turn-text').textContent = '> MIGRATION_MODE: SELECT DESTINATION HARDWARE RIG';
}

function cancelHardwareMenu() {
    document.getElementById('hardware-options').style.display = 'none';
    document.getElementById('main-battle-menu').style.display = 'block';
    gs.notify();
    document.getElementById('turn-text').textContent = '> SELECT NEXT COMMAND';
}

function selectHardware(type) {
    if (type === 'thermal') {
        gs.player.switchHardware(new ThermalRig());
    } else if (type === 'tesla') {
        gs.player.switchHardware(new TeslaCore());
    }

    window.mediator.broadcast('RIG_SWAP', { name: gs.player.hardware.name });
    document.getElementById('hardware-options').style.display = 'none';
    document.getElementById('main-battle-menu').style.display = 'block';
    gs.notify();
}

function undoLastAction() {
    if (!gs.commandHistory || gs.commandHistory.length === 0 || gs.phase !== 'player') return;
    const lastCmd = gs.commandHistory.pop();
    lastCmd.undo();
}

function updateTartarusTheme() {
    try {
        if (typeof gs === 'undefined') {
            document.body.setAttribute('data-theme', 'green');
            return;
        }
        const floor = (gs && typeof gs.floor === 'number' && !isNaN(gs.floor)) ? gs.floor : 1;

        if (floor >= 1 && floor <= 5) {
            document.body.setAttribute('data-theme', 'green');
        } else if (floor >= 6 && floor <= 10) {
            document.body.setAttribute('data-theme', 'blue');
        } else if (floor >= 11 && floor <= 14) {
            document.body.setAttribute('data-theme', 'red');
        } else if (floor >= 15) {
            document.body.setAttribute('data-theme', 'white');
        }
    } catch (e) {
        console.error("🚨 Theme trigger error:", e);
        document.body.setAttribute('data-theme', 'green');
    }
}

// Global hooks
var TartarusThemeContext = {
    execute: function() {
        updateTartarusTheme();
    }
};

window.updateTartarusTheme = updateTartarusTheme;
window.TartarusThemeContext = TartarusThemeContext;

window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'h' && gs.phase === 'player') {
        if (gs.player.hardware instanceof ThermalRig) {
            gs.player.switchHardware(new TeslaCore());
        } else {
            gs.player.switchHardware(new ThermalRig());
        }
        window.mediator.broadcast('RIG_SWAP', { name: gs.player.hardware.name });
    }
});

const enemyWindowHTML = `<div id="enemy-view-window" class="terminal-box"></div>`;
void enemyWindowHTML;

const eViewWin = document.getElementById('enemy-view-window');
if (eViewWin) {
    eViewWin.style.color = '';
    eViewWin.style.borderColor = '';
    eViewWin.style.boxShadow = '';
}

// INITIALIZATION RUNTIME FLOW
gs.floor = 1;
updateTartarusTheme();
gs.setState('map');
MAP.init();
