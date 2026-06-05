# Product Requirements Document
# Bible Reading Challenge Platform

**Last Updated:** June 2026
**Status:** Living Document
**Owner:** Cassia Yue
**Related:** [ROADMAP.md](./ROADMAP.md)

---

## 1. Product Vision

A web platform that enables churches, youth groups, and faith communities to run Bible reading challenges together. Groups can track daily readings, earn points, compete on leaderboards, and hold each other accountable — all within their own private group space.

The platform is designed to host many independent groups simultaneously. Groups are fully self-managing day-to-day. Site admin exists only for platform-level oversight and support escalations.

---

## 2. User Types

| Role | Description |
|---|---|
| **Site Admin** | The platform operator (owner/developer). Manages the platform as a whole. Can intervene in any group if support is needed. |
| **Group Admin** | A leader within a faith community. Creates and configures their group's challenge. Multiple admins per group are supported. |
| **Group User** | A member who participates in a challenge. Tracks readings, views group progress, competes on the leaderboard. Can belong to multiple groups. |

---

## 3. Current State (as of June 2026)

### What's Built
- Email/password authentication via Supabase Auth
- Multi-group data model — all data scoped to a `challenge_id`
- Group creation with auto-generated invite code (Group PIN)
- Join a group via invite code
- Daily reading tracking with streaks, points, and backfill
- Saturday bonus multiplier (read all 7 days = 2x points)
- Social bonus (read with someone = extra points)
- Leaderboard scoped per group
- Team creation and team leaderboard
- Personal profile with reading calendar and history
- Admin panel (password-gated): manage user reading history, teams, activity log
- Schedule settings (admin): configure plan name, start date, starting book
- Group banner on dashboard showing group name and invite code (tap to copy)
- Switch group / create group from Profile page
- Per-group admin password (set on creation, changeable in settings)
- Deployed on Vercel at bible-challenge-o98a.vercel.app

### Known Gaps
- Admin is a shared password, not a named database role
- No site admin layer exists
- Multi-group switching buried in Profile page
- No group approval or registration flow
- No email notifications
- No account self-service (password change, account deletion)
- No onboarding for new admins or users
- No Terms of Service or Privacy Policy
- Email verification disabled

---

## 4. Feature Specifications

---

### 4.1 Authentication & Account Management

Covers how users create accounts, log in, and manage their own credentials and identity.

#### A-1: Email & Password Authentication *(Built)*
Sign up and log in with email and password via Supabase Auth.

#### A-2: Email Verification *(Required — currently disabled)*
Verify email address before account is activated.

**Acceptance Criteria:**
- Verification email sent on signup
- Unverified accounts cannot log in
- Resend verification option on the login page

#### A-3: Password Reset *(Needs wiring up)*
Users can reset their password via a "Forgot password" email link.

**Acceptance Criteria:**
- Reset link sent to registered email
- Link expires after 1 hour
- Accessible from the login page without being logged in

#### A-4: Change Password / Email In-App *(Not built)*
Logged-in users can update their password or email from the Profile page.

**Features:**
- "Change Password" triggers a reset email via Supabase Auth
- "Change Email" sends a confirmation to the new address before updating

**Acceptance Criteria:**
- Both actions require the user to be currently logged in
- Confirmation emails sent before any change takes effect

#### A-5: Display Name Edit *(Not built)*
Users can update their display name after signup.

**Acceptance Criteria:**
- Edit name field on Profile page with save button
- Updates `profiles.full_name`
- Future reading logs use the new name; historical logs unchanged

#### A-6: Delete My Account *(Not built — legal requirement)*
Users must be able to delete their account and all associated data (GDPR / CCPA).

**Features:**
- "Delete Account" in Profile page behind a confirmation dialog (type "DELETE" to confirm)
- Deletes: auth account, profile, reading logs, team memberships, challenge memberships
- Sends a confirmation email to the user
- If user is the only admin of a group, they must transfer ownership or delete the group first

**Acceptance Criteria:**
- All PII deleted or anonymized within 30 days
- Admin audit logs referencing the user are anonymized, not deleted
- Irreversible — no grace period recovery

#### A-7: Terms of Service Agreement at Signup *(Not built — required before public launch)*
Users must accept Terms of Service and Privacy Policy before creating an account.

**Acceptance Criteria:**
- Checkbox on the signup form: "I agree to the Terms of Service and Privacy Policy"
- Links open `/terms` and `/privacy` pages
- Agreement timestamp stored on the user's profile record
- Signup cannot be submitted without checking the box

