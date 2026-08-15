/**
 * CYBERQUEST ARENA — REAL-TIME DYNAMIC CTF COMPETITION ENGINE
 * 
 * Rules:
 * - Pure Client-Side CTF Engine (5 Labs x 4 Teams = 20 Slots).
 * - Zero hardcoded/dummy teams. Only actually registered teams appear on the scoreboard.
 * - Dynamic ranking based on: 1. Total Score (desc), 2. Solved Count (desc), 3. Solve Time (asc).
 * - 9 Challenges across 3 Tiers (4 Beginner, 3 Intermediate, 2 Advanced). Max Score: 900 PTS.
 */

const TEAMS_STORAGE_KEY = 'cyberquest_live_teams_v8';
const ACTIVE_TEAM_KEY = 'cyberquest_live_active_team_id_v8';
const TIMER_START_KEY = 'cyberquest_live_start_time_v8';

// Master Flags Key for All 9 Missions
const FLAGS = {
  auth: 'FLAG{client_side_auth}',
  source: 'FLAG{source_code_hidden}',
  idor: 'FLAG{idor_beginner}',
  xss: 'FLAG{dom_xss_mastery}',
  authorization: 'FLAG{robots_recon_master}',
  exposedData: 'FLAG{exposed_endpoint_leak}',
  jwt: 'FLAG{jwt_none_alg_bypass}',
  tampering: 'FLAG{parameter_tampering_master}',
  traversal: 'FLAG{path_traversal_lfi_unlocked}'
};

