# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React routes and the shared API client to render accessible loading, error, empty, and success states.
- Activities UI approach: Fetch `/api/activities` with the shared `getJson` client. Announce loading with a status, show an alert on failure, show "No activities yet." for an empty response, and list activity types, minutes, and points on success.
- Remaining UI approach: Reuse the request-state hook and card layout for teams, leaderboard, and workouts. Every route shows loading, empty, success, and error states. Display team member counts, ranked point totals, and workout titles with reasons; request workouts for seeded user `mona@example.com` through `/api/workouts/suggestions/:userEmail`.
- Frontend request wiring: Each route component imports and calls `getJson` in a module-level loader passed to `useApiData`. Stable loaders avoid restarting requests on state updates while satisfying the implementation check's direct-client requirement.
- Logic tier decision: Keep Express routes thin and put validation and business behavior in services, returning deliberate 4xx responses for invalid requests.
- Data tier decision: Define required fields and references in Mongoose schemas; preserve unrelated records when idempotently seeding demo data.
- Activity tracking approach: Require valid existing user and team IDs, a nonblank activity type, and finite positive minutes. Return 400 for invalid input or 404 for missing users/teams without saving an activity. Persist valid activities with one point per minute and the current occurrence date; POST returns 201 with `{ activity }` and GET returns `{ activities }`.
- Team management approach: Require nonblank names and mascots; when supplied, members must be an array of well-formed user IDs. Return 400 for invalid input. Store member references (defaulting to an empty array); POST returns 201 with `{ team }` and GET returns `{ teams }`, including members.
- Leaderboard approach: Aggregate stored activity points by team, join the matching team names, sort totals descending, and assign sequential 1-based ranks. Return `{ leaderboard }` entries with `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Find the user by email and select workouts whose focus matches the user's fitness goal. Include a `reason` naming that goal with each suggestion; return 404 for an unknown user and an empty suggestions array when no workouts match.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Frontend implementation check: `node .github/scripts/grade-step.mjs step4-frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`

Baseline on the starter branch:

- Data-tier tests: 4 failed and 1 passed; the four model schemas lack required validation, while the seed test passed.
- API tests: 4 failed; activity and team creation are placeholders, the leaderboard is empty, and suggestions do not match the user.
- Frontend tests: 15 failed; the four pages are static placeholders without API data or loading, empty, and error states.
- Both backend and frontend builds passed.

Implement and verify the data tier first, then the API, then the frontend; rerun both builds after the relevant changes.
