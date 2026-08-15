/**
 * CYBERQUEST ARENA — TIERED MISSION & SEQUENTIAL HINT SYSTEM
 * 
 * Manages hint progression (Sequential unlocking: Hint 1 -> Hint 2 -> Hint 3),
 * confirmation modal before deducting points, potential mission score display,
 * flag verification, and educational post-solve debriefs.
 */

// Educational debrief content dictionary for all 9 missions
const EDUCATIONAL_DEBRIEFS = {
  auth: {
    title: 'Client-Side Authentication Bypass',
    concept: 'Never trust authentication logic executed solely in the client browser.',
    whatHappened: 'The application verified credentials using a JavaScript conditional check in frontend code. Anyone inspecting the source code or using browser Developer Tools could read the hardcoded password, manipulate the execution flow, or execute the success routine directly in the console.',
    whyVulnerable: 'Client-side code (HTML, CSS, JavaScript) is executed entirely on the user’s machine. The user has 100% control over the execution environment, DOM, network requests, and memory state.',
    remediation: 'Authentication must ALWAYS be evaluated on a secure backend server. Secrets and hashes must never be exposed to the client. The client should only receive an ephemeral session token/JWT after server-side validation.',
    codeExample: `// ❌ INSECURE (Client-Side Check):
function login(user, pass) {
  if (user === "admin" && pass === "CyberAdmin2026!") {
    grantAccess(); // Trivial to bypass via Console or Source inspection!
  }
}

// ✅ SECURE (Server-Side Verification):
async function login(user, pass) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user, pass })
  });
  const data = await res.json();
  if (data.sessionToken) {
    storeSessionToken(data.sessionToken);
  }
}`
  },

  source: {
    title: 'Hidden Information in Source Code',
    concept: 'Comments, hidden inputs, and debug variables are completely visible to all users.',
    whatHappened: 'The application attempted to "hide" confidential flags and developer notes by placing them inside HTML comment tags (<!-- -->), inline style hidden divs (display:none), or global JavaScript variables.',
    whyVulnerable: 'Web browsers must download the complete HTML, CSS, and JS files to render the page. Any content sent over the wire can be viewed with "View Page Source", DevTools, or network inspection.',
    remediation: 'Never include sensitive credentials, secret keys, flags, or private internal endpoints in frontend templates or comments. Strip debug code and comments during your build process.',
    codeExample: `<!-- ❌ INSECURE (Confidential Data in Comments/Hidden Elements): -->
<!-- TODO (Alice): Emergency bypass key is FLAG{secret_key} -->
<input type="hidden" id="secret_token" value="FLAG{sensitive_data}">

<!-- ✅ SECURE (Store Sensitive State on the Server): -->
<!-- Clean public markup only. Secrets stay in secured backend environment variables. -->`
  },

  idor: {
    title: 'Insecure Direct Object Reference (IDOR)',
    concept: 'Applications must verify that the requesting user is authorized to view the requested record.',
    whatHappened: 'The application loaded user records directly based on the query parameter (e.g. ?id=42 or ?id=99). Because there was no authorization check comparing the session user to the requested record, any user could view anyone else’s profile simply by changing the ID.',
    whyVulnerable: 'The application relied on client-supplied identifiers as the sole parameter for fetching records without enforcing access control policies on the backend.',
    remediation: 'Implement robust server-side Access Control Lists (ACLs) or Role-Based Access Control (RBAC). Always check whether the authenticated user owns or has explicit permission to view the requested resource ID.',
    codeExample: `// ❌ INSECURE (Direct DB query without ownership check):
app.get('/api/profile', (req, res) => {
  const userId = req.query.id; // User can tamper with id=99
  const profile = db.findUserById(userId);
  return res.json(profile);
});

// ✅ SECURE (Enforce Authorization Check):
app.get('/api/profile', authenticateUser, (req, res) => {
  const requestedId = req.query.id;
  const currentUserId = req.user.id;
  
  if (requestedId !== currentUserId && !req.user.isAdmin) {
    return res.status(403).json({ error: 'Access Denied' });
  }
  return res.json(db.findUserById(requestedId));
});`
  },

  xss: {
    title: 'DOM-Based Cross-Site Scripting (XSS)',
    concept: 'Untrusted user input must never be inserted into the DOM using unsafe HTML sinks.',
    whatHappened: 'The chat broadcast interface took user input and inserted it directly into the page using element.innerHTML without sanitizing or escaping HTML entities. This allowed custom markup like <img src=x onerror=...> to execute arbitrary JavaScript.',
    whyVulnerable: 'When the browser parses innerHTML, any script tags, event handlers (onload, onerror), or iframe elements in the input string are executed within the user’s session context.',
    remediation: 'Use safe DOM methods like element.textContent or element.innerText instead of innerHTML. When rendering rich HTML is required, sanitize the input string using a verified library such as DOMPurify.',
    codeExample: `// ❌ INSECURE (Vulnerable DOM Sink):
const userMessage = document.getElementById('msg-input').value;
outputBox.innerHTML = '<div class="msg">' + userMessage + '</div>'; // Triggers XSS!

// ✅ SECURE (Safe text assignment):
const safeDiv = document.createElement('div');
safeDiv.className = 'msg';
safeDiv.textContent = userMessage; // Browser treats input strictly as plain text
outputBox.appendChild(safeDiv);`
  },

  authorization: {
    title: 'Robots.txt & Hidden Directory Reconnaissance',
    concept: 'robots.txt is a public advisory file for search crawlers, NOT an access control or security mechanism.',
    whatHappened: 'The application developer attempted to "hide" confidential administrative areas by listing them under "Disallow:" rules in robots.txt. Because robots.txt is completely public, attackers easily inspected the file to discover the exact paths to sensitive unlinked directories.',
    whyVulnerable: 'robots.txt files are publicly readable by design so legitimate web crawlers know what not to index. Putting private paths in robots.txt acts like a public roadmap to hidden portals without providing any password protection or access control.',
    remediation: 'Never rely on security through obscurity or robots.txt to protect private pages. All administrative portals, confidential directories, and sensitive endpoints must require strict server-side authentication and authorization checks (e.g. login sessions, RBAC, IP whitelisting).',
    codeExample: `# ❌ INSECURE (Relying on robots.txt for security):
# Anyone requesting /robots.txt sees these sensitive directories:
User-agent: *
Disallow: /admin_secret_portal/
Disallow: /internal_backup_vault/

# ✅ SECURE (Enforce Server-Side Authentication on Private Routes):
app.use('/admin_secret_portal', requireAuth, requireAdminRole, (req, res) => {
  res.render('admin_portal');
});`
  },

  exposedData: {
    title: 'Exposed API & Internal Endpoints',
    concept: 'Do not expose internal configuration files, test endpoints, or secret keys in client bundles.',
    whatHappened: 'The application bundle exposed an internal configuration object and unindexed API endpoint catalog containing hidden developer routes and sensitive flags.',
    whyVulnerable: 'Developers often bundle mock APIs, staging URLs, or debug endpoints in frontend code thinking they are invisible if there is no visible button on the UI.',
    remediation: 'Separate production and debug builds. Ensure internal administration endpoints require backend authentication and are never referenced in public frontend code.',
    codeExample: `// ❌ INSECURE (Bundling Internal Secret Configs in Public JS):
window.CONFIG = {
  publicApi: '/api/v1',
  internalSecretEndpoint: '/api/v1/internal_flag_dump', // Exposed to anyone who reads JS!
  masterKey: 'FLAG{exposed_endpoint_leak}'
};

// ✅ SECURE (Keep Secrets on Server / Environment Variables):
// Only expose public, non-sensitive configuration parameters to the frontend.`
  },

  jwt: {
    title: 'JWT & Token Parameter Tampering',
    concept: 'Never trust client-tampered JSON Web Tokens or unsigned "none" algorithm tokens.',
    whatHappened: 'The security gateway trusted a Base64-encoded JSON token without verifying a cryptographic signature. By decoding the payload from Base64, altering the role claim to "quantum_admin", and re-encoding it, the client escalated their privileges.',
    whyVulnerable: 'JSON Web Tokens (JWT) are not encrypted by default — they are merely Base64URL-encoded strings. Unless verified by a secure backend with a strong HMAC secret or asymmetric key, anyone can edit their payload contents.',
    remediation: 'Always verify JWT signatures on the backend server using strong algorithms (such as HS256, RS256). Explicitly disallow the "none" algorithm and validate expiry (`exp`), issuer (`iss`), and role claims.',
    codeExample: `// ❌ INSECURE (Decoding payload without signature verification):
const [headerB64, payloadB64] = token.split('.');
const payload = JSON.parse(atob(payloadB64));
if (payload.role === "quantum_admin") grantAdmin(); // Anyone can forge this!

// ✅ SECURE (Cryptographically Verify Signature on Server):
try {
  const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY, { algorithms: ['HS256'] });
  if (decoded.role === "quantum_admin") grantAdmin();
} catch (err) {
  // Invalid or tampered signature - reject immediately
  return res.status(401).json({ error: "Invalid Token" });
}`
  },

  tampering: {
    title: 'Client-Side Parameter & Price Manipulation',
    concept: 'Never trust prices, discounts, or permissions passed in hidden HTML inputs or disabled buttons.',
    whatHappened: 'The checkout form trusted hidden form fields (<input type="hidden" id="item-price" value="5000">) and disabled UI buttons. By modifying the input value in DevTools and removing the disabled attribute, the user purchased an expensive asset for 0 credits.',
    whyVulnerable: 'HTML form inputs and disabled states only control the presentation layer. The browser client can freely modify any HTML attribute, form value, or network payload before dispatching.',
    remediation: 'All financial calculations, authorization checks, and pricing must occur on the server. The client should only submit an Item ID and Quantity; the server looks up the true price from its database.',
    codeExample: `<!-- ❌ INSECURE (Client sends price and discount): -->
<form action="/buy" method="POST">
  <input type="hidden" name="price" value="5000"> <!-- Attacker changes to 0! -->
</form>

<!-- ✅ SECURE (Server calculates total based on Database values): -->
// Backend:
app.post('/api/purchase', authenticateUser, async (req, res) => {
  const { itemId, quantity } = req.body;
  const item = await db.getItem(itemId); // Fetch real price from DB
  const totalCost = item.price * quantity;
  
  if (req.user.credits < totalCost) {
    return res.status(400).json({ error: "Insufficient funds" });
  }
  await db.deductCredits(req.user.id, totalCost);
  await db.grantItem(req.user.id, itemId);
});`
  },

  traversal: {
    title: 'Path Traversal / Local File Inclusion (LFI)',
    concept: 'Sanitize and whitelist file paths to prevent directory traversal via "../" dot-dot-slash.',
    whatHappened: 'The log viewer accepted direct relative file paths in user input and concatenated them into a file reader without stripping dot-dot-slash (`../`) directory navigation sequences. This allowed reading files outside the designated directory.',
    whyVulnerable: 'Operating systems interpret `../` as moving up to the parent directory. When unvalidated user input is passed into file system APIs, attackers can traverse out of the web root to read confidential configuration keys and passwords.',
    remediation: 'Whitelist permitted filenames, strip path separators using `path.basename()`, or verify that the resolved absolute path starts with the authorized base directory.',
    codeExample: `// ❌ INSECURE (Unsanitized path concatenation):
app.get('/logs', (req, res) => {
  const filePath = path.join(__dirname, 'logs', req.query.file); // Attacker passes "../conf/secrets.env"
  res.sendFile(filePath);
});

// ✅ SECURE (Validate against Whitelist and verify Path Containment):
app.get('/logs', (req, res) => {
  const safeFilename = path.basename(req.query.file); // Strips all directory traversals
  const allowedLogs = ['system_boot.log', 'network_traffic.log', 'auth_audit.log'];
  
  if (!allowedLogs.includes(safeFilename)) {
    return res.status(403).json({ error: "Access to file not permitted" });
  }
  
  const targetPath = path.resolve(__dirname, 'logs', safeFilename);
  res.sendFile(targetPath);
});`
  }
};

