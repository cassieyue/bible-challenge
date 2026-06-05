# Product Requirements Document
# Bible Reading Challenge Platform

**Last Updated:** June 2026
**Status:** Living Document
**Owner:** Cassia Yue

---

## 1. Product Vision

A web platform that enables churches, youth groups, and faith communities to run Bible reading challenges together. Groups can track daily readings, earn points, compete on leaderboards, and hold each other accountable — all within their own private group space.

The platform is designed to host many independent groups simultaneously, with a tiered user system that gives the right level of access to the right people. Groups are fully self-managing; site admin exists only for platform-level oversight and support escalations.

---

## 2. User Types

### 2.1 Site Admin
The operator of the platform (currently the developer/owner). Manages the platform as a whole. Can intervene in any group if support is needed but does not participate in challenges.

### 2.2 Group Admin
A leader within a specific faith community or organization. Creates and manages their group's challenge. There can be multiple admins per group. Responsible for inviting members, configuring the reading plan, managing teams, and supporting their own users — no site admin involvement needed for day-to-day operations.

### 2.3 Group User
A member of a group who participates in a challenge. Tracks their own reading, views group progress, and competes on the leaderboard. Can be a member of multiple groups.

---

## 3. Current State (as of June 2026)

### What's Built
- Email/password authentication via Supabase Auth
- Multi-group data model — all data is scoped to a `challenge_id`
- Group creation with auto-generated invite code (Group PIN)
- Join a group via invite code
- Daily reading tracking with streaks, points, backfill
- Saturday bonus multiplier (read all 7 days = 2x points)
- Social bonus (read with someone = extra points)
- Leaderboard scoped per group
- Team creation and team leaderboard
- Personal profile with reading calendar and history
- Admin panel (password-gated): manage user reading history, teams, activity log
- Schedule settings (admin): configure plan name, start date, starting book
- Group banner on dashboard showing group name and invite code (tap to copy)
- Switch group / create group from within the app (Profile page)
- Per-group admin password (set on creation, changeable in settings)
- Deployed on Vercel at bible-challenge-o98a.vercel.app

### Known Gaps
- Admin is a shared password, not a named database role
- No site admin layer exists
- Multi-group switching is functional but not prominent in the UI
- No group approval process — anyone can create a group
- No email notifications
- No account self-service (password change, account deletion)
- No onboarding for new admins or new users
- No Terms of Service or Privacy Policy

---

## 4. Feature Roadmap by User Type

---

### 4.1 Site Admin Features

