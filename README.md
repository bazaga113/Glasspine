# Glasspine: the first weeks

A prototype for the "Grow" build challenge: help new residents become active by resolving a real worry early, and show how we would know it works.

## Run it

Needs Node 22.22.3+, 24.15+, or 26+.

```bash
npm install
npm start
```

Open http://localhost:4200. It asks for a password, which is in the submission email.

Guide returns canned answers from the browser, with no server needed, labeled as samples: one for each **Explain** button, and the same leaking-sink example for every maintenance message. Fixed safety rules still catch emergencies on the first bill and maintenance pages.

Live Claude calls are written but untested, and off. To try them, set `LIVE` to `true` in `src/shared/live.ts`, then either run `ant auth login` ([ant CLI](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart)) or copy `.env.example` to `.env` and add an API key. The key stays on the local server and never reaches the browser.

The **Español** button switches the resident pages, Guide's answers and the safety rules to Spanish. "Is it working?" is for the team and stays in English.

**Try this:** open the invite → explain the package locker charge → send the message → go to maintenance → click "Give me an example" → send the request → see whether it's working. Then type "I smell gas".

## Decisions and tradeoffs

**Flow, not features:** the information exists but is hard to reach, so I moved the existing Guide to where worry starts.

**Bet:** residents become active when Glasspine settles a real worry, not when they finish a tour. Three moments: invite (day 0), first bill (days 2–30), first repair (day 2 onward).

**Active** means two different real tasks in 21 days (my assumption).

**Finding why:** the funnel runs from signing to active. Age and device show *who* is missing; the step where they stop suggests *why*. 65+ failing at login needs a different fix than Gen Z not returning.

**Age, with limits:** optional, banded, groups of 50+, hidden from managers, screening and Guide. Fixes are open to everyone. Race, religion, disability and family status are excluded: more sensitive, no clear fix.

**Trust over coverage:** Guide quotes the lease or says it's silent. Fixed rules catch gas, fire and flooding before AI, and over-warn on purpose.

**Knowing it works:** randomize by building. Expand only if the gain's low end is 3+ points, at most 1% of emergencies are rated too low, and manager messages rise 10% or less. Tradeoff: this tests the bundle, not each part.

**Real:** safety rules, event tracking, decision math.
**Mocked:** Guide's answers, resident, lease, paying, sending, funnel, experiment data.
**Deferred:** live Claude answers, tailored invites, sign-in, real payments, reminders, manager tools, Guide accuracy testing.

**Built, then cut for focus:** a practice request (activity, not value), and grouping Guide questions into themes to fix confusing bills and leases (next).

## Checks

```bash
npm test -- --watch=false
npm run check:server
npm run build
```
