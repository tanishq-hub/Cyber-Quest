/**
 * CYBERQUEST ARENA — LIVE DYNAMIC LEADERBOARD CONTROLLER
 * 
 * Rules:
 * - Displays ONLY teams that have actually registered through Team Registration.
 * - Zero hardcoded, fake, predefined, or dummy teams.
 * - Empty state when no teams have registered yet.
 * - Sorted by: 1. Total Score (desc), 2. Solved count (desc), 3. Solve Time (asc).
 * - Live auto-sync every 2 seconds.
 */

document.addEventListener('DOMContentLoaded', () => {
  initLiveCtfLeaderboard();
});

function initLiveCtfLeaderboard() {
  const tableBody = document.getElementById('leaderboard-table-body');
  const emptyStateContainer = document.getElementById('leaderboard-empty-state');
  const tableWrap = document.getElementById('leaderboard-table-wrap');
  const searchInput = document.getElementById('leaderboard-search');
  const registeredCountEl = document.getElementById('live-registered-count');
  const completedCountEl = document.getElementById('live-completed-count');
  const lastUpdatedEl = document.getElementById('live-last-updated');
  const labOverviewContainer = document.getElementById('lab-overview-container');

  if (!window.GameEngine) return;

  function renderScoreboard(filterTerm = '') {
    const sortedRegisteredTeams = window.GameEngine.getSortedRankings();
    const activeTeamId = window.GameEngine.getActiveTeamId();
    const stats = window.GameEngine.getCompetitionStats();

    // Update Live Telemetry Counters
    if (registeredCountEl) registeredCountEl.textContent = `${stats.totalRegistered} / ${stats.maxTeams}`;
    if (completedCountEl) completedCountEl.textContent = stats.totalCompletedChallenges;
    if (lastUpdatedEl) {
      const now = new Date();
      lastUpdatedEl.textContent = now.toTimeString().split(' ')[0];
    }

    // Handle Empty State when NO teams have registered yet
    if (sortedRegisteredTeams.length === 0) {
      if (tableWrap) tableWrap.style.display = 'none';
      if (emptyStateContainer) {
        emptyStateContainer.style.display = 'block';
        emptyStateContainer.innerHTML = `
          <div style="text-align: center; padding: 3.5rem 1.5rem; background: rgba(14, 20, 36, 0.8); border: 1px dashed var(--border-subtle); border-radius: var(--radius-md);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">🛡️</div>
            <div style="display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(0, 255, 136, 0.12); border: 1px solid var(--border-green); padding: 0.35rem 0.85rem; border-radius: 50px; margin-bottom: 0.85rem;">
              <span class="status-dot" style="background: var(--neon-green); box-shadow: 0 0 10px var(--neon-green);"></span>
              <span style="font-family: var(--font-mono); font-size: 0.8rem; font-weight: 800; color: var(--neon-green); letter-spacing: 1px;">
                🟢 LIVE LEADERBOARD
              </span>
            </div>
            <h2 style="font-family: var(--font-heading); font-size: 1.8rem; color: #fff; margin-bottom: 0.5rem;">
              No teams registered yet.
            </h2>
            <p style="color: var(--text-secondary); font-size: 1rem; max-width: 480px; margin: 0 auto 1.75rem; line-height: 1.6;">
              Register your team to enter the competition and secure your spot on the live scoreboard.
            </p>
            <a href="register.html" class="btn btn-cyan btn-lg" style="letter-spacing: 1px;">
              ⚡ REGISTER YOUR TEAM
            </a>
          </div>
        `;
      }
    } else {
      if (emptyStateContainer) emptyStateContainer.style.display = 'none';
      if (tableWrap) tableWrap.style.display = 'block';

      if (tableBody) {
        tableBody.innerHTML = '';

        const filtered = sortedRegisteredTeams.filter(t => 
          (t.teamName || '').toLowerCase().includes(filterTerm.toLowerCase()) ||
          (t.lab || '').toLowerCase().includes(filterTerm.toLowerCase()) ||
          (t.teamId || '').toLowerCase().includes(filterTerm.toLowerCase())
        );

        if (filtered.length === 0) {
          tableBody.innerHTML = `
            <tr>
              <td colspan="5" style="text-align: center; padding: 2.5rem; color: var(--text-muted); font-family: var(--font-mono);">
                No registered teams matching "${escapeHtml(filterTerm)}".
              </td>
            </tr>
          `;
        } else {
          filtered.forEach((team, idx) => {
            const rank = idx + 1;
            let rankBadge = `#${rank}`;
            let rankClass = '';

            if (rank === 1) { rankBadge = '🥇 1'; rankClass = 'rank-1'; }
            else if (rank === 2) { rankBadge = '🥈 2'; rankClass = 'rank-2'; }
            else if (rank === 3) { rankBadge = '🥉 3'; rankClass = 'rank-3'; }

            const isCurrent = team.teamId === activeTeamId;
            const row = document.createElement('tr');
            if (isCurrent) row.className = 'current-user-row';

            row.innerHTML = `
              <td>
                <span class="rank-badge ${rankClass}" style="min-width: 48px; padding: 0 0.5rem; font-size: 0.95rem;">
                  ${rankBadge}
                </span>
              </td>
              <td>
                <div class="player-cell">
                  <span class="player-cell-avatar">🛡️</span>
                  <div>
                    <div class="player-cell-name">
                      ${escapeHtml(team.teamName)}
                      ${isCurrent ? '<span class="status-badge available" style="font-size: 0.65rem; padding: 0.1rem 0.4rem; margin-left: 0.4rem;">YOUR TEAM</span>' : ''}
                    </div>
                    <div class="player-cell-role" style="font-family: var(--font-mono); font-size: 0.75rem;">
                      Node: ${escapeHtml(team.teamId)}
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <span style="font-family: var(--font-mono); font-weight: 700; color: var(--neon-cyan); background: rgba(0, 240, 255, 0.08); padding: 0.25rem 0.6rem; border-radius: var(--radius-sm); border: 1px solid rgba(0, 240, 255, 0.2);">
                  ${escapeHtml(team.lab)}
                </span>
              </td>
              <td style="text-align: right; font-family: var(--font-mono); font-size: 1.1rem; font-weight: 800; color: var(--neon-green);">
                ${team.solved || 0} <span style="font-size: 0.75rem; color: var(--text-muted);">/ 9</span>
              </td>
              <td class="points-cell" style="text-align: right; font-size: 1.25rem; font-family: var(--font-heading);">
                ${team.score || 0} <span style="font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono);">/ 900</span>
              </td>
            `;

            tableBody.appendChild(row);
          });
        }
      }
    }

    // Render Lab & Team Overview (Labs 1 through 5)
    if (labOverviewContainer) {
      labOverviewContainer.innerHTML = '';
      const allSlots = window.GameEngine.getAllTeams();

      for (let lab = 1; lab <= 5; lab++) {
        const labCard = document.createElement('div');
        labCard.className = 'cyber-card';
        labCard.style.cssText = 'padding: 1.25rem; background: rgba(14, 20, 36, 0.85);';

        let registeredInLabCount = 0;
        let slotsHtml = '';

        for (let t = 1; t <= 4; t++) {
          const teamId = `LAB${lab}-T0${t}`;
          const slot = allSlots[teamId];
          const isRegistered = !!(slot && slot.registered && slot.teamName && slot.teamName.trim().length > 0);
          const isCurrent = isRegistered && teamId === activeTeamId;

          if (isRegistered) registeredInLabCount++;

          slotsHtml += `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.45rem 0; border-bottom: 1px dashed rgba(255,255,255,0.06); font-family: var(--font-mono); font-size: 0.8rem;">
              <span style="color: ${isRegistered ? (isCurrent ? 'var(--neon-cyan)' : '#fff') : 'var(--text-muted)'}; font-weight: ${isRegistered ? '700' : '400'};">
                T0${t} — ${isRegistered ? escapeHtml(slot.teamName) : '<span style="color: var(--text-muted);">Available</span>'}
              </span>
              <span style="font-size: 0.75rem; font-weight: 700;">
                ${isRegistered 
                  ? `<span style="color: var(--neon-green);">${slot.score || 0} pts</span>` 
                  : '<span style="color: var(--text-muted); font-weight: 400;">○ Open</span>'}
              </span>
            </div>
          `;
        }

        labCard.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; border-bottom: 1px solid var(--border-subtle); padding-bottom: 0.4rem;">
            <h3 style="font-family: var(--font-heading); font-size: 1.1rem; color: var(--neon-cyan); text-transform: uppercase;">
              LAB ${lab}
            </h3>
            <span style="font-family: var(--font-mono); font-size: 0.75rem; color: ${registeredInLabCount > 0 ? 'var(--neon-green)' : 'var(--text-muted)'};">
              ${registeredInLabCount} / 4 Registered
            </span>
          </div>
          <div>${slotsHtml}</div>
        `;

        labOverviewContainer.appendChild(labCard);
      }
    }
  }

  renderScoreboard();

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderScoreboard(e.target.value.trim());
    });
  }

  // Periodic telemetry refresh
  setInterval(() => {
    const activeSearch = searchInput ? searchInput.value.trim() : '';
    renderScoreboard(activeSearch);
  }, 2000);
}

function escapeHtml(str) {
  return (str || '')
    .toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
