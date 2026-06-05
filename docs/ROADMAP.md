# Product Roadmap
# Bible Reading Challenge Platform

**Last Updated:** June 2026
**Status:** Living Document
**Owner:** Cassia Yue
**Related:** [PRD.md](./PRD.md)

---

## Guiding Principles

1. **Fix before you grow.** Security and data integrity issues are addressed before new features are added.
2. **Groups self-manage.** Every phase moves the platform closer to zero-touch group operations — admins should never need to contact site support for routine tasks.
3. **Don't break what works.** The core reading/tracking loop is the product. New features layer on top without disrupting it.
4. **Ship in working increments.** Each phase delivers usable, testable functionality — not half-built systems.

---

## Phase Overview

| Phase | Name | Theme | Status |
|---|---|---|---|
| **0** | Foundation & Compliance | Fix critical gaps before any public launch | 🔴 Not started |
| **1** | Proper Admin System | Replace password gate with real roles | 🔴 Not started |
| **2** | Group Self-Management | Groups run themselves end-to-end | 🔴 Not started |
| **3** | User Experience Polish | Onboarding, progress, account control | 🔴 Not started |
| **4** | Site Admin & Oversight | Platform-level visibility and support | 🔴 Not started |
| **5** | Growth & Engagement | Notifications, discovery, social features | 🔴 Not started |
| **6** | Scale & Extensibility | Multi-challenge, templates, PWA, performance | 🔴 Not started |

---

## Phase 0 — Foundation & Compliance
**Theme:** Fix what must be fixed before the platform is opened to the public. These are not optional.

**Why first:** Legal exposure (no ToS, no account deletion), security gaps (email not verified, no input validation, plaintext admin password), and data integrity issues (no duplicate log prevention, no indexes) all exist today. None of the growth work in later phases matters if these aren't resolved first.

---

### 0.1 — Legal Pages
**PRD refs:** L-1, L-2, A-7

- [ ] Write and publish `/terms` (Terms of Service)
- [ ] Write and publish `/privacy` (Privacy Policy)
- [ ] Add ToS/Privacy agreement checkbox to signup form
- [ ] Store agreement timestamp on user profile record
- [ ] Link both pages in app footer

**Technical:** Static React pages, no database changes required beyond adding `tos_agreed_at timestamptz` to `profiles`.

---

### 0.2 — Email Verification
**PRD refs:** A-2, SEC-2

- [ ] Re-enable email verification in Supabase Auth dashboard
- [ ] Add "Resend verification email" option on the login page
- [ ] Handle the unverified state gracefully in the UI (clear message, not a blank screen)

**Technical:** Config change in Supabase Auth. No code changes required beyond handling the unverified auth state in `AuthGuard`.

---

### 0.3 — Account Deletion
**PRD refs:** A-6

