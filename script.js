(() => {
  'use strict';

  /* ==================== THEME TOGGLE ==================== */
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('dsm-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

  function applyTheme(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      themeBtn.setAttribute('aria-pressed', 'true');
      themeBtn.setAttribute('aria-label', 'Switch to light theme');
    } else {
      root.removeAttribute('data-theme');
      themeBtn.setAttribute('aria-pressed', 'false');
      themeBtn.setAttribute('aria-label', 'Switch to dark theme');
    }
  }

  applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('dsm-theme', next);
  });

  /* ==================== PROJECT FILTERS ==================== */
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const cards = Array.from(document.querySelectorAll('.project-card'));
  const filterStatus = document.getElementById('filter-status');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      let visibleCount = 0;

      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      cards.forEach((card) => {
        const cats = (card.dataset.category || '').split(/\s+/);
        const show = filter === 'all' || cats.includes(filter);
        card.hidden = !show;
        if (show) visibleCount += 1;
      });

      filterStatus.textContent = `Showing ${visibleCount} project${visibleCount === 1 ? '' : 's'}.`;
    });
  });

  /* ==================== ZARVIS LIVE RULE SIMULATOR ==================== */
  const simState = document.getElementById('sim-state');
  const simMsg = document.getElementById('sim-msg');
  const simRun = document.getElementById('sim-run');
  const simBadge = document.getElementById('sim-badge');
  const simTrace = document.getElementById('sim-trace');
  const simReply = document.getElementById('sim-reply');

  function evaluateZarvis() {
    const state = simState.value;
    const msg = simMsg.value;
    let badge = '';
    let traces = [];
    let reply = '';
    let silent = false;

    if (state === 'before_shift' || state === 'weekend') {
      badge = 'Case A · Outside Shift / OOO';
      traces.push(
        state === 'before_shift'
          ? 'Time check: 11:15 AM IST is before 2:30 PM IST shift start → Case A.'
          : 'Time check: Saturday 3:00 PM IST (weekend) → Case A.'
      );
      if (msg === 'ping') {
        traces.push('Intent: Short greeting/check-in with no question yet → invite sender to leave details (skip premature "I\'ll pass it along").');
        reply = 'Hey Alex! Divya is currently out of office (shift starts at 2:30 PM IST). Feel free to leave your message here, and I\'ll pass it along to her!';
      } else if (msg === 'congrats') {
        traces.push('Intent: Celebration/congratulations → warm response, no meeting scheduling prompt.');
        reply = 'Thank you so much, Alex! Divya is currently out of office (shift starts at 2:30 PM IST) — I\'ll definitely pass your congratulations along to her!';
      } else if (msg === 'slots') {
        traces.push('Intent: Availability inquiry → inspect Calendar (ignoring shift/office markers) and return open IST windows.');
        reply = 'Hey Alex! Divya is out of office right now, but her open slots in her next shift (2:30 PM – 10:30 PM IST) are 3:00 PM – 4:15 PM IST and 6:00 PM – 7:30 PM IST.';
      } else if (msg === 'zarvis') {
        traces.push('Intent: Addressed Zarvis directly while OOO → acknowledge as PA and note shift start.');
        reply = 'Hey Alex! I\'m Zarvis, Divya\'s PA. She\'s currently out of office (shift starts at 2:30 PM IST) — drop your question here and I\'ll make sure she sees it as soon as she\'s online.';
      } else {
        traces.push('Intent: Actionable work request while OOO → confirm status and handoff.');
        reply = 'Got it, Alex! Divya is currently out of office (shift starts at 2:30 PM IST) — I\'ll pass your review request along so she sees it as soon as she logs in.';
      }
      traces.push('Privacy guardrail: Internal shift/location calendar tags stripped.');
    } else if (state === 'in_call') {
      badge = 'Case B · In Active Calendar Call';
      traces.push('Calendar check: Active meeting overlaps 4:10 PM IST (ends 4:45 PM IST) → Case B.');
      traces.push('Privacy guardrail: Meeting title and attendee list strictly withheld.');
      if (msg === 'ping') {
        traces.push('Intent: Short check-in only → state call end time and invite message.');
        reply = 'Hey Alex! Divya is currently in a call until 4:45 PM IST. Feel free to type your message or question here, and I\'ll pass it along to her!';
      } else if (msg === 'slots') {
        traces.push('Intent: Availability inquiry → share next free windows after 4:45 PM IST.');
        reply = 'Hey Alex! Divya is in a call until 4:45 PM IST. Her next open windows today are 4:45 PM – 6:00 PM IST and 7:30 PM – 9:00 PM IST.';
      } else if (msg === 'congrats') {
        traces.push('Intent: Celebration → acknowledge warmly without asking to schedule a meeting.');
        reply = 'Thank you so much, Alex! Divya is in a call until 4:45 PM IST — I\'ll pass your congratulations along right after!';
      } else {
        traces.push('Intent: Concrete request/question → confirm pass-along after call.');
        reply = 'Got it, Alex — Divya is currently in a call until 4:45 PM IST. I\'ll pass this along and she\'ll get back to you right after!';
      }
    } else {
      badge = 'Case C · In Shift & Free';
      traces.push('Calendar check: 5:30 PM IST within 2:30 PM – 10:30 PM IST shift, no overlapping calls → Case C.');
      if (msg === 'slots') {
        traces.push('Intent: Explicit availability inquiry → return free IST windows.');
        reply = 'Divya is currently free! Her open windows today are now – 6:30 PM IST and 7:30 PM – 9:00 PM IST.';
      } else if (msg === 'zarvis') {
        traces.push('Exception matched: Sender explicitly greeted "Zarvis" by name → respond warmly even while free.');
        reply = 'Yeah, tell me! I\'m Zarvis, Divya\'s PA — how can I help you?';
      } else {
        traces.push('Noise suppression rule: Divya is free at her desk for an @Divya ping → return NO_REPLY so she responds directly.');
        reply = 'NO_REPLY  (Silent — Divya is available at her desk and will reply directly.)';
        silent = true;
      }
    }

    simBadge.textContent = badge;
    simTrace.innerHTML = '';
    traces.forEach((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      simTrace.appendChild(li);
    });
    simReply.textContent = reply;
    simReply.classList.toggle('is-silent', silent);
  }

  simRun.addEventListener('click', evaluateZarvis);

  /* ==================== ARCHITECTURE MODAL DIALOG ==================== */
  const dialog = document.getElementById('project-dialog');
  const dialogEyebrow = document.getElementById('dialog-eyebrow');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogBody = document.getElementById('dialog-body');
  const dialogClose = document.getElementById('dialog-close');
  let lastTrigger = null;

  const projectDetails = {
    joro: {
      eyebrow: 'Agentic AI · All Things Agentic Hackathon (Aug 2026)',
      title: 'JORO — Autonomous GCP Operations Agent',
      flow:
        '[Cloud Monitoring Telemetry] → Observe\n' +
        '       ↓\n' +
        '[Google ADK + Gemini 3.5 Flash] → Investigate & Correlate\n' +
        '       ↓\n' +
        '[FastAPI Action Engine] → Decide → Act (Live / Safe Simulation) → Verify',
      highlights: [
        'Moves beyond passive alert dashboards to proactive, explainable incident investigation and remediation.',
        'Separates real Google Cloud Monitoring telemetry from controlled recovery simulations (e.g., checkout-api misconfiguration tests) so unsafe actions never touch production infrastructure.',
        'Outputs clear operator explanations detailing what failed, why it failed, and how the verification step confirmed recovery.'
      ],
      links: [
        { label: 'View JORO on GitHub', href: 'https://lnkd.in/gb82t4TW' },
        { label: 'View JORO on Devpost', href: 'https://lnkd.in/gWfqiycV' }
      ]
    },
    gemex: {
      eyebrow: 'Conversational AI · Feb – Mar 2026',
      title: 'Gemex — Dialogflow CX Support Email Assistant',
      flow:
        'Before:  2 Flows · 24 Pages  (fragmented routing, harder maintenance)\n' +
        '   ↓     State-machine consolidation & parameter reuse\n' +
        'After:   1 Flow  ·  7 Pages  (~71% complexity reduction, identical coverage)',
      highlights: [
        'Built end-to-end conversational support assistant using Dialogflow CX and Google Cloud Run.',
        'Iteratively consolidated redundant page transitions and shared parameter validation to shrink the conversation graph from 24 pages to 7.',
        'Improved maintainability, reduced transition bugs, and preserved full handling across diverse customer email intents.'
      ],
      links: []
    },
    zarvis: {
      eyebrow: 'Workspace Flows · Gemini AI Assistant (2026)',
      title: 'Zarvis — Calendar- & Shift-Aware Google Chat Assistant',
      flow:
        '[@Mention in Google Chat]\n' +
        '   ↓\n' +
        '[IST Shift Window + Google Calendar Check]\n' +
        '   ├── Outside Shift / OOO  → Contextual OOO reply or open IST slots\n' +
        '   ├── Active Meeting       → Private status reply with end time (no title leak)\n' +
        '   └── In Shift & Free      → Reply if "Zarvis" or slots asked; else NO_REPLY',
      highlights: [
        'Filters out internal shift blocks and all-day office markers when determining true busy/free state.',
        'Distinguishes bare greetings ("you there?") from actionable messages or congratulations so replies sound genuinely human.',
        'Enforces strict confidentiality: never reveals calendar event titles, attendees, or internal workflow instructions.'
      ],
      links: []
    },
    consultation: {
      eyebrow: 'Enterprise Support RAG · NDA-Safe Architecture Overview (2026)',
      title: 'AI Case Consultation Assistant',
      flow:
        '[Support Engineer in Google Chat]\n' +
        '   ↓\n' +
        '[Dialogflow CX] → [Cloud Run Python Webhook (europe-west3)]\n' +
        '   ↓                        ↓\n' +
        '[Case Metadata API]   [Vertex AI Search Structured Datastore]\n' +
        '   └──────────────┬─────────┘\n' +
        '         [Gemini Grounded Synthesis] → Formatted Chat Action Card',
      highlights: [
        'Led migration to native structured case-retrieval APIs while preserving low-latency regional routing on Cloud Run.',
        'Strict grounding guardrails bind Gemini responses strictly to retrieved historical consultations with graceful empty-match fallbacks.',
        'Pilot testers rated the assistant 9/10 for reducing manual troubleshooting effort.'
      ],
      links: []
    },
    workflow: {
      eyebrow: 'Support & Developer Productivity · 2026',
      title: 'Browser Page Mod Kits & Team Chat Automation',
      flow:
        'Browser Mods (USER_SCRIPT):  AI Case Summarizer (v6) · Quick Snippets (v3) · Timeslot Converter (v5)\n' +
        'Google Chat & Apps Script:   Self-Certified Email App · Attendance WFO Cards · Team Case Alerts',
      highlights: [
        'Packaged zero-setup Chrome Page Mod Kits with keyboard shortcuts, cross-tab sync, and isolated permissions (zero external network calls on Timeslot Converter).',
        'Developed and self-certified an internal Google Chat productivity app to accelerate structured customer email drafting.',
        'Automated recurring team reporting cards in Google Chat backed by Apps Script and Sheets.'
      ],
      links: []
    },
    evgrid: {
      eyebrow: 'B.Tech Top Honors Capstone · VVIT (2025)',
      title: 'Grid-Connected Hybrid Renewable Energy Systems for EV Charging',
      flow:
        '[Hybrid Renewable Sources] → [DPFC + Fuzzy Logic Controller] → [Stable EV Charging Load]',
      highlights: [
        'Designed a closed-loop control strategy combining a Distributed Power Flow Controller (DPFC) with a Fuzzy Logic Controller in MATLAB.',
        'Optimized dynamic load management and voltage/power stability under fluctuating renewable generation and EV charging demand.',
        'Contributed to graduating First Class with Top Honors in Electrical & Electronics Engineering.'
      ],
      links: []
    }
  };

  function openProjectModal(key, triggerEl) {
    const data = projectDetails[key];
    if (!data) return;
    lastTrigger = triggerEl;
    dialogEyebrow.textContent = data.eyebrow;
    dialogTitle.textContent = data.title;

    dialogBody.innerHTML = '';

    const flowHeading = document.createElement('h3');
    flowHeading.textContent = 'System Flow';
    const flowPre = document.createElement('pre');
    flowPre.className = 'dialog-flow';
    flowPre.textContent = data.flow;

    const hlHeading = document.createElement('h3');
    hlHeading.textContent = 'Key Engineering Decisions';
    const ul = document.createElement('ul');
    data.highlights.forEach((h) => {
      const li = document.createElement('li');
      li.textContent = h;
      ul.appendChild(li);
    });

    dialogBody.append(flowHeading, flowPre, hlHeading, ul);

    if (data.links.length > 0) {
      const linkRow = document.createElement('div');
      linkRow.className = 'card-actions';
      data.links.forEach((lnk) => {
        const a = document.createElement('a');
        a.href = lnk.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'btn btn-secondary btn-sm';
        a.textContent = lnk.label;
        linkRow.appendChild(a);
      });
      dialogBody.appendChild(linkRow);
    }

    dialog.showModal();
    dialogClose.focus();
  }

  document.querySelectorAll('[data-modal]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.modal, btn));
  });

  dialogClose.addEventListener('click', () => dialog.close());

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  });

  /* ==================== COPY EMAIL ==================== */
  const copyBtn = document.getElementById('copy-email-btn');
  const copyStatus = document.getElementById('copy-status');

  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      copyBtn.textContent = 'Copied email!';
      copyStatus.textContent = `Copied ${email} to clipboard.`;
      setTimeout(() => {
        copyBtn.textContent = `Copy ${email}`;
      }, 2200);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });
})();
