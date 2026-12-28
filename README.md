# Protein Club: Protein Ambassador Dashboard

A separate dashboard for **Protein Ambassadors** ("leader" in the code) of the EatProtein Protein Club.
Ambassadors manage their community here. Every public change goes to the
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

## Demo mode (default for builds, no server needed)

`npm run dev` uses the shared API (see `.env.development`); clear the value there to
try this mode locally. With `VITE_COMMUNITY_API_URL` empty or unset, the app runs on its own: the
Community API runs **in the browser** (`src/api/browserApi.js`), starting from
`mock-api/seed.json` and saving to localStorage. This is how the static deploy
(e.g. Vercel) works.

There is no admin panel in this mode, so each waiting request has a
**"Play the admin"** box (Approval Requests → open a request, or "Review as
admin" on a waiting item). Approve it, ask for changes or reject it to walk
through the whole flow. Settings → *Reset demo data* puts everything back.

`vercel.json` sends every page URL to `index.html`, so refreshing `/members`
and other pages works on Vercel.

## Adding a community

My Communities → **Add New Community** opens the same Details and Rules form that
changes a live community. It is sent as a `community` / `create` request and waits as a
card under My Communities. When the admin approves it, the community gets its own page
on the website, is added to the admin panel's Communities, and its card turns live here
(`mock-api/newCommunity.js`). Names must be unique; the page address comes from the name.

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
the sample ambassadors; tap one to fill the number.

New ambassadors apply on the website (`/protein-club/ambassador`). When the
admin approves the application (Experts & Coaches → Ambassador applications),
the same mobile number can sign in here. Removing the role in the admin panel
ends the access.

| Ambassador | Mobile | Communities |
| --- | --- | --- |
| Rohit Varma | 9848011223 | Build Muscle |
| Priya Sharma | 9440056789 | Weight Management, Family Nutrition (switch in the header) |
| Sita Reddy | 9900122334 | Women's Protein |
| Manoj Kumar | 9876543210 | Vizag Protein |

## Pages

| Page | What ambassadors do |
| --- | --- |
| Dashboard | Members, activity, goal hit rate, member growth chart, latest requests and their status, to-do list, quick actions |
| Community Details | Edit name, short name, category, goal, description, about, benefits, welcome message (with a preview of the website card); edit the rules |
| Members | Search and filter; mute for 7 days; make or remove moderators; remove a member (with a reason); invite link; export CSV |
| Posts & Moderation | Create, edit, pin, remove your posts; see what's waiting; handle reported member posts (hide / keep / restore) |
| Challenges | Build community challenges like the admin panel: details plus each day's title, video, activities and assignment; save drafts; send for approval; edit or end live ones; review members' daily proofs |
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
**asks for changes** (the ambassador fixes it and sends again) or **rejects** it
(with a note). Ambassadors can withdraw a request while it waits.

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
| `POST /api/applications` | Website: apply to become a Protein Ambassador |
| `GET /api/applications` · `POST /api/applications/:id/review` `{ decision: approve \| reject, note, reviewer, level, communities }` | Admin; approving opens the dashboard login |
| `GET /api/ambassadors?phone=` | Leader sign-in, admin |
| `GET /api/ambassadors/status?uid=&phone=` | Website: a member's application and role |
| `POST /api/ambassadors` · `PATCH /api/ambassadors/:id` | Admin: role, level, communities · website: coins, streak |
| `POST /api/referrals` · `GET /api/referrals?code=` | Website: someone joined with an invite link · leader |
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
| L9 | Ambassador applications, roles and referrals | The demo endpoints have no sign-in: the real ones must check that the caller is that member, that ambassador or an admin |

Moderation data (members, proofs, reports) is demo data in the browser's
localStorage (`src/data/seed.js`, `src/store/LeaderStore.jsx`) until L4–L7 exist.
