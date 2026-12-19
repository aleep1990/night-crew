# Browser steps for parent (not done by subagent)

Deadline: 23 Dec 2026, 23:59 IST = 21:29 Istanbul / 21:59 Tehran.
Repo: https://github.com/aleep1990/night-crew
Hackathon: https://www.wemakedevs.org/hackathons/nightshift

## 1. SonarQube Cloud (free, public project)
1. Go to https://sonarcloud.io and sign in with GitHub (aleep1990).
2. Create organization from GitHub account if asked (free plan).
3. "Analyze new project" → import `aleep1990/night-crew` (public).
4. Choose automatic analysis if offered; otherwise follow the GitHub Actions
   instructions and add the SONAR_TOKEN secret in repo settings.
5. Wait for first analysis; confirm Quality Gate = Passed on main branch.
6. Copy the project URL (https://sonarcloud.io/project/overview?id=...)
   into README.md "SonarQube" line and into the submission form.
7. If gate fails: send me the issue list; fixes go through Tirion, re-push,
   re-check. Do not weaken the gate to pass.

## 2. WeMakeDevs registration + submission
1. Open https://www.wemakedevs.org/hackathons/nightshift and register
   (GitHub sign-in if offered). Solo entry is fine.
2. Submission form needs:
   - Public GitHub repo: https://github.com/aleep1990/night-crew
   - SonarQube Cloud project link (from step 1)
   - Run log: `runs/night-crew.log` in repo (>=6h unattended, timestamped)
   - Demo video <=3 min (YouTube, public) — step 3
   - Feedback form: paste from `docs/feedback-draft.md`
   - Optional social links (X + LinkedIn posts tagging Sonar, Future AGI,
     WeMakeDevs) for the keyboard bonus — only with user's exact-text approval.
3. Stop before final submit and show user the filled summary.

## 3. Demo video (<=3 min, public YouTube)
Script outline (record screen, no face needed):
1. 0:00–0:30 Tirion building: terminal with tirion session + git log.
2. 0:30–1:30 Omega crew running: `npm start`, log lines, morning report.
3. 1:30–2:30 Pull-the-plug: kill process mid-cycle, restart, show
   "resumed from checkpoint cycle N" and no duplicate triage.
4. 2:30–3:00 Morning report + SonarQube gate passing.
Upload public, title includes "Night Shift hackathon", paste link in README
and submission form. Upload only with user's approval.
