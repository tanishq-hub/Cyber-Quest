/**
 * CYBERQUEST ARENA — TEAM REGISTRATION CONTROLLER
 * 
 * Flow:
 * 1. Select Lab (Lab 1 to Lab 5)
 * 2. Select Team Number (Team 1 to Team 4)
 * 3. Enter Team Name
 * -> Registers team with Solved: 0 / Score: 0
 * -> Immediately appears on Live Leaderboard
 * -> Redirects to Dashboard
 */

document.addEventListener('DOMContentLoaded', () => {
  initRegistrationController();
});

function initRegistrationController() {
  const form = document.getElementById('team-registration-form');
  const labSelect = document.getElementById('lab-select');
  const teamRadios = document.querySelectorAll('input[name="team-num-radio"]');
  const teamSlotPills = document.querySelectorAll('.team-slot-pill');
  const teamIdPreview = document.getElementById('selected-team-id-preview');
  const nameInput = document.getElementById('team-name-input');
  const feedback = document.getElementById('registration-feedback');

  if (!form || !window.GameEngine) return;

  function getSelectedTeamNum() {
    const checked = document.querySelector('input[name="team-num-radio"]:checked');
    return checked ? checked.value : '1';
  }

  function updateSlotAvailability() {
    const labNum = labSelect ? labSelect.value : '1';
    const selectedTeamNum = getSelectedTeamNum();

    if (teamIdPreview) {
      teamIdPreview.textContent = `ID: LAB${labNum}-T0${selectedTeamNum}`;
    }

    teamSlotPills.forEach(pill => {
      const tNum = pill.getAttribute('data-team-num');
      const isSelected = tNum === selectedTeamNum;
      const registeredTeam = window.GameEngine.getRegisteredTeamInSlot(labNum, tNum);
      const label = pill.querySelector('.slot-status-label');

      if (registeredTeam) {
        // Slot is already occupied
        pill.style.borderColor = isSelected ? 'var(--neon-magenta)' : 'rgba(255, 0, 85, 0.4)';
        pill.style.background = isSelected ? 'rgba(255, 0, 85, 0.2)' : 'rgba(255, 0, 85, 0.08)';
        if (label) {
          label.style.color = 'var(--neon-magenta)';
          label.textContent = `⚠️ Taken (${escapeHtml(registeredTeam.teamName).substring(0, 8)})`;
        }
      } else {
        // Slot is open
        if (isSelected) {
          pill.style.borderColor = 'var(--neon-cyan)';
          pill.style.background = 'rgba(0, 240, 255, 0.15)';
          if (label) {
            label.style.color = 'var(--neon-cyan)';
            label.textContent = `T0${tNum} (Selected)`;
          }
        } else {
          pill.style.borderColor = 'var(--border-subtle)';
          pill.style.background = 'rgba(7, 10, 18, 0.85)';
          if (label) {
            label.style.color = 'var(--text-muted)';
            label.textContent = `T0${tNum} (Open)`;
          }
        }
      }
    });
  }

  if (labSelect) {
    labSelect.addEventListener('change', updateSlotAvailability);
  }

  teamRadios.forEach(radio => {
    radio.addEventListener('change', updateSlotAvailability);
  });

  // Allow clicking on slot pills directly
  teamSlotPills.forEach(pill => {
    pill.parentElement.addEventListener('click', () => {
      const radio = pill.parentElement.querySelector('input[type="radio"]');
      if (radio) {
        radio.checked = true;
        updateSlotAvailability();
      }
    });
  });

  updateSlotAvailability();

  // Handle Form Submission
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const labNum = labSelect ? labSelect.value : '1';
    const teamNum = getSelectedTeamNum();
    const teamName = nameInput ? nameInput.value.trim() : '';

    if (!teamName) {
      if (feedback) {
        feedback.style.display = 'block';
        feedback.className = 'flag-feedback error';
        feedback.textContent = '⚠️ Please enter your Team Name.';
      }
      if (nameInput) nameInput.focus();
      return;
    }

    const result = window.GameEngine.registerTeam(labNum, teamNum, teamName);

    if (result.success) {
      if (feedback) {
        feedback.style.display = 'block';
        feedback.className = 'flag-feedback success';
        feedback.innerHTML = `
          <strong>🎉 REGISTRATION SUCCESSFUL!</strong><br>
          Team <strong>${escapeHtml(teamName)}</strong> assigned to <strong>Lab ${labNum} — Team ${teamNum}</strong> (ID: LAB${labNum}-T0${teamNum}).<br>
          Added to Live Leaderboard with <strong>0 solved / 0 points</strong>. Entering Arena...
        `;
      }

      if (window.showToast) {
        window.showToast('TEAM REGISTERED', `Welcome ${teamName} [LAB${labNum}-T0${teamNum}]!`, 'success');
      }

      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 900);
    } else {
      if (feedback) {
        feedback.style.display = 'block';
        feedback.className = 'flag-feedback error';
        feedback.textContent = `❌ ${result.message}`;
      }
    }
  });
}

function escapeHtml(str) {
  return (str || '')
    .toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