#### A-8: Session Security *(Not built)*
Currently sessions never expire.

**Features:**
- 7-day rolling session expiry via Supabase Auth config
- "Sign out of all devices" option on the Profile page
- Graceful redirect to login with "Session expired" message when session is invalid

---

### 4.2 Group Management

Covers how groups are created, configured, joined, and maintained over time.

#### G-1: Group Creation *(Built)*
Any authenticated user can create a group with a name and auto-generated invite code.

#### G-2: Join via Invite Code *(Built)*
Users enter an 8-character PIN to join a group.

#### G-3: Shareable Invite Link *(Not built)*
A full URL that pre-fills the invite code so members can join in one tap.

**Format:** `https://[domain]/join/abc12345`

**Features:**
- Navigating to the link shows the Join page with code pre-filled
- If not logged in, user is taken to sign up first, then auto-joined
- Copy-link button shown alongside the PIN in the dashboard banner

**Acceptance Criteria:**
- Works on mobile (shareable via iMessage, WhatsApp, etc.)
- Regenerating the PIN also invalidates the old link

#### G-4: Group Profile *(Not built)*
A page showing the group's identity, visible to all members and editable by admins.

**Fields:**
- Group name, description/tagline
- Optional group color or icon
- Challenge start date and current day number (e.g., "Day 156 of 365")
- Member count and team count

**Acceptance Criteria:**
- Editable by group admins only
- Visible to all group members

#### G-5: Multi-Group Switcher *(Partially built — buried in Profile)*
Users in multiple groups need a prominent way to switch between them.

**Features:**
- Group switcher in the top header (not buried in Profile)
- Shows all groups the user belongs to with name and challenge status
- Active group persists across reloads (localStorage)
- Badge showing which group is currently active

**Acceptance Criteria:**
- Hidden for users in only one group
- Switching reloads the dashboard scoped to the new group

#### G-6: Regenerate Invite Code *(Not built)*
Group admin can regenerate the PIN if it's been shared too widely.

**Acceptance Criteria:**
- Old code stops working immediately
- New code shown in dashboard banner and settings
- Logged in the activity log

#### G-7: Challenge Archive / End & Restart *(Not built)*
When a challenge ends, admins archive it and start a new one without losing history.

**Features:**
- "End Challenge" action in Schedule Settings → moves to `status = archived`
- Archived challenges are viewable in read-only mode
- Admin can start a new challenge for the same group
- Users can browse challenge history

**Acceptance Criteria:**
- Active data never deleted when archiving
- Only one challenge can be "active" per group at a time
- Users automatically move to the new active challenge

#### G-8: Multiple Challenges per Group *(Not built — lower priority)*
A group runs more than one challenge simultaneously (e.g., main plan + bonus Psalms challenge).

**Acceptance Criteria:**
- Group admin can create multiple active challenges
- Leaderboard shows per-challenge stats

#### G-9: Public Group Discovery *(Not built — lower priority)*
Optional directory of groups that have enabled public listing.

**Features:**
- Group admin toggles "List our group publicly"
- `/discover` page shows public groups: name, description, member count
- Users can request to join from the listing

**Acceptance Criteria:**
- Groups are private by default
- No PII shown on the public listing

#### G-10: Group Registration Approval *(Not built — medium priority)*
Optional site-admin gating before new groups go live.

**Features:**
- Site admin toggle: "Open registration" vs. "Require approval"
- Pending groups invisible to other users
- Email notification to site admin on new group creation; email to creator on decision

---

### 4.3 Admin Role & Permissions

Covers how admin access is granted, managed, and enforced across the platform.

#### P-1: Admin Role as Database Field *(Not built — replaces current password model)*
`is_admin boolean` stored in `challenge_members`. Group creator is automatically the first admin.

**Database change:**
```sql
alter table challenge_members add column is_admin boolean default false;
```

**Features:**
- Admin panel and Schedule page access gated by `is_admin` flag
- Shared password model removed
- Non-admins see "You don't have admin access" and nav items are hidden

**Acceptance Criteria:**
- Only users with `is_admin = true` can access admin pages
- Flag is enforced at the database policy level, not just the UI

#### P-2: Promote / Demote Admins *(Not built)*
Group admins can designate other members as admins.

**Features:**
- Admin → Users tab: "Make Admin" / "Remove Admin" toggle per user
- Only existing admins can promote or demote
- Original creator cannot be demoted
- Activity log records all changes

