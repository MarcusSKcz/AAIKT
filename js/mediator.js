class CyberGridMediator {
  constructor(gameState) {
    this.gs = gameState;
  }

  broadcast(event, data) {
    const turnText = document.getElementById('turn-text');
    const gameViewport = document.getElementById('game-viewport') || document.body;
    const battleContainer = document.getElementById('battle-container') || gameViewport;
    const enemyWindow = document.getElementById('enemy-view-window');

    switch (event) {
      case 'ONE_MORE':
        if (turnText) turnText.textContent = "> !!! ONE MORE !!! THREAD INJECTED SUCCESSFULLY.";
        if (gameViewport) {
          gameViewport.style.borderColor = '#00ff00';
          gameViewport.style.boxShadow = '0 0 20px #00ff00';
          setTimeout(() => {
            gameViewport.style.borderColor = '';
            gameViewport.style.boxShadow = '';
          }, 250);
        }
        break;

      case 'DAMAGE_TAKEN':
        if (turnText && data?.dmg !== undefined)
          turnText.textContent = `> WARNING: MALWARE INTRUSION detected. Integrity -${data.dmg}`;
        else if (turnText)
          turnText.textContent = "> WARNING: MALWARE INTRUSION detected.";

        // Shake efekt celého viewportu
        const bCont = document.getElementById('battle-container') || document.getElementById('game-viewport');
        if (bCont) {
          bCont.classList.add('shake-effect');
          setTimeout(() => bCont.classList.remove('shake-effect'), 350);
        }

        // Červený blik na horné okno nepriateľa
        const eWinBox = document.getElementById('enemy-view-window');
        if (eWinBox) {
          eWinBox.classList.add('enemy-attack-flash');
          setTimeout(() => eWinBox.classList.remove('enemy-attack-flash'), 350);
        }
        break;

      case 'PLAYER_ATTACK_SUCCESS':
        if (turnText && data?.msg !== undefined) turnText.textContent = data.msg;

        // Azúrový blik na horné okno nepriateľa
        const eWinBoxCyan = document.getElementById('enemy-view-window');
        if (eWinBoxCyan) {
          eWinBoxCyan.classList.add('player-attack-flash');
          setTimeout(() => eWinBoxCyan.classList.remove('player-attack-flash'), 300);
        }
        break;

      case 'RIG_SWAP':
        if (turnText && data) turnText.textContent = `> SYSTEM: HARDWARE RECONFIGURED TO [${data.name}]`;
        break;

      case 'REPLICATION_ALERT':
        if (turnText && data) turnText.textContent = `> ALERT: ${data.name} SPLIT ITS PROCESS! NEW THREAD DETECTED.`;
        if (gameViewport) {
          gameViewport.style.borderColor = '#ffff00';
          gameViewport.style.boxShadow = '0 0 20px #ffff00';
          setTimeout(() => {
            gameViewport.style.borderColor = '';
            gameViewport.style.boxShadow = '';
          }, 300);
        }
        break;

      case 'SYSTEM_LOG':
        if (turnText && data && data.msg) turnText.textContent = data.msg;
        break;

      default:
        break;
    }
  }
}