- [ ] Add "Delete Account" to Profile page behind a confirmation dialog (type "DELETE")
- [ ] Delete: auth account, profile, reading logs, team memberships, challenge memberships
- [ ] Anonymize admin log entries referencing the deleted user (don't delete — preserve audit trail)
- [ ] Block deletion if user is the only admin of a group (show a message directing them to transfer ownership first)
- [ ] Send confirmation email to user

**Technical:** Requires a Supabase Edge Function or service-role API call to delete `auth.users` (anon key cannot delete auth records). No schema changes required.

---

### 0.4 — Input Validation & Security Hardening
**PRD refs:** SEC-9, SEC-10, SEC-11

- [ ] Add max-length limits to all text inputs (names: 100 chars, reflections: 500 chars, challenge names: 100 chars)
- [ ] Sanitize all user-generated text before storage (strip HTML tags)
- [ ] Enforce `npm audit` — resolve any high/critical vulnerabilities
- [ ] Verify no sensitive data is logged to browser console

**Technical:** Add a `sanitize()` utility function. Apply `maxLength` props to all `<Input>` and `<Textarea>` components. Run `npm audit fix`.

---

### 0.5 — Database Integrity
**PRD refs:** I-1, I-2, I-7

- [ ] Add database indexes for all `challenge_id`, `user_id`, and `date` columns
- [ ] Add unique constraint on `reading_logs(challenge_id, user_id, date)`
- [ ] Complete RLS policy audit — verify no recursive policies remain, confirm least-privilege on all tables
- [ ] Document all policies in `supabase/schema.sql`

**SQL to run:**
```sql
-- Indexes
create index if not exists idx_reading_logs_challenge on reading_logs(challenge_id);
create index if not exists idx_reading_logs_user on reading_logs(user_id);
create index if not exists idx_reading_logs_date on reading_logs(date);
create index if not exists idx_challenge_members_user on challenge_members(user_id);
create index if not exists idx_challenge_members_challenge on challenge_members(challenge_id);

-- Uniqueness
alter table reading_logs add constraint unique_daily_log
  unique (challenge_id, user_id, date);
```

---

### 0.6 — Error States & Empty States
**PRD refs:** I-10

- [ ] Global React error boundary (catch unexpected crashes, show "Something went wrong" fallback)
- [ ] Handle Supabase unreachable (network error → friendly error page)
- [ ] Handle expired session mid-use (redirect to login with "Session expired" message)
- [ ] Handle user navigating to a group they're not a member of
- [ ] Empty states: leaderboard with no readings, admin user list with no members, teams tab with no teams

**Technical:** One `ErrorBoundary` component wrapping `<Routes>`. Per-page null checks with designed empty state components.

---

### Phase 0 — Definition of Done
- [ ] App passes `npm audit` with no high/critical issues
- [ ] `/terms` and `/privacy` pages live and linked from signup
- [ ] Account deletion works end-to-end
- [ ] Email verification enabled and tested
- [ ] All Pre-Launch Checklist items in PRD checked off

---

## Phase 1 — Proper Admin System
**Theme:** Replace the shared password gate with a real role-based admin system. This is the architectural change that unblocks all group self-management features.

**Why second:** Every group admin feature in Phase 2 depends on the platform knowing *who* is an admin. The password gate is a temporary workaround that must be replaced before building on top of it.

---

### 1.1 — Admin Role in Database
**PRD refs:** P-1

- [ ] Add `is_admin boolean default false` to `challenge_members` table
- [ ] Set `is_admin = true` for all existing challenge creators (migration script)
- [ ] Update RLS policies: admin pages require `is_admin = true` in `challenge_members`
- [ ] Remove `AdminPasswordGate` component
- [ ] Hide Schedule and Admin nav items for non-admins
- [ ] Show "You don't have admin access" message if non-admin navigates to those pages directly

**SQL:**
```sql
alter table challenge_members add column is_admin boolean default false;

-- Migrate existing creators
update challenge_members cm
set is_admin = true
from challenges c
where cm.challenge_id = c.id
  and cm.user_id = c.created_by;
```

---

### 1.2 — Promote / Demote Admins
**PRD refs:** P-2, GA-2

- [ ] Add admin status column to the Users tab in Admin panel (show crown icon for admins)
- [ ] "Make Admin" / "Remove Admin" button per user row (visible only to current admins)
- [ ] Protect original creator from demotion
- [ ] Block an admin from removing themselves if they're the only admin
- [ ] Log all admin role changes in the activity log

---

### 1.3 — Password Reset Flow
**PRD refs:** A-3

- [ ] Add "Forgot password?" link to the login page
- [ ] Wire up `supabase.auth.resetPasswordForEmail()`
- [ ] Handle the `PASSWORD_RECOVERY` auth event to show the new password form

**Technical:** Small addition — Supabase Auth handles the email. Just needs UI wiring.

---

### Phase 1 — Definition of Done
- [ ] No shared password exists anywhere in the codebase
- [ ] Admin access is controlled by `is_admin` in the database
- [ ] Existing admins are not locked out after migration
- [ ] Non-admins cannot access admin pages by any route
- [ ] Admins can promote/demote other members

---

## Phase 2 — Group Self-Management
**Theme:** Give group admins all the tools they need to run their group without ever contacting site support.

**Why third:** With a proper admin system in place (Phase 1), these features can be built cleanly. The goal is full group autonomy.

---

### 2.1 — Shareable Invite Link
**PRD refs:** G-3

- [ ] Add a `/join/:code` route that pre-fills the invite code
- [ ] If user is not logged in, redirect to signup → then auto-join on completion
- [ ] Show the full invite URL alongside the PIN in the dashboard banner and settings
- [ ] Copy-link button next to the existing copy-PIN button

---

### 2.2 — Regenerate Invite Code
**PRD refs:** G-6

- [ ] "Regenerate PIN" button in Schedule Settings (admin only)
- [ ] Generates a new random 8-character code in the database
- [ ] Old code stops working immediately
- [ ] New code shown in dashboard banner
- [ ] Action logged in activity log

---

### 2.3 — Member Management
**PRD refs:** GA-4

- [ ] Users tab in Admin panel shows all group members (not just those who have logged a reading)
- [ ] Show: name, joined date, last active date, admin status, total readings
- [ ] "Remove from group" action per member
- [ ] Removed member loses access immediately; their reading logs are preserved

**Technical:** Requires fetching from `challenge_members` joined with `profiles`, not just `reading_logs`.

---

### 2.4 — Account Self-Service
**PRD refs:** A-4, A-5

- [ ] "Edit Name" on Profile page (inline edit with save)
- [ ] "Change Password" button → triggers reset email via Supabase Auth
- [ ] "Change Email" button → triggers confirmation email to new address

---

### 2.5 — Challenge Archive / End & Restart
**PRD refs:** G-7

- [ ] Add `status enum ('active', 'archived')` to challenges table
- [ ] "End Challenge" action in Schedule Settings → sets `status = archived`
- [ ] "Start New Challenge" flow for the same group
- [ ] Archived challenges viewable in read-only mode from the group switcher
- [ ] Users automatically scoped to the new active challenge

---

### 2.6 — Group Profile
**PRD refs:** G-4

- [ ] Group profile card/tab visible to all members
- [ ] Shows: name, description, day counter ("Day 156 of 365"), member count, team count
- [ ] Editable by group admins

---

### Phase 2 — Definition of Done
- [ ] A group admin can fully manage their group without any site admin help
- [ ] Invite links work end-to-end on mobile
- [ ] Members can be removed
- [ ] Users can update their own name and password
- [ ] Challenge can be ended and restarted

---

## Phase 3 — User Experience Polish
**Theme:** Improve the experience for group users — first-run, ongoing engagement, and account control.

---

### 3.1 — New User Onboarding
**PRD refs:** O-1

- [ ] Add `onboarded boolean default false` to profiles table
- [ ] One-time welcome screen on first login (3–4 dismissible slides)
- [ ] Content: how points work, what streaks are, how to log a reading, how to join a group
- [ ] Skippable; "Don't show again" sets `onboarded = true`

---

### 3.2 — Group Admin Setup Checklist
**PRD refs:** O-2

- [ ] Checklist card shown on admin dashboard for new groups
- [ ] Steps: set start date, choose starting book, share invite link, create teams
- [ ] Each step links directly to the relevant setting
- [ ] Dismissible; auto-completes as steps are done

---

### 3.3 — Progress Bar / Day Counter
**PRD refs:** R-5

- [ ] "Day X of Y · Z% complete" shown on the Dashboard below the greeting
- [ ] Calculated from `challenge.start_date` and total chapters in the plan

---

### 3.4 — Multi-Group Switcher (Header)
**PRD refs:** G-5

- [ ] Move group switcher from Profile page to the top header
- [ ] Show all groups the user belongs to in a dropdown
- [ ] Active group persists in `localStorage`
- [ ] Hidden for users in only one group

---

### 3.5 — Session Security
**PRD refs:** A-8

- [ ] Configure 7-day rolling session expiry in Supabase Auth
- [ ] "Sign out of all devices" option on Profile page
- [ ] Graceful redirect with "Session expired" message

---

### Phase 3 — Definition of Done
- [ ] New users see the onboarding flow exactly once
- [ ] New group admins see and can complete the setup checklist
- [ ] Dashboard shows progress bar
- [ ] Users in multiple groups can switch from the header
- [ ] Sessions expire after 7 days of inactivity

---

## Phase 4 — Site Admin & Oversight
**Theme:** Build the platform-level visibility and support tools the site admin needs as the platform grows.

---

### 4.1 — Site Admin Dashboard
**PRD refs:** P-3

- [ ] `/superadmin` route gated by hardcoded owner email
- [ ] All groups list: name, creator, member count, created date, status
- [ ] Platform stats: total users, total groups, total reading logs
- [ ] Disable / delete a group
- [ ] View a group in read-only mode

---

### 4.2 — In-App Support Contact
**PRD refs:** O-3

- [ ] "Contact Support" form in Profile page footer
- [ ] Submits to `support_requests` table
- [ ] Email notification to site admin
- [ ] Confirmation message to user
- [ ] Site admin can mark requests resolved from SA dashboard

---

### 4.3 — Admin Account Recovery
**PRD refs:** P-4, SA-9

- [ ] SA dashboard: search for a group, view admins, reassign admin role to another member
- [ ] Action logged in platform audit log
- [ ] Email notification to affected group admin

---

### 4.4 — Platform Audit Log
**PRD refs:** I-11, SA-6

- [ ] `platform_audit_logs` table
- [ ] Log: group created/deleted/disabled, account created/deleted, admin role changes, support requests
- [ ] Viewable in SA dashboard with filters by event type and date
- [ ] Auto-purge after 90 days

---

### 4.5 — Data Export
**PRD refs:** SA-7, L-3

- [ ] Group admin can export their group's data as CSV (members, reading logs, teams)
- [ ] Site admin can export any group from the SA dashboard

---

### Phase 4 — Definition of Done
- [ ] Site admin can see all groups and key stats
- [ ] Users can contact support from within the app
- [ ] Site admin can recover orphaned groups
- [ ] Platform events are auditable

---

## Phase 5 — Growth & Engagement
**Theme:** Features that drive retention, bring new users in, and increase group activity.

---

### 5.1 — Admin Weekly Digest Email
**PRD refs:** N-1

- [ ] Supabase Edge Function runs every Monday morning
- [ ] Sends weekly summary to all group admins
- [ ] Admin can opt out in settings
- [ ] Uses Resend or SendGrid for email delivery

---

### 5.2 — Group Registration Approval
**PRD refs:** G-10, SA-2

- [ ] Toggle in SA settings: "Open registration" vs. "Require approval"
- [ ] Pending groups invisible to all users
- [ ] Email to site admin on new group creation
- [ ] Site admin approves/rejects from SA dashboard
- [ ] Email notification to group creator on decision

---

### 5.3 — Reading Reflections Feed
**PRD refs:** S-4

- [ ] "Reflections" tab on Leaderboard or Dashboard
- [ ] Shows recent reflections with member name, chapter, and date
- [ ] Emoji reactions (👍 🙏 🔥) stored in a new `reactions` table

---

### 5.4 — New Member Notification to Admin
**PRD refs:** N-2

- [ ] In-app notification badge on Admin nav when a new member joins
- [ ] Optional email notification per admin preference

---

### 5.5 — User Reading Reminder
**PRD refs:** N-3

- [ ] User opts in on Profile page, sets preferred time
- [ ] Supabase Edge Function sends reminder if no log exists for the day
- [ ] Delivered via email (web push as a stretch goal)

---

### 5.6 — Public Group Discovery
**PRD refs:** G-9

- [ ] Group admin toggle: "List our group publicly"
- [ ] `/discover` page showing public groups (name, description, member count)
- [ ] Request to join from the listing
- [ ] Groups private by default

---

### Phase 5 — Definition of Done
- [ ] Admins receive a weekly email digest
- [ ] New members trigger a notification to admins
- [ ] Reflections feed is visible to group members
- [ ] Users can opt in to reading reminders

---

## Phase 6 — Scale & Extensibility
**Theme:** Features that prepare the platform for larger groups, longer-running programs, and more diverse use cases.

---

### 6.1 — PWA / Installable App
**PRD refs:** I-9

- [ ] Add `manifest.json` with app name, icons, theme color
- [ ] Service worker for basic offline support (cached shell)
- [ ] Passes Lighthouse PWA audit (installable + basic offline)

---

### 6.2 — Code Splitting & Performance
**PRD refs:** I-6

- [ ] Dynamic `import()` for Admin and Leaderboard pages
- [ ] Lazy-load reading plan data
- [ ] Target bundle size under 500 KB initial load
- [ ] Lighthouse performance score > 85 on mobile

---

### 6.3 — Challenge Templates
**PRD refs:** R-7, SA-3

- [ ] Pre-built templates: Full Bible 1 Year, NT in 90 Days, Psalms & Proverbs 30 Days
- [ ] Template selector during group creation and in Schedule Settings
- [ ] Custom option preserves current manual flow

---

### 6.4 — Multiple Challenges per Group
**PRD refs:** G-8

- [ ] Group admin can create and run multiple active challenges simultaneously
- [ ] Leaderboard and dashboard are per-challenge
- [ ] Users participate in all active challenges their group is running

---

### 6.5 — Streak Freeze
**PRD refs:** R-6

- [ ] 1 streak freeze per user per week, auto-granted
- [ ] Consumed silently on a missed day (streak preserved)
- [ ] Shown on Profile page
- [ ] Group admin can grant additional freezes

---

### 6.6 — Platform Announcements
**PRD refs:** N-4

- [ ] Site admin posts a platform-wide banner message
- [ ] Dismissible per user
- [ ] Configurable expiry date

---

### 6.7 — Automated Tests
**PRD refs:** I-8

- [ ] Unit tests for `streakUtils.js` (streak, points, multipliers)
- [ ] Integration tests for reading log submission flow
- [ ] End-to-end test: join group → log reading → leaderboard shows update

---

### Phase 6 — Definition of Done
- [ ] App is installable on iOS and Android home screens
- [ ] Initial bundle under 500 KB
- [ ] At least one challenge template works end-to-end
- [ ] Core streak/points logic has test coverage

---

## Summary: Full Feature Sequence

| Seq | ID | Feature | Phase | Effort |
|---|---|---|---|---|
| 1 | L-1/L-2 | Terms of Service & Privacy Policy | 0 | Small |
| 2 | A-7 | ToS agreement checkbox on signup | 0 | Small |
| 3 | A-2 | Re-enable email verification | 0 | Small |
| 4 | A-6 | Account deletion | 0 | Medium |
| 5 | SEC-9/10/11 | Input validation & sanitization | 0 | Small |
| 6 | I-1/I-2 | Database indexes + uniqueness constraint | 0 | Small |
| 7 | I-7 | RLS policy audit | 0 | Medium |
| 8 | I-10 | Error states & empty states | 0 | Medium |
| 9 | P-1 | Admin role as database field | 1 | Medium |
| 10 | P-2 | Promote / demote admins | 1 | Medium |
| 11 | A-3 | Password reset flow | 1 | Small |
| 12 | G-3 | Shareable invite link | 2 | Small |
| 13 | G-6 | Regenerate invite code | 2 | Small |
| 14 | GA-4 | Member management | 2 | Medium |
| 15 | A-4/A-5 | Account self-service (name, password, email) | 2 | Small |
| 16 | G-7 | Challenge archive / end & restart | 2 | Medium |
| 17 | G-4 | Group profile | 2 | Small |
| 18 | O-1 | New user onboarding | 3 | Medium |
| 19 | O-2 | Group admin setup checklist | 3 | Small |
| 20 | R-5 | Progress bar / day counter | 3 | Small |
| 21 | G-5 | Multi-group switcher in header | 3 | Medium |
| 22 | A-8 | Session security | 3 | Small |
| 23 | P-3 | Site admin dashboard | 4 | Large |
| 24 | O-3 | In-app support contact | 4 | Small |
| 25 | P-4 | Admin account recovery | 4 | Medium |
| 26 | I-11 | Platform audit log | 4 | Medium |
| 27 | SA-7 | Data export (CSV) | 4 | Medium |
| 28 | N-1 | Admin weekly digest email | 5 | Medium |
| 29 | G-10 | Group registration approval | 5 | Medium |
| 30 | S-4 | Reading reflections feed | 5 | Medium |
| 31 | N-2 | New member notification to admin | 5 | Small |
| 32 | N-3 | User reading reminder | 5 | Medium |
| 33 | G-9 | Public group discovery | 5 | Large |
| 34 | I-9 | PWA / installable app | 6 | Medium |
| 35 | I-6 | Code splitting & bundle size | 6 | Medium |
| 36 | R-7 | Challenge templates | 6 | Medium |
| 37 | G-8 | Multiple challenges per group | 6 | Large |
| 38 | R-6 | Streak freeze | 6 | Small |
| 39 | N-4 | Platform announcements | 6 | Small |
| 40 | I-8 | Automated tests | 6 | Large |

---

## Effort Key
- **Small** — 1–3 hours, mostly UI wiring or config changes
- **Medium** — half a day to a full day, involves schema changes or new components
- **Large** — multiple days, involves significant new architecture or flows

---

*Sequence and priorities should be revisited after each phase ships. See [PRD.md](./PRD.md) for full feature specifications.*