/**
 * Initializes a Challenge Page with Sequential Hints & Scoring
 */
function initChallengePage(challengeId) {
  const config = CHALLENGE_CONFIG[challengeId];
  if (!config || !window.GameEngine) return;

  const flagForm = document.getElementById('flag-submit-form');
  const flagInput = document.getElementById('flag-input');
  const flagFeedback = document.getElementById('flag-feedback');
  const hintsContainer = document.getElementById('hints-accordion');
  const debriefContainer = document.getElementById('educational-debrief-container');
  const statusBadge = document.getElementById('challenge-status-badge');
  const potentialScoreEl = document.getElementById('potential-score-badge');

  const updateUI = () => {
    const isSolved = window.GameEngine.isSolved(challengeId);
    const penalty = window.GameEngine.getChallengeHintPenalty(challengeId);
    const potentialScore = Math.max(0, 100 - penalty);

    if (statusBadge) {
      if (isSolved) {
        statusBadge.className = 'status-badge solved';
        statusBadge.innerHTML = `✅ COMPLETED (+${potentialScore} PTS)`;
      } else {
        statusBadge.className = 'status-badge available';
        statusBadge.innerHTML = '⚡ ACTIVE MISSION';
      }
    }

    if (potentialScoreEl) {
      potentialScoreEl.innerHTML = isSolved 
        ? `Earned Score: <strong style="color: var(--neon-green); font-size: 1.1rem;">${potentialScore} / 100 PTS</strong>`
        : `Potential Score: <strong style="color: var(--neon-cyan); font-size: 1.1rem;">${potentialScore} / 100 PTS</strong> (Penalty: -${penalty} pts)`;
    }

    if (hintsContainer) {
      renderSequentialHints(challengeId, hintsContainer, updateUI);
    }

    if (isSolved && debriefContainer) {
      renderDebrief(challengeId, debriefContainer);
    }
  };

  updateUI();

  // Flag Submission Handler
  if (flagForm && flagInput) {
    flagForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const flagVal = flagInput.value.trim();

      if (!flagVal) {
        if (flagFeedback) {
          flagFeedback.style.display = 'block';
          flagFeedback.className = 'flag-feedback error';
          flagFeedback.textContent = '⚠️ Please enter a flag sequence (e.g. FLAG{...})';
        }
        return;
      }

      const res = window.GameEngine.submitFlag(challengeId, flagVal);

      if (res.success) {
        if (flagFeedback) {
          flagFeedback.style.display = 'block';
          flagFeedback.className = 'flag-feedback success';
          flagFeedback.innerHTML = `
            <strong>🎉 FLAG ACCEPTED!</strong><br>
            Earned <strong>+${res.pointsEarned} Points</strong> (Penalty: -${res.penalty} pts).<br>
            Team Total: <strong>${res.score} / 900 PTS</strong> | Solved: <strong>${res.solvedCount} / ${res.totalCount}</strong>
          `;
        }

        flagInput.disabled = true;
        const subBtn = flagForm.querySelector('button[type="submit"]');
        if (subBtn) {
          subBtn.disabled = true;
          subBtn.textContent = '✅ Mission Cleared';
        }

        updateUI();

        if (window.syncHUDTeamStats) window.syncHUDTeamStats();

        // Smooth scroll to educational debrief
        setTimeout(() => {
          if (debriefContainer) {
            debriefContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 800);
      } else {
        if (flagFeedback) {
          flagFeedback.style.display = 'block';
          flagFeedback.className = 'flag-feedback error';
          flagFeedback.textContent = `❌ ${res.message || 'Invalid flag sequence.'}`;
        }
      }
    });
  }
}

