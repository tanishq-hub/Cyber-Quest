/**
 * CYBERQUEST ARENA — GLOBAL APPLICATION CONTROLLER
 * Synchronizes Team HUD (Team Name, Lab Number, Score, Hackathon Timer),
 * manages mobile navbar, cyber canvas background, and toast notifications.
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initCyberCanvas();
  initGlobalAudioTriggers();
  syncHUDTeamStats();
  initHackathonTimer();
});

/**
 * Initializes and binds the responsive navbar & HUD controls
 */
function initNavbar() {
  const toggleBtn = document.querySelector('.mobile-nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      if (window.GameEngine) window.GameEngine.playSound('click');
    });
  }

  // Audio Toggle Button in HUD
  const soundBtn = document.getElementById('sound-toggle-btn');
  if (soundBtn && window.GameEngine) {
    const updateIcon = () => {
      soundBtn.innerHTML = window.GameEngine.soundEnabled ? '🔊' : '🔇';
      soundBtn.title = window.GameEngine.soundEnabled ? 'Audio: Enabled' : 'Audio: Muted';
    };
    updateIcon();

    soundBtn.addEventListener('click', () => {
      const isEnabled = window.GameEngine.toggleSound();
      updateIcon();
      showToast('AUDIO SYSTEM', isEnabled ? 'Cyber audio synthesizer enabled' : 'Audio muted', 'info');
    });
  }

  // Reset Progress Button (if present in nav or dashboard)
  const resetBtns = document.querySelectorAll('.btn-reset-progress');
  resetBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (confirm('⚠️ WARNING: This will reset your team\'s solved missions and score back to 0. Are you sure?')) {
        window.GameEngine.resetProgress();
        syncHUDTeamStats();
        showToast('PROGRESS RESET', 'Team mission progress and score reset to 0.', 'info');
        setTimeout(() => window.location.reload(), 600);
      }
    });
  });
}

/**
 * Synchronizes the HUD with active team stats (Name, Lab, Score)
 */
function syncHUDTeamStats() {
  if (!window.GameEngine) return;

  const player = window.GameEngine.getPlayer();
  const nameEls = document.querySelectorAll('.hud-team-name, .hud-player-handle');
  const labEls = document.querySelectorAll('.hud-team-lab');
  const scoreEls = document.querySelectorAll('.hud-team-score, .hud-player-score');
  const avatarEls = document.querySelectorAll('.player-avatar, .player-cell-avatar');

  if (player && player.teamId !== 'NONE') {
    nameEls.forEach(el => el.textContent = player.teamName || 'Team');
    labEls.forEach(el => el.textContent = player.lab || 'Lab');
    scoreEls.forEach(el => el.textContent = `${player.score || 0} / 900 PTS`);
    avatarEls.forEach(el => el.textContent = '🛡️');
  } else {
    nameEls.forEach(el => el.textContent = 'Register Team');
    labEls.forEach(el => el.textContent = 'Unassigned');
    scoreEls.forEach(el => el.textContent = '0 / 900 PTS');
    avatarEls.forEach(el => el.textContent = '🛡️');
  }
}
window.syncHUDPlayerStats = syncHUDTeamStats;
window.syncHUDTeamStats = syncHUDTeamStats;

/**
 * Live Hackathon Timer ticker
 */
function initHackathonTimer() {
  const updateTimer = () => {
    if (!window.GameEngine) return;
    const timeStr = window.GameEngine.getElapsedTime();
    const timerEls = document.querySelectorAll('.hud-hackathon-timer');
    timerEls.forEach(el => el.textContent = timeStr);
  };

  updateTimer();
  setInterval(updateTimer, 1000);
}

/**
 * Toast Notification System
 */
function showToast(title, message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const iconMap = {
    success: '✅',
    error: '⚠️',
    info: '🌐'
  };

  toast.innerHTML = `
    <div class="toast-icon">${iconMap[type] || '⚡'}</div>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
  `;

  container.appendChild(toast);

  if (window.GameEngine) {
    if (type === 'error') window.GameEngine.playSound('error');
    else if (type === 'success') window.GameEngine.playSound('success');
    else window.GameEngine.playSound('click');
  }

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 350);
  }, 4000);
}
window.showToast = showToast;

/**
 * Interactive Cyber Canvas Background with floating nodes & grid connections
 */
function initCyberCanvas() {
  let canvas = document.getElementById('cyber-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'cyber-canvas';
    document.body.appendChild(canvas);
  }

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const nodeCount = Math.floor((width * height) / 22000);
  const nodes = [];

  for (let i = 0; i < Math.max(30, nodeCount); i++) {
    nodes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      radius: Math.random() * 2 + 1,
      color: Math.random() > 0.4 ? 'rgba(0, 240, 255, 0.4)' : 'rgba(255, 0, 85, 0.35)'
    });
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(0, 240, 255, ${0.18 * (1 - dist / 130)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    nodes.forEach(node => {
      node.x += node.vx;
      node.y += node.vy;

      if (node.x < 0 || node.x > width) node.vx *= -1;
      if (node.y < 0 || node.y > height) node.vy *= -1;

      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.fill();
    });

    requestAnimationFrame(render);
  }

  render();
}

/**
 * Global audio click binding for buttons and links
 */
function initGlobalAudioTriggers() {
  document.addEventListener('click', (e) => {
    const clickable = e.target.closest('button, .btn, .nav-link');
    if (clickable && window.GameEngine) {
      window.GameEngine.playSound('click');
    }
  });
}
