# Protein Club: Community Leader Dashboard

A separate dashboard for **community leaders** of the EatProtein Protein Club.
Leaders manage their community here. Every public change goes to the
**admin panel** (`proteinclub-admin`) for approval, and only approved content
appears on the **website** (`proteinclub`).

Same theme as the website and admin panel: teal `#006B63`, orange `#FF6A00`,
green `#7CC242`, Manrope font.

## Run

```bash
npm install
npm run dev      # http://localhost:3200
npm run build    # production build in dist/
npm run api      # optional: the shared demo API alone on http://localhost:3300/api
```

## Demo mode (default, no server needed)

With `VITE_COMMUNITY_API_URL` empty or unset, the app runs on its own: the
Community API runs **in the browser** (`src/api/browserApi.js`), starting from
`mock-api/seed.json` and saving to localStorage. This is how the static deploy
(e.g. Vercel) works.

There is no admin panel in this mode, so each waiting request has a
**"Play the admin"** box (Approval Requests → open a request, or "Review as
admin" on a waiting item). Approve it, ask for changes or reject it to walk
through the whole flow. Settings → *Reset demo data* puts everything back.

`vercel.json` sends every page URL to `index.html`, so refreshing `/members`
and other pages works on Vercel.

## Connected to a server (website + admin panel flow)

Set `VITE_COMMUNITY_API_URL=http://localhost:3200/api` (or the real backend)
in `.env` and restart the dev server. To see the whole flow, run all three projects:

| Project | Command | URL |
| --- | --- | --- |
| Website | `npm run dev` in `proteinclub` | http://localhost:3000 |
| Admin panel | `npm run dev` in `proteinclub-admin` | http://localhost:3100 (admin / admin123) |
| Leader dashboard | `npm run dev` in `proteinclub-leader` | http://localhost:3200 |

The website and admin panel find the API through `VITE_COMMUNITY_API_URL`
(`http://localhost:3200/api`). Restart their dev servers after changing `.env`.

## Sign in (demo)

Mobile number + OTP. Any 6-digit OTP works in the demo. The login page lists
the demo leaders; tap one to fill the number.

| Leader | Mobile | Communities |
| --- | --- | --- |
| Rohit Varma | 9848011223 | Build Muscle |
| Priya Sharma | 9440056789 | Weight Management, Family Nutrition (switch in the header) |
| Sita Reddy | 9900122334 | Women's Protein |
| Manoj Kumar | 9876543210 | Vizag Protein |

## Pages

| Page | What leaders do |
| --- | --- |
| Dashboard | Members, activity, goal hit rate, member growth chart, latest requests and their status, to-do list, quick actions |
| Community Details | Edit name, short name, category, goal, description, about, benefits, welcome message (with a preview of the website card); edit the rules |
| Members | Search and filter; mute for 7 days; make or remove moderators; remove a member (with a reason); invite link; export CSV |
| Posts & Moderation | Create, edit, pin, remove your posts; see what's waiting; handle reported member posts (hide / keep / restore) |
| Challenges | Create, edit, end community challenges (length, start date, goal, coins, daily tasks); review members' daily proofs |
| Events | Create, edit, cancel webinars, workshops and meetups (online link or venue, seats, host) |
| Approval Requests | Every change sent, its status, the admin's note, before/after view, history; withdraw or fix and resend |
| Settings | Leader profile, notifications, what needs approval, reset demo data |

## What needs admin approval

| Sent to the admin first | Works right away |
| --- | --- |
| Community details and rules | Hiding a reported post (admin can restore) |
| Posts: new, edit, pin/unpin, remove | Muting a member for 7 days |
| Challenges: new, edit, end | Approving / rejecting challenge proofs |
| Events: new, edit, cancel | |
| Removing a member, changing a moderator | |

A request is **Waiting for approval** → the admin **approves** (it goes live),
**asks for changes** (the leader fixes it and sends again) or **rejects** it
(with a note). Leaders can withdraw a request while it waits.

## Demo API (`mock-api/`)

`mock-api/communityApi.js` is a small stand-in for the backend. The dev server
mounts it at `/api` (see `vite.config.js`). Data is saved in
`mock-api/db.json`, created from `mock-api/seed.json`; delete `db.json` to start
over.

| Endpoint | Used by |
| --- | --- |
| `GET /api/requests?communityId=&status=&leaderId=` | Leader, admin |
| `POST /api/requests` | Leader sends a change |
| `PATCH /api/requests/:id` | Leader edits a waiting / sent-back request |
| `POST /api/requests/:id/withdraw` | Leader |
| `POST /api/requests/:id/review` `{ decision: approve \| reject \| changes, note, reviewer }` | Admin |
| `GET /api/published` · `GET /api/published/:communityId` | Website, leader |

## Backend APIs to build

Replace the demo API with real endpoints (same request/response shapes), then
set `VITE_COMMUNITY_API_URL` in all three projects and remove the plugin from
`vite.config.js`.

| # | API | Notes |
| --- | --- | --- |
| L0 | Leader auth: send OTP, verify OTP → leader session (JWT) | Only members with an approved leader role |
| L1 | Change requests: create, list, edit, withdraw | Server checks the leader runs that community |
| L2 | Admin review: approve / ask for changes / reject | Admins only; applies the change on approve; notifies the leader |
| L3 | Published community content | What the website reads; approved data only |
| L4 | Community members: list, mute/unmute | Leader of that community |
| L5 | Challenge proofs: list, approve, reject | Approve credits the day's coins |
| L6 | Reports in the community: list, hide, keep, restore | Hidden posts stay visible to admins |
| L7 | Community stats: members, activity, growth | Dashboard |
| L8 | Notifications to leaders | Approved / changes asked / rejected; new reports |

Moderation data (members, proofs, reports) is demo data in the browser's
localStorage (`src/data/seed.js`, `src/store/LeaderStore.jsx`) until L4–L7 exist.
