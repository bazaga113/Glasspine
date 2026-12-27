# Glasspine: the first weeks

A prototype for the "Grow" build challenge: help new residents become active by resolving a real worry early, and show how we would know it works.

## Run it

Needs Node 22.22.3+, 24.15+, or 26+.

```bash
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Open http://localhost:4200. To use a key, copy `.env.example` to `.env` and put it there. The key stays on the local server and never reaches the browser.

Each answer says whether it is live. Without credentials, the five **Explain** buttons and the maintenance example show answers labeled as samples; anything else says Guide is unavailable.

**Try this:** open the invite → explain the package locker charge → send the message → try a practice request → skip to day 11 → use the example → send the request → see whether it's working. Then type "I smell gas".

## Decisions and tradeoffs

**Bet:** residents become active when Glasspine settles a real worry, not when they finish a tour. Three moments: an invite that leads with the first bill (day 0), explaining that bill (day 2), and the first repair (day 11).

**Active** means two different real tasks in 21 days (my assumption). Practice maintenance requests don't count.

**Finding why:** the funnel runs from signing to active. Age and device show *who* is missing; the step where they stop suggests *why*. 65+ failing at login needs a different fix than Gen Z not returning.

**Age, with limits:** optional, banded, groups of 50+, hidden from managers, screening and Guide. Fixes are open to everyone. Legal should review. Race, religion, disability and family status are excluded: more sensitive, no clear fix.

**Fixing the source:** each Guide question is stored as a theme, not wording. Themes that stay unresolved prompt a change to the bill, lease or screen, approved by a person.

**Trust over coverage:** Guide quotes the lease or says it's silent. Fixed rules catch gas, fire and flooding before AI, and over-warn on purpose.

**Knowing it works:** randomize by building. Expand only if the gain's low end is 3+ points, at most 1% of emergencies are rated too low, and manager messages rise 10% or less. Tradeoff: this tests the bundle, not each part.

**Real:** Claude calls, safety rules, event tracking, decision math.
**Mocked:** resident, lease, sending, funnel, question history, experiment data.
**Deferred:** sign-in, payments, reminders, manager tools, Guide accuracy testing.

## Checks

```bash
npm test -- --watch=false
npm run check:server
npm run build
```