// 9 Missions Configuration across 3 Difficulty Levels
const CHALLENGE_CONFIG = {
  // 🟢 BEGINNER (4 Missions — 2 Hints Each)
  auth: {
    id: 'auth',
    missionCode: 'MSN-01',
    missionNumber: 1,
    title: 'Locked Terminal',
    vulnName: 'Client-Side Authentication Bypass',
    difficulty: 'Beginner',
    tier: 'beginner',
    basePoints: 100,
    maxHints: 2,
    maxPenalty: 50,
    path: 'challenges/auth.html',
    hints: [
      { id: 1, penalty: 25, title: 'Inspect Frontend Execution', text: 'Open Developer Tools (F12 or Inspect). Check where the login verification logic actually executes.' },
      { id: 2, penalty: 50, title: 'Examine verifyTerminalAccess()', text: 'Look at the JavaScript file or inline scripts. The hardcoded bypass password is directly exposed inside the frontend function!' }
    ]
  },
  source: {
    id: 'source',
    missionCode: 'MSN-02',
    missionNumber: 2,
    title: 'Subnet Shadow',
    vulnName: 'Hidden Information in Source Code',
    difficulty: 'Beginner',
    tier: 'beginner',
    basePoints: 100,
    maxHints: 2,
    maxPenalty: 50,
    path: 'challenges/source.html',
    hints: [
      { id: 1, penalty: 25, title: 'View HTML Comments', text: 'Developers frequently leave debugging notes in HTML source comments. Right-click and choose "View Page Source" (Ctrl + U).' },
      { id: 2, penalty: 50, title: 'Inspect Hidden DOM Nodes', text: 'Look for elements with display:none or commented tags like <!-- DEBUG_FLAG --> and inspect the element with id="legacy-debug-node".' }
    ]
  },
  idor: {
    id: 'idor',
    missionCode: 'MSN-03',
    missionNumber: 3,
    title: 'Player Data Nexus',
    vulnName: 'Insecure Direct Object Reference (IDOR)',
    difficulty: 'Beginner',
    tier: 'beginner',
    basePoints: 100,
    maxHints: 2,
    maxPenalty: 50,
    path: 'challenges/idor.html',
    hints: [
      { id: 1, penalty: 25, title: 'Analyze URL Query Parameters', text: 'Observe the profile viewer URL. Notice how it loads agent profiles using ?id=1 or ?id=2.' },
      { id: 2, penalty: 50, title: 'Manipulate Direct Record ID', text: 'There is no authorization check preventing you from requesting other user IDs. Try changing the parameter to ?id=42 or ?id=99.' }
    ]
  },
  xss: {
    id: 'xss',
    missionCode: 'MSN-04',
    missionNumber: 4,
    title: 'Neon Comms Relay',
    vulnName: 'DOM-Based Cross-Site Scripting (XSS)',
    difficulty: 'Beginner',
    tier: 'beginner',
    basePoints: 100,
    maxHints: 2,
    maxPenalty: 50,
    path: 'challenges/xss.html',
    hints: [
      { id: 1, penalty: 25, title: 'Test Unescaped DOM Insertion', text: 'The broadcast transmission sink renders user input into innerHTML without sanitization. Try testing simple HTML formatting like <b>bold</b>.' },
      { id: 2, penalty: 50, title: 'Execute Payload Event Handler', text: 'Inject an image element with an invalid source and an error event handler: <img src="x" onerror="triggerPayloadFlag()">' }
    ]
  },

  // 🟡 INTERMEDIATE (3 Missions — 3 Hints Each)
  authorization: {
    id: 'authorization',
    missionCode: 'MSN-05',
    missionNumber: 5,
    title: 'Shadow Directory Recon',
    vulnName: 'Robots.txt & Hidden Directory Recon',
    difficulty: 'Intermediate',
    tier: 'intermediate',
    basePoints: 100,
    maxHints: 3,
    maxPenalty: 75,
    path: 'challenges/authorization.html',
    hints: [
      { id: 1, penalty: 25, title: 'Crawler Exclusion Standard', text: 'Search engines check a standard public text file located at /robots.txt to see disallowed directories.' },
      { id: 2, penalty: 50, title: 'Probe Path Explorer', text: 'Request "/robots.txt" in the Path Explorer input bar to view the crawler exclusion directives.' },
      { id: 3, penalty: 75, title: 'Navigate to Disallowed Path', text: 'Inspect the "Disallow:" entries in robots.txt and navigate to "/classified_override_vault/" to find the administrative vault portal.' }
    ]
  },
  exposedData: {
    id: 'exposedData',
    missionCode: 'MSN-06',
    missionNumber: 6,
    title: 'Neural Archive',
    vulnName: 'Exposed API & Internal Endpoints',
    difficulty: 'Intermediate',
    tier: 'intermediate',
    basePoints: 100,
    maxHints: 3,
    maxPenalty: 75,
    path: 'challenges/exposed-data.html',
    hints: [
      { id: 1, penalty: 25, title: 'Inspect Network and Scripts', text: 'Frontend web applications often bundle mock configuration objects and internal endpoint catalogs.' },
      { id: 2, penalty: 50, title: 'Check Global JS Scope', text: 'Open the browser Console (<kbd>F12</kbd>) and inspect global objects like "window.SYSTEM_API_CATALOG" or check loaded JSON assets.' },
      { id: 3, penalty: 75, title: 'Query Leaked Endpoint', text: 'Locate the hidden endpoint "/api/v1/telemetry/classified_core" in the global API catalog to read the leaked token key.' }
    ]
  },
  jwt: {
    id: 'jwt',
    missionCode: 'MSN-07',
    missionNumber: 7,
    title: 'Quantum Cipher Forge',
    vulnName: 'JWT / Base64 Token Tampering',
    difficulty: 'Intermediate',
    tier: 'intermediate',
    basePoints: 100,
    maxHints: 3,
    maxPenalty: 75,
    path: 'challenges/jwt.html',
    hints: [
      { id: 1, penalty: 25, title: 'Examine JWT Structure', text: 'JSON Web Tokens consist of Base64URL-encoded parts separated by dots: Header.Payload.Signature. Notice the algorithm is "none".' },
      { id: 2, penalty: 50, title: 'Base64 Decode Payload', text: 'Use the browser Console (atob()) or an online tool to decode the middle payload segment from Base64 into JSON format.' },
      { id: 2, penalty: 50, title: 'Base64 Decode Payload', text: 'Use the browser Console (atob()) or an online tool to decode the middle payload segment from Base64 into JSON format.' },
      { id: 3, penalty: 75, title: 'Forge Role & Access Claims', text: 'Change "role":"user" to "role":"quantum_admin" and "access":"standard" to "access":"root_override". Re-encode to Base64 (btoa()) and transmit!' }
    ]
  },

  // 🔴 ADVANCED (2 Missions — 3 Hints Each)
  tampering: {
    id: 'tampering',
    missionCode: 'MSN-08',
    missionNumber: 8,
    title: 'CyberVault Procurement',
    vulnName: 'Client-Side Parameter & Price Tampering',
    difficulty: 'Advanced',
    tier: 'advanced',
    basePoints: 100,
    maxHints: 3,
    maxPenalty: 75,
    path: 'challenges/tampering.html',
    hints: [
      { id: 1, penalty: 25, title: 'Inspect Form Elements', text: 'The purchase button is disabled and the item costs 5,000 CR. Right-click the button and inspect the underlying HTML form in DevTools.' },
      { id: 2, penalty: 50, title: 'Locate Hidden Price Inputs', text: 'Find `<input type="hidden" id="item-price" value="5000">` and `<input type="hidden" id="item-discount" value="0">` inside the procurement form.' },
      { id: 3, penalty: 75, title: 'Tamper Values & Remove Disabled', text: 'Change the value of item-price to "0" (or discount to "5000"), delete the "disabled" attribute from the button, and click Buy!' }
    ]
  },
  traversal: {
    id: 'traversal',
    missionCode: 'MSN-09',
    missionNumber: 9,
    title: 'Chrono-Log Inspector',
    vulnName: 'Path Traversal / Local File Inclusion',
    difficulty: 'Advanced',
    tier: 'advanced',
    basePoints: 100,
    maxHints: 3,
    maxPenalty: 75,
    path: 'challenges/traversal.html',
    hints: [
      { id: 1, penalty: 25, title: 'Investigate Relative Path Input', text: 'The telemetry log reader accepts file paths. Check if the server validates input against directory traversal.' },
      { id: 2, penalty: 50, title: 'Analyze auth_audit.log', text: 'Read "auth_audit.log". It notes that sensitive server configurations were moved to relative paths like "../conf/secrets.env".' },
      { id: 3, penalty: 75, title: 'Execute Dot-Dot-Slash Payload', text: 'Input "../conf/secrets.env" or "../../vault/master_credentials.key" into the file path input to traverse directories and read the master key flag.' }
    ]
  }
};