**Acceptance Criteria:**
- Newly promoted admin sees admin nav immediately on next load
- Demoted admin loses access immediately
- An admin cannot remove themselves if they are the only admin

#### P-3: Site Admin Dashboard *(Not built)*
A hidden superadmin route (`/superadmin`) gated by the owner's email. No separate login.

**Features:**
- View all groups (name, creator, member count, created date, status)
- Platform stats (total users, groups, reading logs)
- Disable or delete a group
- View a group as read-only admin
- View support requests and mark resolved
- View platform audit log

**Acceptance Criteria:**
- Only accessible if logged-in user's email matches hardcoded superadmin email
- All others see a 404

#### P-4: Admin Account Recovery via Site Admin *(Not built)*
If a group's only admin loses account access, the group is orphaned.

**Features:**
- Site admin can search for a group, view its admins, reassign admin role to another member
- Action logged in platform audit log
- Affected group admin notified by email

**Acceptance Criteria:**
- Only site admin can perform this action

---

### 4.4 Reading Tracking & Progress

Covers the core daily reading experience — logging, streaks, points, and visualizing progress.

#### R-1: Daily Reading Log *(Built)*
Mark today's chapter as read with optional reflection and social bonus.

#### R-2: Backfill Missed Days *(Built)*
Log a missed day from the current week.

#### R-3: Streaks & Points *(Built)*
Daily streak tracking, weekly streak, Saturday 2x multiplier, social bonus points.

#### R-4: Reading Calendar *(Built)*
Visual calendar on Profile page showing which days were completed.

#### R-5: Overall Progress Bar / Day Counter *(Not built)*
Users have no sense of how far through the challenge they are.

**Features:**
- Progress bar on the Dashboard: "Day 156 of 365 · 43% complete"
- Shows days elapsed vs. total challenge days (calendar progress, not personal)

**Acceptance Criteria:**
- Calculated from challenge start date and total chapters
- Shown below the greeting on the Dashboard

#### R-6: Streak Freeze / Grace Period *(Not built — lower priority)*
Prevents losing a streak due to a single unavoidable missed day.

**Features:**
- 1 streak freeze per user per week, automatically granted
- Consumed silently if a day is missed
- Does not roll over
- Group admin can grant additional freezes

**Acceptance Criteria:**
- Freeze state stored in the database
- Shown on Profile page ("1 streak freeze available this week")

#### R-7: Challenge Templates *(Not built)*
Pre-built reading plan templates for group admins to pick from.

**Templates:**
- Full Bible in 1 Year
- New Testament in 90 Days
- Psalms & Proverbs in 30 Days
- Custom (current behavior)

**Acceptance Criteria:**
- Templates defined in code initially
- Selectable during group setup or in Schedule Settings

---

### 4.5 Social & Community Features

Covers leaderboards, teams, reflections, and group interaction.

#### S-1: Individual Leaderboard *(Built)*
Ranked list of all group members by points, scoped per group.

#### S-2: Team Leaderboard *(Built)*
Ranked list of teams within the group.

#### S-3: Team Management (Admin) *(Built)*
Group admin can create and manage teams, assign members.

#### S-4: Reading Reflections Feed *(Not built — lower priority)*
A social feed within the group showing recent reflections.

**Features:**
- Optional tab on Dashboard or Leaderboard
- Shows reflections with member name and chapter
- Emoji reactions (👍 🙏 🔥)

**Acceptance Criteria:**
- Only visible to group members
- `reading_logs.reflection` already stores the data — primarily a display feature

---

### 4.6 Notifications & Communications

Covers all outbound communications to users and admins.

#### N-1: Admin Weekly Digest Email *(Not built)*
Automated weekly summary sent to all group admins every Monday.

**Contents:**
- Active members this week
- Total readings logged
- Members who haven't read in 7+ days
- New members who joined

**Acceptance Criteria:**
- Uses Supabase Edge Functions + Resend or SendGrid
- Admin can opt out in settings

#### N-2: New Member Notification to Admin *(Not built — lower priority)*
Group admin notified when someone joins via invite.

**Features:**
- In-app notification badge on the Admin nav item
- Optional email notification per admin preference

#### N-3: User Reading Reminder *(Not built — lower priority)*
Optional daily nudge for users who haven't logged their reading.

**Features:**
- User opts in on Profile page and sets a preferred time
- Skips days already logged
- Delivered via email or web push

**Acceptance Criteria:**
- Fully opt-in, off by default

#### N-4: Platform Announcements *(Not built)*
Site admin posts a banner message visible across all groups.