#### SA-1: Site Admin Dashboard *(High Priority)*
A hidden superadmin route (`/superadmin`) gated by a hardcoded superuser email (the owner's account). No separate login needed.

**Features:**
- View all groups on the platform (name, creator, member count, created date, active/inactive/pending)
- View total platform stats (total users, total groups, total reading logs)
- Disable or delete a group
- Impersonate / view a group as an admin (read-only)
- View recently created groups and recently active users

**Acceptance Criteria:**
- Only accessible if the logged-in user's email matches the hardcoded superadmin email
- All other users see a 404 if they navigate to `/superadmin`

---

#### SA-2: Group Registration Approval *(Medium Priority)*
Optional gating so new groups require site admin approval before going live.

**Features:**
- Toggle in site admin settings: "Open registration" vs. "Require approval"
- When approval required: group is created in `pending` state, site admin gets an email notification, site admin can approve or reject from dashboard
- Group creator is notified by email when approved/rejected

**Acceptance Criteria:**
- Pending groups are not visible to other users
- Approved groups become active immediately

---

#### SA-3: Challenge Templates *(Lower Priority)*
Pre-built reading plan templates that group admins can pick from instead of configuring from scratch.

**Templates to include:**
- Full Bible in 1 Year (starting January 1)
- New Testament in 90 Days
- Psalms & Proverbs in 30 Days
- Custom (current behavior — group admin configures everything)

**Acceptance Criteria:**
- Templates are defined in code (not database-driven initially)
- Group admin can select a template during group setup or in Schedule Settings
- Custom option preserves current manual configuration flow

---

#### SA-4: Platform Announcements *(Lower Priority)*
Site admin can post a banner message visible to all users across all groups (e.g., maintenance notice, new feature announcement).

**Acceptance Criteria:**
- Announcement stored in a `platform_settings` table
- Dismissible per user (stored in localStorage)
- Site admin can set an expiry date so it auto-disappears

---

#### SA-5: In-App Support Contact *(High Priority)*
Users and group admins need a way to reach the site admin without hunting for an email address.

**Features:**
- "Contact Support" link in the footer or Profile page
- Opens a simple form: subject, description, user's email pre-filled
- Submits to a `support_requests` table and sends an email notification to the site admin
- User receives a confirmation that their request was received

**Acceptance Criteria:**
- Available to all logged-in users
- Site admin can view and mark requests resolved from the SA dashboard
- No third-party helpdesk tool required initially

---

#### SA-6: Platform-Level Audit Log *(Medium Priority)*
Site admin visibility into significant platform events.

**Events to log:**
- Group created / deleted / disabled
- Account created / deleted
- Admin role granted / revoked
- Support requests submitted
- Password reset requests

**Acceptance Criteria:**
- Stored in an `platform_audit_logs` table
- Viewable in the SA dashboard with filters by event type and date
- Retained for 90 days, then auto-purged

---

#### SA-7: Group Data Export *(Medium Priority)*
Site admin (and group admins for their own group) can export group data as CSV.

**Export includes:**
- All members (name, email, joined date, total points, total readings)
- All reading logs (user, date, book, chapter, points)
- Team assignments

**Acceptance Criteria:**
- CSV download triggered from SA dashboard (for any group) or Group Admin settings (for their own group)
- No PII exported beyond name and email
- Export is scoped — group admins cannot export other groups' data

---

#### SA-8: Terms of Service & Privacy Policy *(High Priority — required before public launch)*
Static legal pages required before opening the platform to the public, especially given faith communities may include minors.

**Pages needed:**
- `/terms` — Terms of Service
- `/privacy` — Privacy Policy
- Link to both in the signup flow (checkbox: "I agree to the Terms of Service and Privacy Policy")
- Link in the app footer

**Acceptance Criteria:**
- Pages exist and are publicly accessible without login
- Signup form cannot be submitted without checking the agreement box
- Agreement timestamp stored on the user's profile record

---

#### SA-9: Admin Account Recovery *(Medium Priority)*
If a group's only admin loses access to their account, the group is orphaned. Site admin needs a recovery path.

**Features:**
- From SA dashboard: search for a group, view its admins, and reassign admin role to another member
- Action is logged in the platform audit log
- The affected group admin is notified by email

**Acceptance Criteria:**
- Only site admin can perform this action
- Cannot be triggered by group members themselves

---

### 4.2 Group Admin Features

#### GA-1: Admin Role as Database Field *(High Priority)*
Replace the shared password model with a proper `is_admin` role stored in the `challenge_members` table. The group creator is automatically the first admin.

**Database change:**
```sql
alter table challenge_members add column is_admin boolean default false;
```

**Features:**
- Group creator is set as `is_admin = true` on group creation
- Admin panel and Schedule page access is gated by `is_admin` flag, not a password
- Existing password gate is removed

**Acceptance Criteria:**
- Only users with `is_admin = true` in `challenge_members` can access Schedule and Admin pages
- Non-admins see a "You don't have admin access" message if they navigate there
- Nav items for Schedule and Admin are hidden for non-admins

---

#### GA-2: Promote / Demote Admins *(High Priority)*
Group admins can designate other members of their group as admins.

**Features:**
- In the Admin → Users tab: each user row has a "Make Admin" / "Remove Admin" toggle
- Only existing admins can promote or demote others
- The original creator cannot be demoted (protected)
- Activity log records admin role changes

**Acceptance Criteria:**
- Newly promoted admin sees admin nav items immediately on next page load
- Demoted admin loses access immediately

---

#### GA-3: Group Profile Page *(Medium Priority)*
A page showing the group's identity, visible to all members and editable by admins.

**Fields:**
- Group name
- Description / tagline
- Optional group color or icon
- Challenge start date and current day number (e.g., "Day 156 of 365")
- Member count and team count

**Acceptance Criteria:**
- Editable by group admins only
- Visible to all group members
- Shown as a tab or card, not a separate page

---

#### GA-4: Member Management *(Medium Priority)*
Group admins can manage who is in the group.

**Features:**
- View all members (not just users who have logged a reading)
- Remove a member from the group
- See when each member joined
- See each member's last active date
- See each member's admin status

**Acceptance Criteria:**
- Removed member loses access to the group immediately
- Their historical reading logs are preserved (not deleted)
- An admin cannot remove themselves if they are the only admin

---

#### GA-5: Regenerate Invite Code *(Medium Priority)*
Group admin can regenerate the group PIN if it gets shared too widely.

**Acceptance Criteria:**
- Old invite code stops working immediately
- New code is shown in the dashboard banner and Schedule Settings
- Regeneration is logged in the activity log

---

#### GA-6: Email Notifications to Admins *(Medium Priority)*
Automated weekly digest sent to all group admins.

**Contents:**
- Number of active members this week
- Total readings logged this week
- Members who haven't read in 7+ days (with names)
- Any new members who joined this week

**Acceptance Criteria:**
- Uses Supabase Edge Functions + email provider (Resend or SendGrid)
- Sent every Monday morning
- Admin can opt out in settings

---

#### GA-7: Multiple Challenges per Group *(Lower Priority)*
A group can run more than one challenge at a time (e.g., a main Bible plan + a bonus Psalms challenge).

**Acceptance Criteria:**
- Group admin can create multiple active challenges
- Users can participate in all challenges their group is running
- Leaderboard shows per-challenge stats

---

#### GA-8: Admin Onboarding / Setup Checklist *(High Priority)*
When a group admin first creates a group, a setup checklist guides them through configuration.

**Checklist steps:**
1. Name your group *(done at creation)*
2. Set your reading plan start date
3. Choose your starting book
4. Copy your invite link and share it with your group
5. Create teams (optional)

**Acceptance Criteria:**
- Checklist appears on the admin's dashboard until all steps are complete
- Each step links directly to the relevant setting
- Dismissible after completion or manually by the admin
- Does not show to non-admin members

---

#### GA-9: Shareable Invite Link *(High Priority)*
A full URL that pre-fills the invite code so members can join in one tap.

**Format:** `https://bible-challenge-o98a.vercel.app/join/abc12345`

**Features:**
- Navigating to the link shows the Join page with the code pre-filled
- If the user is not logged in, they are taken to sign up first, then auto-joined
- Link is shown alongside the PIN in the dashboard banner and Schedule Settings
- Copy-link button next to the copy-PIN button

**Acceptance Criteria:**
- Works on mobile (sharable via iMessage, WhatsApp, etc.)
- Regenerating the PIN also invalidates the old link

---

#### GA-10: Challenge Archive / End & Restart *(Medium Priority)*
When a challenge period ends, admins can archive it and start a new one without losing history.

**Features:**
- "End Challenge" action in Schedule Settings
- Ended challenges move to `status = archived`
- Archived challenges are viewable in read-only mode (leaderboard, logs preserved)
- Admin can start a new challenge for the same group
- Users can browse their group's challenge history

**Acceptance Criteria:**
- Active challenge data is never deleted when archiving
- Only one challenge can be "active" per group at a time (for now)
- Users automatically move to the new active challenge

---

#### GA-11: Notification When Member Joins *(Low Priority)*
Group admins are notified when someone new joins via invite.

**Features:**
- In-app notification badge on the Admin nav item
- Optional email notification (per admin preference)

**Acceptance Criteria:**
- Notification shows new member's name and join time
- Dismissible

---

### 4.3 Group User Features

#### GU-1: Multi-Group Switcher *(High Priority)*
Users who are in multiple groups need a clear way to see and switch between them.

**Features:**
- Group switcher accessible from the top header (not buried in Profile)
- Shows all groups the user belongs to with name and active challenge status
- Switching groups reloads the dashboard scoped to the new group
- Badge or indicator showing which group is currently active

**Acceptance Criteria:**
- Users in only one group don't see the switcher (no clutter)
- Active group persists across page reloads (stored in localStorage)

---

#### GU-2: User Profile Display Name *(Medium Priority)*
Users should be able to update their display name after signup.

**Features:**
- Edit name field on the Profile page with a save button
- Changes reflect immediately on leaderboard and future reading logs

**Acceptance Criteria:**
- Name update writes to `profiles.full_name`
- Existing reading logs are not retroactively updated

---

#### GU-3: Push / Email Notifications for Users *(Lower Priority)*
Optional daily reminder for users who haven't logged their reading.

**Features:**
- User opts in on Profile page
- Sends a notification at a user-chosen time (e.g., 8pm)
- Notification skips days the user has already logged

**Acceptance Criteria:**
- Fully opt-in, off by default
- Implemented via Supabase Edge Functions + web push or email

---

#### GU-4: Public Group Discovery *(Lower Priority)*
Optional directory of groups that have enabled public listing.

**Features:**
- Group admin can toggle "List our group publicly"
- A `/discover` page shows public groups with name, description, member count
- Users can request to join from the listing (open join or admin approval)

**Acceptance Criteria:**
- Groups are private by default
- No PII shown on the public listing

---

#### GU-5: Reading Reflections Feed *(Lower Priority)*
A social feed within the group showing recent reading reflections.

**Features:**
- Optional tab on the Dashboard or Leaderboard page
- Shows recent reflections with member name and chapter
- Members can react with a simple emoji (👍 🙏 🔥)

**Acceptance Criteria:**
- Only visible to group members
- Reflections are already stored in `reading_logs.reflection` — this is primarily a display feature

---

#### GU-6: Account Self-Service — Password & Email *(High Priority)*
Users currently cannot change their password or email from within the app.

**Features:**
- "Change Password" on the Profile page — sends a reset email via Supabase Auth
- "Change Email" on the Profile page — sends a confirmation to the new email
- Both actions require the user to be currently logged in

**Acceptance Criteria:**
- Uses Supabase Auth built-in flows (no custom implementation needed)
- Confirmation emails are sent before any change takes effect

---

#### GU-7: Delete My Account *(High Priority — legal requirement)*
Users must be able to request deletion of their account and all associated data. Required for GDPR and CCPA compliance.

**Features:**
- "Delete Account" option on the Profile page, behind a confirmation dialog
- Deletes: auth account, profile record, reading logs, team memberships, challenge memberships
- Sends a confirmation email to the user
- If the user is the only admin of a group, they are warned and must transfer ownership or delete the group first

**Acceptance Criteria:**
- All PII is deleted or anonymized within 30 days of request
- Deletion is irreversible — confirmation dialog must require typing "DELETE"
- Admin logs that referenced this user are anonymized, not deleted (audit integrity)

---

#### GU-8: New User Onboarding Flow *(High Priority)*
First-time users have no orientation to how the app works.

**Features:**
- One-time welcome screen on first login (3–4 slides, dismissible)
- Covers: how points work, what streaks are, how to log a reading, how to join a group
- Slide content is static (not CMS-driven initially)
- "Don't show again" stored in the user's profile

**Acceptance Criteria:**
- Only shown on first login (checked via a `onboarded boolean` flag on profiles)
- Skippable at any point
- Does not block access to the app

---

#### GU-9: Streak Freeze / Grace Period *(Low Priority)*
Prevents losing a streak due to a single missed day.

**Features:**
- Each user gets 1 streak freeze per week (automatically granted)
- Freeze is consumed silently if a day is missed — streak is preserved
- Freeze does not roll over to the next week
- Group admin can grant additional freezes manually

**Acceptance Criteria:**
- Freeze state stored in the database, not client-side
- Shown on the Profile page ("1 streak freeze available this week")

---

#### GU-10: Overall Progress Bar / Day Counter *(Medium Priority)*
Users have no sense of how far through the challenge they are.

**Features:**
- Progress bar or counter on the Dashboard: "Day 156 of 365 · 43% complete"
- Shows days elapsed vs. total challenge days
- Separate from streak — this is calendar progress, not personal reading progress

**Acceptance Criteria:**
- Calculated from challenge start date and total chapters
- Shown below the greeting on the Dashboard

---

### 4.4 Cross-Cutting Features (All Roles)

#### CC-1: PWA / Installable on Home Screen *(Medium Priority)*
Make the app installable as a Progressive Web App so users can add it to their phone's home screen.

**Features:**
- Web App Manifest (`manifest.json`) with app name, icons, theme color
- Service worker for basic offline support (cached shell, graceful offline message)
- iOS and Android "Add to Home Screen" prompt

**Acceptance Criteria:**
- App passes Lighthouse PWA audit (installable + basic offline)
- Installed app opens without browser chrome
- App icon and name display correctly on home screen

---

#### CC-2: Session Security *(Medium Priority)*
Currently sessions never expire.

**Features:**
- Supabase session timeout configured (e.g., 7-day rolling expiry)
- "Sign out of all devices" option on the Profile page
- Automatic redirect to login if session is detected as invalid

**Acceptance Criteria:**
- Inactive sessions expire after 7 days
- User is shown a clear "Session expired, please log in again" message — not a blank screen

---

#### CC-3: Error States *(High Priority)*
Currently the app silently fails or shows blank screens when data doesn't load.

**Scenarios to handle:**
- Supabase is unreachable (network error)
- User's session expired mid-session
- User navigates to a group they are no longer a member of
- A required resource (challenge, profile) returns null

**Acceptance Criteria:**
- Each scenario shows a clear, friendly error message with a suggested action
- Errors are caught at the page level (no unhandled promise rejections)
- A global error boundary catches unexpected React errors and shows a "Something went wrong" fallback

---

#### CC-4: Empty States *(High Priority)*
New groups and new users encounter blank screens with no guidance.

**Empty states needed:**
- Leaderboard with no readings yet: "No readings logged yet — be the first!"
- Dashboard for a new user who hasn't read today
- Admin user list with no members yet
- Teams tab with no teams created

**Acceptance Criteria:**
- Every list/table has a designed empty state with an icon, message, and call-to-action
- Empty states are not the same as error states

---

## 5. Technical Requirements

#### TR-1: Database Integrity
- Unique constraint on `reading_logs(challenge_id, user_id, date)` to prevent duplicate daily entries
- Foreign key constraints enforced on all join tables
- All tables have `created_at` timestamps
- Soft delete pattern (add `deleted_at` column) for users and groups rather than hard deletes, to preserve referential integrity

#### TR-2: Row Level Security (RLS)
- All tables must have RLS enabled — no table should be publicly readable/writable without a policy
- RLS policies must be reviewed before public launch for recursive policy bugs (known issue with `challenge_members`)
- Principle of least privilege: users can only read data within their own groups; site admin access is handled at the application layer, not RLS layer

#### TR-3: Environment Configuration
- All secrets (Supabase URL, anon key, service role key) stored as environment variables — never hardcoded
- Separate Supabase projects for development and production environments
- Vercel environment variables managed per deployment environment (preview vs. production)

#### TR-4: API Rate Limiting
- Supabase free tier has rate limits (500 requests/second); monitor as user base grows
- Client-side debouncing on search inputs and frequent queries to avoid unnecessary requests
- Implement query caching where appropriate (e.g., leaderboard can be stale by 60 seconds)

#### TR-5: Code Splitting & Bundle Size
- Current bundle is ~810 KB uncompressed. Target: under 500 KB for initial load
- Implement dynamic `import()` for heavy pages (Admin, Leaderboard) that are not needed on first load
- Lazy-load the reading plan data (1189 chapters) rather than including it in the main bundle

#### TR-6: Database Migrations
- All schema changes must be written as versioned SQL migration files in `supabase/migrations/`
- Never make schema changes directly in the Supabase dashboard without also updating the migration files
- Maintain a `schema.sql` as the full reference schema (current state)

#### TR-7: Accessibility (a11y)
- All interactive elements must be keyboard navigable
- Color contrast must meet WCAG 2.1 AA standard (4.5:1 for normal text)
- Form inputs must have associated labels
- Images and icons must have alt text or `aria-label`
- Target: pass automated Lighthouse accessibility audit (score > 90)

---

## 6. Security Requirements

#### SEC-1: Authentication
- Passwords must be at minimum 8 characters (enforced at Supabase Auth level)
- Email verification required before account is active (currently disabled — must be enabled before public launch)
- Password reset via email only (no SMS, no security questions)
- Brute force protection: Supabase Auth has built-in rate limiting on login attempts

#### SEC-2: Authorization
- Every API call that mutates data must verify the requesting user has permission (enforced via RLS)
- Admin actions (promote/demote, delete logs, reset challenge) must verify `is_admin = true` at the database policy level, not just the UI
- Site admin routes must verify the user's email server-side, not just client-side
- No user should be able to read or write another group's data under any circumstances

#### SEC-3: Data Privacy
- User emails are never displayed to other group members (only names)
- Reading logs are only visible to members of the same group
- Site admin can view user emails for support purposes only
- PII data (name, email) must be deletable on account deletion request (GU-7)
- Privacy Policy must be in place before launch (SA-8)

#### SEC-4: Input Validation & Sanitization
- All user-generated text inputs (names, reflections, challenge names) must be sanitized before storage
- Maximum length enforced on all text fields (e.g., reflection: 500 chars, name: 100 chars)
- No HTML or script injection possible in any displayed text field
- Invite codes are server-generated (not user-supplied) to prevent manipulation

#### SEC-5: Dependency Security
- Run `npm audit` before every production deploy
- No packages with known high/critical vulnerabilities in production
- Dependencies pinned to minor versions (not floating `latest`)
- Review and update dependencies quarterly

#### SEC-6: HTTPS & Transport Security
- Vercel enforces HTTPS by default — no HTTP allowed
- Supabase connections are always TLS-encrypted
- No sensitive data (tokens, passwords) ever logged to the browser console or server logs

#### SEC-7: Admin Password (interim)
- The current shared admin password must be a minimum of 8 characters
- Until GA-1 (role-based admin) is implemented, the shared password is the only gate — treat it as sensitive
- Admin password is stored as plaintext in the `challenges` table — this is a known gap that GA-1 resolves by eliminating the password entirely

---

## 7. Performance Requirements

#### PERF-1: Page Load Targets
| Page | Target (First Load) | Target (Cached) |
|---|---|---|
| Login / Signup | < 2s | < 1s |
| Dashboard | < 2s | < 1s |
| Leaderboard | < 3s | < 1.5s |
| Profile | < 2s | < 1s |
| Admin Panel | < 3s | < 1.5s |

Measured on a mid-range mobile device on a 4G connection.

#### PERF-2: Database Query Performance
- All queries filtering on `challenge_id` must have an index on that column
- Leaderboard query (aggregating all reading logs per user) must complete in < 500ms for groups up to 500 members
- Add database indexes:
  ```sql
  create index if not exists idx_reading_logs_challenge on reading_logs(challenge_id);
  create index if not exists idx_reading_logs_user on reading_logs(user_id);
  create index if not exists idx_reading_logs_date on reading_logs(date);
  create index if not exists idx_challenge_members_user on challenge_members(user_id);
  create index if not exists idx_challenge_members_challenge on challenge_members(challenge_id);
  ```

#### PERF-3: Scalability Targets
- Platform must support up to 1,000 concurrent users without degradation
- Individual groups can have up to 500 members
- Reading log table may grow to 500,000+ rows over time — queries must remain performant at this scale
- Supabase free tier supports up to 500MB database storage and 2GB bandwidth/month; monitor and upgrade as needed

#### PERF-4: Caching Strategy
- Leaderboard data: refetch every 60 seconds or on manual refresh (not real-time)
- Challenge/group settings: cached in React state for the session duration, refetched on page reload
- Reading plan data (1189 chapters): bundled at build time, never fetched from the database
- User profile: cached in React state, refetched only after edits

#### PERF-5: Uptime & Reliability
- Target: 99.5% uptime (Vercel + Supabase both offer SLAs on paid plans)
- Graceful degradation: if Supabase is unreachable, show a clear error (CC-3) rather than crashing
- No single point of failure in the frontend — static assets served from Vercel CDN globally

---

## 8. Technical Debt & Infrastructure

#### T-1: Admin Role Migration
When GA-1 is implemented, a migration script is needed to set `is_admin = true` for all existing challenge creators in `challenge_members`.

#### T-2: RLS Policy Hardening
Several RLS policies were patched during development. A full audit is required before public launch, especially around `challenge_members` read policies and the recursive policy bug.

#### T-3: Code Bundle Size
The JavaScript bundle is ~810 KB (gzipped: 238 KB). Implement dynamic imports as described in TR-5.

#### T-4: Reading Log Uniqueness Constraint
Add a database-level unique constraint on `(challenge_id, user_id, date)` to prevent duplicate daily entries.

#### T-5: Admin Password Plaintext Storage
The `challenges.admin_password` column stores passwords as plaintext. This is a temporary state — resolved when GA-1 replaces the password model with a role flag.

#### T-6: Email Verification Disabled
Email verification was disabled during development to simplify testing. Must be re-enabled before public launch (SEC-1).

#### T-7: No Development / Production Environment Separation
Currently there is one Supabase project used for everything. A separate dev project should be created to avoid testing against production data.

#### T-8: No Automated Tests
There are currently no unit, integration, or end-to-end tests. Before the platform scales, at minimum: integration tests for the reading log submission flow, streak calculation, and points calculation (the core business logic in `streakUtils.js`).

---

## 9. Out of Scope (for now)

- Mobile native app (iOS/Android) — the web app is mobile-responsive and installable as a PWA
- Payment / subscription billing
- Content management system for reading plans — plan is hardcoded in `readingPlanData.js`
- Social login (Google, Apple) — email/password only for now
- Direct messaging between users
- Video or audio content
- Integration with external Bible apps (YouVersion, Logos, etc.)

---

## 10. Success Metrics

| Metric | Target |
|---|---|
| Groups created | Growing month over month |
| Weekly active users per group | > 60% of group members |
| Average streak length | > 4 days |
| Admin retention | Group runs its full challenge without dropping off |
| Platform uptime | > 99.5% |
| Page load time (Dashboard) | < 2s on mobile |
| Support requests per group per month | < 1 (groups are self-managing) |
| Account deletion requests resolved | Within 30 days |

---

## 11. Pre-Launch Checklist

Before opening the platform to the public or onboarding organizations beyond the initial test group:

- [ ] SA-8: Terms of Service and Privacy Policy published
- [ ] GU-7: Account deletion flow implemented
- [ ] SEC-1: Email verification re-enabled
- [ ] SEC-4: Input validation and length limits on all text fields
- [ ] T-2: RLS policy audit completed
- [ ] T-4: Unique constraint on reading logs added
- [ ] T-6: Email verification enabled
- [ ] GA-1: Admin role as database field (remove shared password)
- [ ] CC-3: Error states implemented
- [ ] PERF-2: Database indexes added

---

*This document should be updated whenever a feature is built or a new idea is added. Check GitHub commit history for changes.*