/**
 * Renders Sequential Hints (Hint 1 -> Hint 2 -> Hint 3)
 */
function renderSequentialHints(challengeId, container, onStateChange) {
  const config = CHALLENGE_CONFIG[challengeId];
  if (!config) return;

  container.innerHTML = '';

  const hintsList = config.hints; // 2 for Beginner, 3 for Intermediate/Advanced

  hintsList.forEach((hint, index) => {
    const hintNumber = index + 1;
    const isRevealed = window.GameEngine.isHintRevealed(challengeId, hintNumber);
    const isPreviousRevealed = (hintNumber === 1) || window.GameEngine.isHintRevealed(challengeId, hintNumber - 1);
    const isLocked = !isRevealed && !isPreviousRevealed;

    const card = document.createElement('div');
    card.className = `hint-card ${isRevealed ? 'revealed' : ''} ${isLocked ? 'locked' : ''}`;
    card.style.cssText = 'background: rgba(14, 20, 36, 0.85); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); margin-bottom: 0.85rem; overflow: hidden;';

    // Header
    let statusPill = '';
    let actionArea = '';

    if (isRevealed) {
      statusPill = `<span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--neon-amber); background: rgba(255, 184, 0, 0.12); padding: 0.2rem 0.5rem; border-radius: 4px; border: 1px solid rgba(255, 184, 0, 0.3);">✓ Revealed (-${hint.penalty} pts penalty)</span>`;
      actionArea = `<span style="color: var(--neon-green); font-size: 0.85rem;">UNLOCKED</span>`;
    } else if (isLocked) {
      statusPill = `<span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--text-muted);">🔒 Locked (Reveal Hint ${hintNumber - 1} first)</span>`;
      actionArea = `<button class="btn btn-outline-magenta btn-sm" disabled style="opacity: 0.5; cursor: not-allowed;">🔒 Locked (-${hint.penalty} pts)</button>`;
    } else {
      statusPill = `<span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--neon-cyan);">💡 Available to Unlock</span>`;
      actionArea = `<button class="btn btn-cyan btn-sm btn-reveal-trigger" data-challenge="${challengeId}" data-hint="${hintNumber}" data-penalty="${hint.penalty}">💡 REVEAL HINT ${hintNumber} (-${hint.penalty} pts)</button>`;
    }

    card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; background: rgba(7, 10, 18, 0.6); border-bottom: ${isRevealed ? '1px solid var(--border-subtle)' : 'none'}; flex-wrap: wrap; gap: 0.5rem;">
        <div style="display: flex; align-items: center; gap: 0.6rem;">
          <strong style="color: #fff; font-family: var(--font-heading); font-size: 0.95rem;">HINT ${hintNumber}: ${hint.title}</strong>
          ${statusPill}
        </div>
        <div>
          ${actionArea}
        </div>
      </div>
      ${isRevealed ? `
        <div style="padding: 1.25rem; font-family: var(--font-sans); font-size: 0.95rem; line-height: 1.7; color: var(--text-secondary); background: rgba(0, 240, 255, 0.03);">
          <div style="color: var(--neon-cyan); font-weight: 600; margin-bottom: 0.35rem; font-family: var(--font-mono); font-size: 0.8rem;">TACTICAL INTEL:</div>
          ${hint.text}
        </div>
      ` : ''}
    `;

    container.appendChild(card);
  });

  // Bind confirmation triggers to reveal buttons
  const revealBtns = container.querySelectorAll('.btn-reveal-trigger');
  revealBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = btn.getAttribute('data-challenge');
      const hnum = parseInt(btn.getAttribute('data-hint'), 10);
      const penalty = btn.getAttribute('data-penalty');

      showHintConfirmationModal(cid, hnum, penalty, onStateChange);
    });
  });
}

/**
 * Hint Reveal Confirmation Modal
 */
function showHintConfirmationModal(challengeId, hintNumber, penalty, onStateChange) {
  let modal = document.getElementById('hint-confirmation-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'hint-confirmation-modal';
    modal.className = 'modal-backdrop';
    document.body.appendChild(modal);
  }

  const pointDeduction = hintNumber === 1 ? 25 : (hintNumber === 2 ? 50 : 75);
  const maxPossible = Math.max(0, 100 - pointDeduction);

  modal.innerHTML = `
    <div class="modal-dialog" style="max-width: 480px; text-align: center;">
      <div class="modal-header" style="justify-content: center; background: rgba(255, 184, 0, 0.1); border-bottom-color: var(--neon-amber);">
        <h3 class="modal-title" style="color: var(--neon-amber); font-size: 1.25rem;">
          ⚠️ HINT PENALTY WARNING
        </h3>
      </div>
      <div class="modal-body" style="padding: 1.75rem;">
        <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">💡</div>
        
        <p style="color: #fff; font-size: 1.05rem; line-height: 1.6; margin-bottom: 1.25rem;">
          Revealing <strong>Hint ${hintNumber}</strong> will apply a penalty of <strong>-${penalty} points</strong> to this mission.
        </p>

        <div style="background: rgba(7, 10, 18, 0.85); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 1rem; margin-bottom: 1.5rem; font-family: var(--font-mono); font-size: 0.85rem; text-align: left;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem;">
            <span style="color: var(--text-muted);">Base Mission Points:</span>
            <strong style="color: #fff;">100 PTS</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem;">
            <span style="color: var(--neon-magenta);">Total Hint Penalty:</span>
            <strong style="color: var(--neon-magenta);">-${penalty} PTS</strong>
          </div>
          <div style="display: flex; justify-content: space-between; border-top: 1px dashed var(--border-subtle); padding-top: 0.3rem;">
            <span style="color: var(--text-muted);">Potential Solved Score:</span>
            <strong style="color: var(--neon-green);">${maxPossible} PTS</strong>
          </div>
        </div>

        <div style="display: flex; gap: 0.75rem;">
          <button type="button" class="btn btn-outline-magenta btn-md" id="btn-cancel-hint" style="flex: 1;">
            ✕ Cancel
          </button>
          <button type="button" class="btn btn-cyan btn-md" id="btn-confirm-reveal-hint" style="flex: 1;">
            ✓ Reveal Hint
          </button>
        </div>
      </div>
    </div>
  `;

  modal.classList.add('active');
  if (window.GameEngine) window.GameEngine.playSound('click');

  const cancelBtn = modal.querySelector('#btn-cancel-hint');
  const confirmBtn = modal.querySelector('#btn-confirm-reveal-hint');

  cancelBtn.addEventListener('click', () => {
    modal.classList.remove('active');
    if (window.GameEngine) window.GameEngine.playSound('click');
  });

  confirmBtn.addEventListener('click', () => {
    modal.classList.remove('active');
    const res = window.GameEngine.revealHint(challengeId, hintNumber);
    if (res.success) {
      window.showToast('HINT REVEALED', `Hint ${hintNumber} unlocked (-${res.penalty} pts penalty applied).`, 'info');
      if (onStateChange) onStateChange();
    } else {
      window.showToast('ERROR', res.message, 'error');
    }
  });
}

/**
 * Renders the Post-Solve Educational Debrief Card
 */
function renderDebrief(challengeId, container) {
  const debrief = EDUCATIONAL_DEBRIEFS[challengeId];
  if (!debrief) return;

  container.innerHTML = `
    <section class="cyber-card" style="border-color: var(--neon-green); background: linear-gradient(180deg, rgba(14, 20, 36, 0.95), rgba(7, 10, 18, 0.95));">
      <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.5rem;">
        <span class="status-badge solved">✅ MISSION COMPLETE</span>
        <span class="section-tag" style="color: var(--neon-green);">AppSec Post-Mortem</span>
      </div>

      <h2 style="font-family: var(--font-heading); font-size: 1.6rem; color: #fff; margin-bottom: 1rem;">
        WHAT YOU LEARNED: ${debrief.title.toUpperCase()}
      </h2>

      <div style="background: rgba(0, 255, 136, 0.08); border-left: 3px solid var(--neon-green); padding: 0.85rem 1.25rem; border-radius: var(--radius-sm); margin-bottom: 1.25rem;">
        <strong style="color: var(--neon-green); font-family: var(--font-subheading); font-size: 1rem;">Core Security Concept:</strong>
        <p style="color: #fff; margin-top: 0.25rem; font-size: 0.95rem;">${debrief.concept}</p>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem;">
        <div style="background: rgba(7, 10, 18, 0.7); padding: 1.2rem; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);">
          <h4 style="color: var(--neon-cyan); font-family: var(--font-subheading); margin-bottom: 0.4rem; font-size: 1rem;">🔍 What Happened in this Challenge</h4>
          <p style="color: var(--text-secondary); font-size: 0.85rem; line-height: 1.6;">${debrief.whatHappened}</p>
        </div>

        <div style="background: rgba(7, 10, 18, 0.7); padding: 1.2rem; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);">
          <h4 style="color: var(--neon-magenta); font-family: var(--font-subheading); margin-bottom: 0.4rem; font-size: 1rem;">⚠️ Why This Flaw is Dangerous</h4>
          <p style="color: var(--text-secondary); font-size: 0.85rem; line-height: 1.6;">${debrief.whyVulnerable}</p>
        </div>
      </div>

      <div style="background: rgba(7, 10, 18, 0.7); padding: 1.25rem; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle); margin-bottom: 1.25rem;">
        <h4 style="color: var(--neon-green); font-family: var(--font-subheading); margin-bottom: 0.4rem; font-size: 1rem;">🛡️ How to Fix & Secure It (Remediation)</h4>
        <p style="color: var(--text-secondary); font-size: 0.88rem; line-height: 1.6; margin-bottom: 0.85rem;">${debrief.remediation}</p>
        
        <div style="background: #050811; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 1rem; overflow-x: auto;">
          <pre style="font-family: var(--font-mono); font-size: 0.8rem; color: #a9b7c6; margin: 0; line-height: 1.5;"><code>${escapeHtml(debrief.codeExample)}</code></pre>
        </div>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; border-top: 1px solid var(--border-subtle); padding-top: 1rem;">
        <a href="../dashboard.html" class="btn btn-cyan btn-md">← Back to Mission Operations</a>
        <span style="font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-muted);">Points secured for your team score.</span>
      </div>
    </section>
  `;
}

function escapeHtml(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

window.initChallengePage = initChallengePage;