/**
 * Initializes empty competition slots across 5 Labs x 4 Teams = 20 Slots.
 * Every slot starts with registered = false.
 */
function createEmptyCompetitionSlots() {
  const slots = {};
  const missionKeys = Object.keys(CHALLENGE_CONFIG);

  for (let lab = 1; lab <= 5; lab++) {
    for (let t = 1; t <= 4; t++) {
      const teamId = `LAB${lab}-T0${t}`;
      const emptyHints = {};
      missionKeys.forEach(k => { emptyHints[k] = []; });

      slots[teamId] = {
        teamId: teamId,
        teamName: '',
        lab: `Lab ${lab}`,
        labNumber: lab,
        teamNumber: t,
        solved: 0,
        score: 0,
        solvedChallenges: [],
        solvedDetails: {},
        hintsRevealed: emptyHints,
        lastSolveTime: null,
        registered: false,
        registeredAt: null
      };
    }
  }

  return slots;
}

class LiveDynamicGameEngine {
  constructor() {
    this.soundEnabled = true;
    this.audioCtx = null;
    this.initStorage();
  }

  initStorage() {
    try {
      const raw = localStorage.getItem(TEAMS_STORAGE_KEY);
      if (!raw) {
        const initialSlots = createEmptyCompetitionSlots();
        localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(initialSlots));
      }

      if (!localStorage.getItem(TIMER_START_KEY)) {
        localStorage.setItem(TIMER_START_KEY, Date.now().toString());
      }
    } catch (e) {
      console.warn('Storage init error:', e);
    }
  }

  getAllTeams() {
    try {
      const raw = localStorage.getItem(TEAMS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : createEmptyCompetitionSlots();
    } catch (e) {
      return createEmptyCompetitionSlots();
    }
  }

  saveAllTeams(teams) {
    try {
      localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(teams));
    } catch (e) {
      console.error('Save error:', e);
    }
  }

  getActiveTeamId() {
    return localStorage.getItem(ACTIVE_TEAM_KEY) || null;
  }

  setActiveTeamId(teamId) {
    if (teamId) {
      localStorage.setItem(ACTIVE_TEAM_KEY, teamId);
    } else {
      localStorage.removeItem(ACTIVE_TEAM_KEY);
    }
  }

  getActiveTeam() {
    const teams = this.getAllTeams();
    const activeId = this.getActiveTeamId();
    if (activeId && teams[activeId] && teams[activeId].registered) {
      const team = teams[activeId];
      if (!team.hintsRevealed) team.hintsRevealed = {};
      if (!team.solvedDetails) team.solvedDetails = {};
      return team;
    }
    return null;
  }

  getPlayer() {
    const team = this.getActiveTeam();
    if (!team) {
      return {
        handle: 'Unregistered Team',
        teamName: 'Unregistered',
        teamId: 'NONE',
        lab: 'Unassigned',
        score: 0,
        avatar: '🛡️'
      };
    }
    return {
      handle: `${team.teamName} (${team.teamId})`,
      teamName: team.teamName,
      teamId: team.teamId,
      lab: team.lab,
      score: team.score || 0,
      avatar: '🛡️'
    };
  }

  isSlotRegistered(labNumber, teamNumber) {
    const teamId = `LAB${labNumber}-T0${teamNumber}`;
    const teams = this.getAllTeams();
    return !!(teams[teamId] && teams[teamId].registered && teams[teamId].teamName);
  }

  getRegisteredTeamInSlot(labNumber, teamNumber) {
    const teamId = `LAB${labNumber}-T0${teamNumber}`;
    const teams = this.getAllTeams();
    return (teams[teamId] && teams[teamId].registered) ? teams[teamId] : null;
  }

  /**
   * Registers a team dynamically when they submit the registration form.
   */
  registerTeam(labNumber, teamNumber, teamName) {
    const labNum = parseInt(labNumber, 10) || 1;
    const teamNum = parseInt(teamNumber, 10) || 1;
    const cleanName = (teamName || '').trim();

    if (!cleanName) {
      return { success: false, message: 'Please provide a valid Team Name.' };
    }

    const teamId = `LAB${labNum}-T0${teamNum}`;
    const teams = this.getAllTeams();

    if (teams[teamId] && teams[teamId].registered && teams[teamId].teamName) {
      return { success: false, message: `Spot ${teamId} is already occupied by team "${teams[teamId].teamName}".` };
    }

    const emptyHints = {};
    Object.keys(CHALLENGE_CONFIG).forEach(k => { emptyHints[k] = []; });

    teams[teamId] = {
      teamId: teamId,
      teamName: cleanName,
      lab: `Lab ${labNum}`,
      labNumber: labNum,
      teamNumber: teamNum,
      solved: 0,
      score: 0,
      solvedChallenges: [],
      solvedDetails: {},
      hintsRevealed: emptyHints,
      lastSolveTime: null,
      registered: true,
      registeredAt: new Date().toISOString()
    };

    this.saveAllTeams(teams);
    this.setActiveTeamId(teamId);
    this.playSound('success');

    return { success: true, team: teams[teamId] };
  }

  isSolved(challengeId) {
    const team = this.getActiveTeam();
    if (!team) return false;
    return (team.solvedChallenges || []).includes(challengeId);
  }

  getSolvedCount(teamId) {
    const teams = this.getAllTeams();
    const targetId = teamId || this.getActiveTeamId();
    const team = targetId ? teams[targetId] : null;
    return (team && team.solvedChallenges) ? team.solvedChallenges.length : 0;
  }

  getTotalChallenges() {
    return Object.keys(CHALLENGE_CONFIG).length; // 9
  }

  getMaxPossibleScore() {
    return 900;
  }

  getChallengeHintPenalty(challengeId, teamId) {
    const teams = this.getAllTeams();
    const targetId = teamId || this.getActiveTeamId();
    const team = targetId ? teams[targetId] : null;
    if (!team) return 0;

    const revealed = team.hintsRevealed?.[challengeId] || [];
    if (revealed.includes(3)) return 75;
    if (revealed.includes(2)) return 50;
    if (revealed.includes(1)) return 25;
    return 0;
  }

  getPotentialMissionScore(challengeId) {
    const penalty = this.getChallengeHintPenalty(challengeId);
    return Math.max(0, 100 - penalty);
  }

  revealHint(challengeId, hintNumber) {
    const hintNum = parseInt(hintNumber, 10);
    const config = CHALLENGE_CONFIG[challengeId];
    if (!config) return { success: false, message: 'Invalid challenge ID.' };

    const activeId = this.getActiveTeamId();
    if (!activeId) return { success: false, message: 'Please register your team first.' };

    const teams = this.getAllTeams();
    const team = teams[activeId];
    if (!team || !team.registered) return { success: false, message: 'Active team not found.' };

    if (!team.hintsRevealed) team.hintsRevealed = {};
    if (!team.hintsRevealed[challengeId]) team.hintsRevealed[challengeId] = [];

    if (team.hintsRevealed[challengeId].includes(hintNum)) {
      return { success: true, alreadyRevealed: true };
    }

    if (hintNum === 2 && !team.hintsRevealed[challengeId].includes(1)) {
      return { success: false, message: 'You must reveal Hint 1 before unlocking Hint 2.' };
    }
    if (hintNum === 3 && (!team.hintsRevealed[challengeId].includes(1) || !team.hintsRevealed[challengeId].includes(2))) {
      return { success: false, message: 'You must reveal Hint 1 and Hint 2 before unlocking Hint 3.' };
    }

    team.hintsRevealed[challengeId].push(hintNum);

    if (team.solvedChallenges && team.solvedChallenges.includes(challengeId)) {
      const penalty = this.getChallengeHintPenalty(challengeId, activeId);
      const earned = Math.max(0, 100 - penalty);
      if (team.solvedDetails && team.solvedDetails[challengeId]) {
        team.solvedDetails[challengeId].penalty = penalty;
        team.solvedDetails[challengeId].pointsEarned = earned;
      }
    }

    team.score = this.calculateTeamScore(activeId);
    this.saveAllTeams(teams);
    this.playSound('hint');

    return {
      success: true,
      hintUnlocked: true,
      hintsRevealed: team.hintsRevealed[challengeId],
      totalPenalty: this.getChallengeHintPenalty(challengeId, activeId),
      potentialScore: this.getPotentialMissionScore(challengeId)
    };
  }

  isHintRevealed(challengeId, hintNumber, teamId) {
    const teams = this.getAllTeams();
    const targetId = teamId || this.getActiveTeamId();
    const team = targetId ? teams[targetId] : null;
    if (!team) return false;
    return (team.hintsRevealed?.[challengeId] || []).includes(hintNumber);
  }

  calculateTeamScore(teamId) {
    const teams = this.getAllTeams();
    const targetId = teamId || this.getActiveTeamId();
    const team = targetId ? teams[targetId] : null;
    if (!team) return 0;

    const solvedList = team.solvedChallenges || [];
    let total = 0;

    solvedList.forEach(cid => {
      if (team.solvedDetails && team.solvedDetails[cid]) {
        total += team.solvedDetails[cid].pointsEarned;
      } else {
        const penalty = this.getChallengeHintPenalty(cid, targetId);
        total += Math.max(0, 100 - penalty);
      }
    });

    return total;
  }

  submitFlag(challengeId, submittedFlag) {
    const expectedFlag = FLAGS[challengeId];
    if (!expectedFlag) {
      return { success: false, message: 'Invalid challenge ID.' };
    }

    const cleanInput = (submittedFlag || '').trim();
    if (cleanInput === expectedFlag) {
      const activeId = this.getActiveTeamId();
      if (!activeId) {
        return { success: false, message: 'No registered team found. Please register on the registration page.' };
      }

      const teams = this.getAllTeams();
      const team = teams[activeId];
      if (!team || !team.registered) {
        return { success: false, message: 'Registered team not found.' };
      }

      if (!team.solvedChallenges) team.solvedChallenges = [];
      if (!team.solvedDetails) team.solvedDetails = {};

      const alreadySolved = team.solvedChallenges.includes(challengeId);
      const penalty = this.getChallengeHintPenalty(challengeId, activeId);
      const pointsEarned = Math.max(0, 100 - penalty);

      if (!alreadySolved) {
        team.solvedChallenges.push(challengeId);
        team.solved = team.solvedChallenges.length;
        team.lastSolveTime = Date.now();
      }

      team.solvedDetails[challengeId] = {
        missionId: challengeId,
        difficulty: CHALLENGE_CONFIG[challengeId]?.difficulty || 'Beginner',
        hintsUsed: [...(team.hintsRevealed?.[challengeId] || [])],
        penalty: penalty,
        pointsEarned: pointsEarned,
        solveTime: Date.now()
      };

      team.score = this.calculateTeamScore(activeId);
      this.saveAllTeams(teams);

      this.playSound('success');
      this.triggerConfetti();

      return {
        success: true,
        alreadySolved,
        pointsEarned: pointsEarned,
        penalty: penalty,
        score: team.score,
        solvedCount: team.solved,
        totalCount: this.getTotalChallenges(),
        teamName: team.teamName,
        teamId: team.teamId
      };
    } else {
      this.playSound('error');
      return { success: false, message: 'Invalid flag sequence. Inspect further!' };
    }
  }

  getTierBreakdown(teamId) {
    const teams = this.getAllTeams();
    const targetId = teamId || this.getActiveTeamId();
    const team = targetId ? teams[targetId] : null;
    const solved = team ? (team.solvedChallenges || []) : [];

    const stats = {
      beginner: { solved: 0, total: 4, points: 0 },
      intermediate: { solved: 0, total: 3, points: 0 },
      advanced: { solved: 0, total: 2, points: 0 }
    };

    solved.forEach(cid => {
      const cfg = CHALLENGE_CONFIG[cid];
      if (cfg && stats[cfg.tier]) {
        stats[cfg.tier].solved += 1;
        const pts = team.solvedDetails?.[cid]?.pointsEarned ?? Math.max(0, 100 - this.getChallengeHintPenalty(cid, team.teamId));
        stats[cfg.tier].points += pts;
      }
    });

    return stats;
  }

  /**
   * Returns ONLY competing teams that have actually registered through registration.
   * Sorted by: 1. Total Score (desc), 2. Solved Count (desc), 3. Solve Time (asc).
   */
  getSortedRankings() {
    const rawTeams = this.getAllTeams();
    const registeredTeams = Object.values(rawTeams).filter(t => t.registered && t.teamName && t.teamName.trim().length > 0);

    return registeredTeams.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.solved !== a.solved) return b.solved - a.solved;
      const timeA = a.lastSolveTime || Infinity;
      const timeB = b.lastSolveTime || Infinity;
      return timeA - timeB;
    });
  }

  getTeamRank(teamId) {
    const targetId = teamId || this.getActiveTeamId();
    if (!targetId) return '-';
    const sorted = this.getSortedRankings();
    const index = sorted.findIndex(t => t.teamId === targetId);
    return index !== -1 ? index + 1 : '-';
  }

  getCompetitionStats() {
    const rawTeams = this.getAllTeams();
    const registered = Object.values(rawTeams).filter(t => t.registered && t.teamName && t.teamName.trim().length > 0);
    const totalCompletedChallenges = registered.reduce((acc, t) => acc + (t.solved || 0), 0);

    return {
      totalRegistered: registered.length,
      maxTeams: 20,
      totalCompletedChallenges: totalCompletedChallenges
    };
  }

  getElapsedTime() {
    const start = parseInt(localStorage.getItem(TIMER_START_KEY) || Date.now(), 10);
    const elapsedSecs = Math.max(0, Math.floor((Date.now() - start) / 1000));
    const mins = String(Math.floor(elapsedSecs / 60)).padStart(2, '0');
    const secs = String(elapsedSecs % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  resetProgress() {
    const activeId = this.getActiveTeamId();
    if (activeId) {
      const teams = this.getAllTeams();
      if (teams[activeId]) {
        teams[activeId].solvedChallenges = [];
        teams[activeId].solvedDetails = {};
        const emptyHints = {};
        Object.keys(CHALLENGE_CONFIG).forEach(k => { emptyHints[k] = []; });
        teams[activeId].hintsRevealed = emptyHints;
        teams[activeId].solved = 0;
        teams[activeId].score = 0;
        teams[activeId].lastSolveTime = null;
        this.saveAllTeams(teams);
      }
    }
    this.playSound('click');
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    return this.soundEnabled;
  }

  // ==========================================
  // PROCEDURAL WEB AUDIO SYNTHESIS
  // ==========================================
  initAudio() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playSound(type) {
    if (!this.soundEnabled) return;
    try {
      this.initAudio();
      if (!this.audioCtx) return;

      const now = this.audioCtx.currentTime;

      if (type === 'success') {
        const osc1 = this.audioCtx.createOscillator();
        const osc2 = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();

        osc1.type = 'triangle';
        osc2.type = 'sine';

        osc1.frequency.setValueAtTime(523.25, now);
        osc1.frequency.exponentialRampToValueAtTime(1046.50, now + 0.3);

        osc2.frequency.setValueAtTime(659.25, now);
        osc2.frequency.exponentialRampToValueAtTime(1318.51, now + 0.3);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.4);
        osc2.stop(now + 0.4);
      } else if (type === 'error') {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.25);

        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'hint') {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);

        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'click') {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.04);

        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc.start(now);
        osc.stop(now + 0.04);
      }
    } catch (e) {}
  }

  triggerConfetti() {
    if (window.confetti) {
      window.confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#00f0ff', '#00ff88', '#ff0055', '#ffe600']
      });
    }
  }
}

// Global Single Instance
window.GameEngine = new LiveDynamicGameEngine();