**Acceptance Criteria:**
- Stored in `platform_settings` table
- Dismissible per user (localStorage)
- Configurable expiry date

---

### 4.7 Onboarding & Help

Covers first-run experiences and getting help when stuck.

#### O-1: New User Onboarding Flow *(Not built)*
One-time welcome screen on first login.

**Features:**
- 3–4 dismissible slides explaining: points, streaks, logging a reading, joining a group
- Skippable at any point
- Shown only once (tracked via `onboarded boolean` on profiles)

#### O-2: Group Admin Setup Checklist *(Not built)*
After creating a group, a checklist guides the admin through setup.

**Steps:**
1. Name your group *(done at creation)*
2. Set your reading plan start date
3. Choose your starting book
4. Copy your invite link and share it
5. Create teams (optional)

**Acceptance Criteria:**
- Shown on admin's dashboard until all steps complete
- Each step links directly to the relevant setting
- Dismissible manually or on completion
- Not shown to non-admin members

#### O-3: In-App Support Contact *(Not built)*
A way for users and admins to reach the site admin from within the app.

**Features:**
- "Contact Support" link in Profile or footer
- Simple form: subject, description, email pre-filled
- Submits to `support_requests` table; sends email to site admin
- User receives confirmation

**Acceptance Criteria:**
- Available to all logged-in users
- Site admin can view and resolve requests from the SA dashboard

---

### 4.8 Legal & Compliance

#### L-1: Terms of Service Page *(Not built — required before public launch)*
Static `/terms` page, publicly accessible without login.

#### L-2: Privacy Policy Page *(Not built — required before public launch)*
Static `/privacy` page, publicly accessible without login.

#### L-3: Data Export *(Not built)*
Group admins can export their group's data as CSV. Site admin can export any group.

**Export includes:** members (name, email, joined date, points), reading logs, team assignments.

**Acceptance Criteria:**
- Group admins can only export their own group
- No PII exposed beyond name and email

---

### 4.9 Platform Infrastructure (Technical)

#### I-1: Database Indexes *(Not built)*
Required for query performance at scale.

```sql
create index if not exists idx_reading_logs_challenge on reading_logs(challenge_id);
create index if not exists idx_reading_logs_user on reading_logs(user_id);
create index if not exists idx_reading_logs_date on reading_logs(date);
create index if not exists idx_challenge_members_user on challenge_members(user_id);
create index if not exists idx_challenge_members_challenge on challenge_members(challenge_id);
```

#### I-2: Reading Log Uniqueness Constraint *(Not built)*
Prevent duplicate daily entries at the database level.

```sql
alter table reading_logs add constraint unique_daily_log
  unique (challenge_id, user_id, date);
```

#### I-3: Soft Delete Pattern *(Not built)*
Add `deleted_at` timestamp to users and groups instead of hard deleting, to preserve referential integrity.

#### I-4: Database Migration Files *(Not built — process gap)*
All schema changes written as versioned SQL files in `supabase/migrations/`. Never make schema changes in the dashboard without updating migration files.

#### I-5: Dev / Production Environment Separation *(Not built)*
Separate Supabase projects for development and production. Vercel environment variables managed per deployment target.

#### I-6: Code Splitting & Bundle Size *(Not built)*
Current bundle ~810 KB. Target under 500 KB for initial load.
- Dynamic `import()` for heavy pages (Admin, Leaderboard)
- Lazy-load reading plan data

#### I-7: RLS Policy Audit *(Required before public launch)*
Full audit of all Row Level Security policies. Known issues: recursive `challenge_members` read policy. Principle of least privilege must be verified for all tables.

#### I-8: Automated Tests *(Not built)*
No tests currently exist. Minimum needed before public launch:
- Unit tests for `streakUtils.js` (streak calculation, points, multipliers)
- Integration tests for reading log submission flow
- End-to-end test for the join → log reading → leaderboard flow

#### I-9: PWA / Installable on Home Screen *(Not built)*
Web App Manifest + service worker to make the app installable.

**Acceptance Criteria:**
- Passes Lighthouse PWA audit (installable + basic offline)
- Opens without browser chrome when installed
- Correct icon and name on home screen

#### I-10: Error States & Empty States *(Not built)*
**Error states needed:** Supabase unreachable, session expired mid-session, user not a member of requested group, required resource returns null.
**Empty states needed:** leaderboard with no readings, admin user list with no members, teams tab with no teams, new user first visit.

