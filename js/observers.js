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
        const scanBtn = document.getElementById('btn-scan');
        if (scanBtn) {
            scanBtn.disabled = gs.phase !== 'player';
        }
        const negotiateBtn = document.getElementById('btn-negotiate');
        if (negotiateBtn) {
            negotiateBtn.disabled = gs.phase !== 'player';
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

        const coreEl = document.getElementById('enemy-display-core');
        if (coreEl) {
            let weakEl = document.getElementById('e-weakness-txt');
            if (!weakEl) {
                weakEl = document.createElement('div');
                weakEl.id = 'e-weakness-txt';
                coreEl.appendChild(weakEl);
            }

            let statusEl = document.getElementById('e-status-txt');
            if (!statusEl) {
                statusEl = document.createElement('div');
                statusEl.id = 'e-status-txt';
                coreEl.appendChild(statusEl);
            }

            const weakness = String(e.weakness || e.weak || 'none').toUpperCase();
            weakEl.textContent = e.scanned ? `WEAKNESS: ${weakness}` : 'WEAKNESS: UNKNOWN';
            const statusText = typeof StatusDecoratorManager !== 'undefined'
                ? StatusDecoratorManager.getStatusText(gs.enemy)
                : 'CLEAN';
            statusEl.textContent = `STATUS: ${statusText}`;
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

class AllyObserver extends Observers {
    update(gs) {
        const allyEl = document.getElementById('ally-status');
        if (!allyEl) return;

        const total = Array.isArray(gs.allies) ? gs.allies.length : 0;
        if (!gs.ally || total === 0) {
            allyEl.classList.remove('fused-ally');
            allyEl.textContent = 'ALLY_PROCESS: NONE | Q: switch ally';
            return;
        }

        let idx = Number.isFinite(gs.activeAllyIndex) ? gs.activeAllyIndex : 0;
        if (idx < 0) idx = 0;
        if (idx >= total) idx = total - 1;
        const fusedSuffix = gs.ally.fused ? ' FUSED' : '';
        if (gs.ally.fused) {
            allyEl.classList.add('fused-ally');
        } else {
            allyEl.classList.remove('fused-ally');
        }
        allyEl.textContent = `ALLY_PROCESS: ${gs.ally.name} [${gs.ally.type}]${fusedSuffix} (${idx + 1}/${total}) | Q: switch ally`;
    }
}

class CompendiumObserver extends Observers {
    update(gs) {
        const compEl = document.getElementById('compendium-status');
        if (!compEl) return;

        const comp = gs.compendium instanceof Map ? gs.compendium : new Map();
        const total = comp.size;
        let bosses = 0;
        for (const entry of comp.values()) {
            if (entry && entry.boss) bosses++;
        }

        if (bosses > 0) {
            compEl.textContent = `COMPENDIUM: ${total} ENTRIES / BOSS DATA: ${bosses}`;
            return;
        }
        compEl.textContent = `COMPENDIUM: ${total} ENTRIES`;
    }
}

class AlignmentObserver extends Observers {
    update(gs) {
        const alignmentEl = document.getElementById('alignment-status');
        if (!alignmentEl) return;

        const alignment = gs.alignment || { order: 0, chaos: 0, null: 0 };
        const order = Number(alignment.order) || 0;
        const chaos = Number(alignment.chaos) || 0;
        const nul = Number(alignment.null) || 0;

        let route = 'NULL';
        if (order > chaos && order > nul) {
            route = 'ORDER';
        } else if (chaos > order && chaos > nul) {
            route = 'CHAOS';
        }

        alignmentEl.textContent = `ALIGNMENT: ORDER ${order} / CHAOS ${chaos} / NULL ${nul} | ROUTE: ${route}`;
    }
}

class SystemPhaseObserver extends Observers {
    update(gs) {
        const el = document.getElementById('system-phase-status');
        if (!el) return;

        const phase = Number(gs.systemPhase) || 0;
        let label = `PHASE_${phase}`;
        if (phase === 0) label = 'NEW';
        if (phase === 4) label = 'HALF';
        if (phase === 8) label = 'FULL';

        el.textContent = `SYSTEM_PHASE: ${phase}/8 [${label}]`;
    }
}

class CreditsObserver extends Observers {
    update(gs) {
        const el = document.getElementById('credits-status');
        if (!el) return;
        el.textContent = `CACHE_CREDITS: ${gs.credits || 0}`;
    }
}
