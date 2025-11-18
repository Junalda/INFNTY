# Frontend Blueprint

## Design system
- **Typography**: Inter + SF Pro; base font-size 18px, large headings 32/40/56px. High contrast (#0B0B0C text on #FAFAFA).
- **Color palette**
  - Base: `#0B0B0C` (text), `#F5F5F7` (background), `#1C1C1E` (cards)
  - Accent (pipa rose): `#E87586` for CTAs, toggles, focus rings
  - Success: `#1FBF8F`, Warning: `#F2A93B`, Error: `#EB4F5A`
  - Shadows: soft 8px blur w/ 10% opacity
- **Spacing scale**: 4, 8, 12, 16, 24, 32, 48, 64
- **Components**: built via shadcn/ui (Button, Card, Tabs, Sheet, Dialog) themed with Tailwind config. All components expose dark mode tokens for Admin War Room displays.

## Layout
- **Top navigation**: brand mark, locale toggle, notifications, profile menu.
- **Sidebar**: collapsible (icons + labels). Sections differ by role.
  - Member: Home, Bookings, Balances, Plans, Help
  - Admin: Dashboard, Members, Bookings, Rooms, Plans, Finance, Content, Audit, Settings
- **Command palette**: `cmdk` component triggered by Cmd/Ctrl+K. Search-as-you-type using React Query `useInfiniteQuery` to call `/search`.
- **Responsive behavior**: On mobile, sidebar becomes bottom sheet; persistent "Book Now" CTA pinned.

## Routing map (App Router)
```
/app
 ├─ (auth)
 │   ├─ login
 │   ├─ register
 │   ├─ magic-link
 │   └─ reset-password
 ├─ (member)
 │   ├─ dashboard
 │   ├─ bookings
 │   │   ├─ page.tsx (calendar)
 │   │   └─ [id]/page.tsx (details)
 │   ├─ balance
 │   ├─ plans
 │   ├─ invoices
 │   └─ profile
 └─ (admin)
     ├─ dashboard
     ├─ members
     │   └─ [id]
     ├─ bookings
     ├─ rooms
     │   └─ [id]
     ├─ plans
     ├─ finance
     ├─ content
     ├─ audit
     └─ settings
```

### Sprint 3 UI surfaces
- **Member dashboard** hydrates subscription + remaining hours via `/me` and shows the next booking + jam sessions.
- **Member bookings** list fetched from `/bookings/me` with inline cancel + quick actions (Book time, Buy hours, RSVP).
- **Member balance** exposes plan swap forms wired to `/subscriptions/start|change-plan|cancel|resume` plus checkout triggers for top-ups.
- **Events hub** surfaces jam sessions with RSVP + song request flows tied to the `/me/events` + `/events/:id/rsvp|request-song` endpoints.
- **Admin tables** (Users, Rooms, Plans, Subscriptions, Bookings, Events) render editable grids with create/update forms that hit the Express admin routes, including renewal-job triggers and payment summaries.

## Key screens

### Member dashboard
- Hero card with remaining hours progress, upcoming booking, quick actions (Book time, Buy hours, Day Pass).
- Notification inbox (dismissible) stacked below hero plus an events rail summarizing jam sessions.
- Tips carousel (studio rules, policy updates).

### Booking calendar
- Weekly grid with drag-to-select slots.
- Room filter chips, peak-hour badges, hold timers.
- Conflict states highlighted in warm red; accessible tooltips for policy reminders.

### Balance & payments
- Rollover meter, auto top-up toggle, history timeline (purchases, usage, credits) tied to the new credit ledger.
- Payment methods (Stripe elements) with default indicator.
- Invoice list with download button (calls signed URL API).

### Admin dashboard
- Metrics tiles: Active members, Utilization, Revenue, Peak hours, Failed payments plus inline quick actions (Add hours, Block room, Create event).
- Recent activity feed (audit log excerpt) with quick links.
- Command shortcuts for “Add hours”, “Issue refund”, “Create blackout”.

### Admin user detail
- Header: avatar, contact info, status chips, role.
- Tabs: Overview, Bookings, Balances, Payments, Notifications, Security.
- Quick actions: Add hours, Reset password, Impersonate (view-only), Disable account.

## State management
- React Query + server actions; minimal local state.
- Forms use `react-hook-form` + `zod` schemas for validation.
- Notifications delivered via `sonner` toasts + in-app inbox.

## Accessibility
- Keyboard focus styles using accent color + 2px outline.
- Reduced motion variant (prefers-reduced-motion) disables animations.
- All icons from `lucide-react` with `aria-hidden` toggles.

## Testing
- Storybook for UI review (Chromatic). Visual regression testing to lock brand look.
- Playwright for booking flows (mobile + desktop viewports).

## Localization
- `next-intl` message catalogs stored in `/messages/en.json` and `/messages/nl.json`.
- Locale toggle persists to user profile via `/me` PATCH.
- Dates formatted with `Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam' })`.
