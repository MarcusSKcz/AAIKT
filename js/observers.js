class Observers {
    update(gameState) {
        // prázdna — podtriedy ju prepíšu
    }
}

class PlayerObserver extends Observers {
    update(gs) {
        const p = gs.player;
        const pct = p.hp / p.mhp * 100;
        const hwOptions = document.getElementById('hardware-options');
        if (hwOptions && hwOptions.style.display === 'block') return;
        const allowed = p.getAvailableSkills ? p.getAvailableSkills() : ['attack', 'skill', 'heal', 'guard'];

        document.getElementById('p-hp-bar').style.width = pct + '%';
        document.getElementById('p-hp-txt').textContent = p.hp + '/' + p.mhp;
        document.getElementById('p-sp-bar').style.width = (p.sp / p.msp * 100) + '%';
        document.getElementById('p-sp-txt').textContent = p.sp + '/' + p.msp;
        const hwBtn = document.getElementById('btn-hardware-menu');
        if (hwBtn) hwBtn.style.display = '';
        const skillBtn = document.getElementById('btn-skill');
        if (skillBtn) {
            skillBtn.style.display = allowed.includes('skill') ? '' : 'none';
            skillBtn.textContent = `> inject_fire_agi.sh (${p.hardware ? p.hardware.name : 'RIG'})`;
            skillBtn.disabled = p.sp < 6 || gs.phase !== 'player';
        }
        const zioBtn = document.getElementById('btn-zio');
        if (zioBtn) {
            zioBtn.style.display = allowed.includes('zio_skill') ? '' : 'none';
            zioBtn.textContent = '> inject_electro_zio.sh';
            zioBtn.disabled = p.sp < 6 || gs.phase !== 'player';
        }
        document.getElementById('btn-heal').disabled  = p.sp < 4 || gs.phase !== 'player';
        document.getElementById('btn-attack').disabled = gs.phase !== 'player';
        document.getElementById('btn-guard').disabled  = gs.phase !== 'player';
    }
}

class EnemyObserver extends Observers {
    update(gs) {
        if (!gs.enemy) return;
        const e = gs.enemy;
        const maxHp = e.mhp || e.maxHp || 1;
        const pct = e.hp / maxHp * 100;

        const nameEl = document.getElementById('e-name-txt');
        if (nameEl) {
            nameEl.textContent = `${e.name} [${(e.type || 'UNKNOWN').toUpperCase()}]`;
        }

        const hpTxtEl = document.getElementById('e-hp-txt');
        if (hpTxtEl) {
            hpTxtEl.textContent = `INTEGRITY: ${e.hp}/${maxHp}`;
        }

        const hpBarEl = document.getElementById('e-hp-bar');
        if (hpBarEl) {
            hpBarEl.style.width = pct + '%';
        }

        const asciiEl = document.getElementById('enemy-ascii-art');
        if (asciiEl && e.ascii) {
            asciiEl.textContent = e.ascii;
        }
    }
}

class TurnObserver extends Observers {
    update(gs) {
        const txt = document.getElementById('turn-text');

        if (gs.phase === 'player') {
            txt.textContent = 'YOUR TURN';
        } else if (gs.phase === 'enemy') {
            txt.textContent = 'ENEMY TURN';
        } else if (gs.phase === 'win') {
            txt.textContent = 'VICTORY!';
        } else if (gs.phase === 'lose') {
            txt.textContent = 'DEFEATED';
        }
    }
}

class PhaseObserver extends Observers {
    update(gs) {
        const mapCanvas = document.getElementById('map-canvas');
        const battleContainer = document.getElementById('battle-container');

        if (gs.phase === 'map') {
            if (mapCanvas) mapCanvas.style.display = 'block';
            if (battleContainer) battleContainer.style.display = 'none';
        } else if (gs.phase === 'player' || gs.phase === 'enemy' || gs.phase === 'win' || gs.phase === 'lose') {
            if (mapCanvas) mapCanvas.style.display = 'none';
            if (battleContainer) battleContainer.style.display = 'block';
        }
    }
}