**Acceptance Criteria:**
- Global React error boundary catches unexpected crashes
- Every list/table has a designed empty state with message and call-to-action
- Error states are distinct from empty states

#### I-11: Platform Audit Log *(Not built)*
Events to log at the platform level: group created/deleted/disabled, account created/deleted, admin role changes, support requests, password resets.

**Acceptance Criteria:**
- Stored in `platform_audit_logs` table
- Viewable in SA dashboard with filters
- Auto-purged after 90 days

---

## 5. Security Requirements

| ID | Requirement | Status |
|---|---|---|
| SEC-1 | Passwords minimum 8 characters (Supabase Auth) | Built |
| SEC-2 | Email verification before account activation | Disabled — must re-enable |
| SEC-3 | Password reset via email only | Needs wiring up |
| SEC-4 | All tables have RLS enabled | Built |
| SEC-5 | Users can only read data within their own groups | Built (needs audit) |
| SEC-6 | Admin actions verified at DB policy level, not just UI | Partially built |
| SEC-7 | Site admin routes gated by email server-side | Not built |
| SEC-8 | User emails never displayed to other group members | Built |
| SEC-9 | All user-generated text sanitized before storage | Not built |
| SEC-10 | Max length enforced on all text fields | Not built |
| SEC-11 | No HTML/script injection possible in displayed text | Not built |
| SEC-12 | Invite codes server-generated, not user-supplied | Built |
| SEC-13 | `npm audit` run before every production deploy | Not enforced |
| SEC-14 | No sensitive data logged to console or server logs | Not verified |
| SEC-15 | HTTPS enforced (Vercel default) | Built |
| SEC-16 | Admin password stored as plaintext (known gap — resolved by P-1) | Known gap |

---

## 6. Performance Requirements

#### Page Load Targets
| Page | First Load Target | Cached Target |
|---|---|---|
| Login / Signup | < 2s | < 1s |
| Dashboard | < 2s | < 1s |
| Leaderboard | < 3s | < 1.5s |
| Profile | < 2s | < 1s |
| Admin Panel | < 3s | < 1.5s |

*Measured on a mid-range mobile device on a 4G connection.*

#### Scalability Targets
- 1,000 concurrent users without degradation
- Up to 500 members per group
- Reading log table performant at 500,000+ rows
- Leaderboard query completes in < 500ms for groups up to 500 members

#### Caching Strategy
| Data | Strategy |
|---|---|
| Leaderboard | Refetch every 60 seconds or on manual refresh |
| Challenge / group settings | Cached in React state for session; refetch on reload |
| Reading plan (1189 chapters) | Bundled at build time — never fetched from DB |
| User profile | Cached in React state; refetch only after edits |

#### Uptime
- Target: 99.5% (Vercel + Supabase paid plan SLAs)
- Graceful degradation when Supabase is unreachable

---

## 7. Out of Scope (for now)

- Mobile native app (iOS/Android) — web app is mobile-responsive and PWA-installable
- Payment / subscription billing
- CMS for reading plans — plan hardcoded in `readingPlanData.js`
- Social login (Google, Apple)
- Direct messaging between users
- Video or audio content
- Integration with external Bible apps (YouVersion, Logos, etc.)

---

## 8. Success Metrics

| Metric | Target |
|---|---|
| Groups created | Growing month over month |
| Weekly active users per group | > 60% of members |
| Average streak length | > 4 days |
| Admin retention | Group completes its full challenge |
| Platform uptime | > 99.5% |
| Dashboard load time | < 2s on mobile |
| Support requests per group/month | < 1 (groups are self-managing) |
| Account deletion requests resolved | Within 30 days |

---

## 9. Pre-Launch Checklist

Required before opening to the public or onboarding new organizations:

- [ ] **L-1 / L-2** — Terms of Service and Privacy Policy pages published
- [ ] **A-6** — Account deletion flow implemented
- [ ] **A-7** — ToS agreement checkbox on signup
- [ ] **SEC-2 / A-2** — Email verification re-enabled
- [ ] **SEC-9/10/11** — Input validation and length limits on all text fields
- [ ] **I-7** — RLS policy audit completed
- [ ] **I-2** — Unique constraint on reading logs added
- [ ] **P-1** — Admin role as database field (remove shared password)
- [ ] **I-10** — Error states and empty states implemented
- [ ] **I-1** — Database indexes added

---

*This document is the source of truth for what the platform does and should do. See [ROADMAP.md](./ROADMAP.md) for the prioritized build sequence.*
