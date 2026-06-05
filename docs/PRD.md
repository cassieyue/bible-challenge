# Product Requirements Document
# Bible Reading Challenge Platform

**Last Updated:** June 2026  
**Status:** Living Document  
**Owner:** Cassia Yue

---

## 1. Product Vision

A web platform that enables churches, youth groups, and faith communities to run Bible reading challenges together. Groups can track daily readings, earn points, compete on leaderboards, and hold each other accountable — all within their own private group space.

The platform is designed to host many independent groups simultaneously, with a tiered user system that gives the right level of access to the right people.

---

## 2. User Types

### 2.1 Site Admin
The operator of the platform (currently the developer/owner). Manages the platform as a whole.

### 2.2 Group Admin
A leader within a specific faith community or organization. Creates and manages their group's challenge. There can be multiple admins per group.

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

---

## 4. Feature Roadmap by User Type

---

### 4.1 Site Admin Features

#### SA-1: Site Admin Dashboard *(High Priority)*
A hidden superadmin route (`/superadmin`) gated by a hardcoded superuser email (the owner's account). No separate login needed.

**Features:**
- View all groups on the platform (name, creator, member count, created date, active/inactive)
- View total platform stats (total users, total groups, total reading logs)
- Disable or delete a group
- Impersonate / view a group as an admin (read-only)
- View recently created groups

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
- Admin panel access is gated by `is_admin` flag, not a password
- Existing password gate is removed (or kept as a secondary PIN for quick unlock on shared devices — to be decided)

**Acceptance Criteria:**
- Only users with `is_admin = true` in `challenge_members` can access Schedule and Admin pages
- Non-admins see a "You don't have admin access" message if they navigate there

---

#### GA-2: Promote / Demote Admins *(High Priority)*
Group admins can designate other members of their group as admins.

**Features:**
- In the Admin → Users tab: each user row has a "Make Admin" / "Remove Admin" toggle
- Only existing admins can promote or demote others
- The original creator cannot be demoted (protected)
- Activity log records admin role changes

**Acceptance Criteria:**
- Newly promoted admin sees the admin nav items immediately on next page load
- Demoted admin loses access immediately

---

#### GA-3: Group Profile Page *(Medium Priority)*
A public-facing (within the group) page showing the group's identity.

**Fields:**
- Group name
- Description / tagline
- Optional group color or icon
- Challenge start date and current day number
- Member count

**Acceptance Criteria:**
- Editable by group admins only
- Visible to all group members

---

#### GA-4: Member Management *(Medium Priority)*
Group admins can manage who is in the group.

**Features:**
- View all members (not just users who have logged a reading)
- Remove a member from the group
- See when each member joined
- See each member's last active date

**Acceptance Criteria:**
- Removed member loses access to the group immediately
- Their historical reading logs are preserved (not deleted)

---

#### GA-5: Regenerate Invite Code *(Medium Priority)*
Group admin can regenerate the group PIN if it gets shared too widely.

**Acceptance Criteria:**
- Old invite code stops working immediately
- New code is shown in the dashboard banner and Schedule Settings

---

#### GA-6: Email Notifications to Admins *(Medium Priority)*
Automated weekly digest sent to all group admins.

**Contents:**
- Number of active members this week
- Total readings logged this week
- Members who haven't read in 7+ days (with names)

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

### 4.3 Group User Features

#### GU-1: Multi-Group Switcher *(High Priority)*
Users who are in multiple groups need a clear way to see and switch between them.

**Features:**
- Group switcher accessible from the top header (not buried in Profile)
- Shows all groups the user belongs to with their name and status
- Switching groups reloads the dashboard scoped to the new group
- Badge or indicator showing which group is currently active

**Acceptance Criteria:**
- Users in only one group don't see the switcher (no clutter)
- Active group persists across page reloads (stored in localStorage)

---

#### GU-2: User Profile Display Name *(Medium Priority)*
Currently the profile name is set at signup and never editable. Users should be able to update their display name.

**Features:**
- Edit name field on the Profile page
- Changes reflect immediately on leaderboard and future reading logs

**Acceptance Criteria:**
- Name update writes to `profiles.full_name`
- Existing reading logs are not retroactively updated (historical logs keep the old name)

---

#### GU-3: Push / Email Notifications for Users *(Lower Priority)*
Optional daily reminder for users who haven't logged their reading.

**Features:**
- User opts in on Profile page
- Sends a push notification or email at a user-chosen time (e.g., 8pm)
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
- Users can request to join from the listing (admin approves or it's open)

**Acceptance Criteria:**
- Groups are private by default
- No personally identifiable information shown on the public listing

---

#### GU-5: Reading Reflections Feed *(Lower Priority)*
A social feed within the group showing recent reading reflections submitted by members.

**Features:**
- Optional tab on the Dashboard or Leaderboard page
- Shows recent reflections (text only, no images) with member name and chapter
- Members can react with a simple emoji (👍 🙏 🔥)

**Acceptance Criteria:**
- Only visible to group members
- Reflections are already stored in `reading_logs.reflection` — this is a display feature

---

## 5. Technical Debt & Infrastructure

#### T-1: Admin Role Migration
When GA-1 is implemented, a migration script is needed to set `is_admin = true` for all existing challenge creators in `challenge_members`.

#### T-2: RLS Policy Hardening
Several RLS policies were patched during development. A full audit should be done before the platform opens to the public, especially around `challenge_members` read policies.

#### T-3: Code Bundle Size
The JavaScript bundle is ~810 KB (gzipped: 238 KB). This is above Vite's recommended threshold. Should be split using dynamic imports once the feature set stabilizes.

#### T-4: Reading Log Uniqueness Constraint
Currently nothing prevents a user from logging the same date twice (aside from UI logic). A database-level unique constraint on `(challenge_id, user_id, date)` should be added.

---

## 6. Out of Scope (for now)

- Mobile native app (iOS/Android) — the web app is mobile-responsive
- Payment / subscription billing
- Content management (the Bible reading plan is hardcoded in `readingPlanData.js`)
- Social login (Google, Apple) — email/password only for now
- Comments or direct messaging between users

---

## 7. Success Metrics

| Metric | Target |
|---|---|
| Groups created | Growing month over month |
| Weekly active users per group | >60% of group members |
| Average streak length | >4 days |
| Admin retention | Group runs its full challenge without dropping off |
| Platform uptime | >99.5% |

---

*This document should be updated whenever a feature is built or a new idea is added. Check GitHub commit history for changes.*
