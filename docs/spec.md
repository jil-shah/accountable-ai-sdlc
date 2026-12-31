# Accountable product specification

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Who uses Accountable

Accountable is a sales CRM for salespeople and managers in small businesses. A salesperson can start at an organization, find the people and deals associated with it, review the latest interactions and see the next follow-up. The dashboard and pipeline show how those deals contribute to sales and expected revenue.

One person uses Accountable on their own laptop or desktop. The app runs locally and works offline after setup. It has no sign-in, shared access, user attribution, hosted service or phone layout.

Sales use USD and six fixed stages. Reporting is limited to the dashboard. The app has no tags, custom fields, data import or export, AI features, or email, calendar or phone integrations. Users can log calls and emails manually.

## Navigation and records

The left navigation stays visible in the order below. The app opens on the Dashboard. Organization, contact and deal names link to detail pages at the list path followed by the record ID. Each detail page links back to its list and offers edit and delete actions. An unknown route offers a link back to the Dashboard.

| Section | What the user sees and can do |
| --- | --- |
| Dashboard (`/`) | Check today's date, sales figures, follow-ups and recent activity. Add a deal or open the full pipeline. |
| Organizations (`/organizations`) | Search companies by name, website or industry. Open an organization to see its website, industry, notes, contacts and deals. **Next follow-up** shows the earliest incomplete follow-up across those contacts and deals, with its description, due date and a link to the source. |
| Contacts (`/contacts`) | See name, organization, status, job title, email and phone. Filter by All statuses, Lead, Qualified or Customer. A contact's detail page links to the organization and lists deals where the person is the main contact, followed by their activity timeline. |
| Deals (`/deals`) | See name, organization, main contact, stage, value, probability and close date. The detail page links to the organization and main contact and includes the deal's timeline. |
| Pipeline (`/pipeline`) | See all deals in six stage columns, move cards, open a deal or add a deal directly to a stage. |

### Tables and forms

- Each list and linked table has its own search, filters where applicable and add action. Search ignores case. Every search term must occur somewhere in the row's displayed data, including related names. Clicking a data heading sorts ascending, then alternates direction. The heading shows the current direction.
- Each row offers edit and delete actions. Adding a contact or deal from an organization preselects that organization. Adding a deal from a contact preselects both the contact and their organization.
- Empty tables explain how to add a record. Empty results suggest clearing the search or filters. Failed loads offer a retry. Forms retain entered values on a failed save and show validation errors beside the relevant fields. A successful save closes the form and refreshes the affected view.

### Fields and relationships

| Record | Required | Optional |
| --- | --- | --- |
| Organization | Name | Website, industry, notes |
| Contact | Name, organization, status | Email, phone, job title |
| Deal | Name, organization, stage, USD value, probability, position in stage, actual close date when closed | Main contact, expected close date |
| Manual activity | Exactly one contact or deal, type (Note, Call or Email), description, time it happened | One follow-up date with a completion flag |

Names are limited to 200 characters. Notes and activity descriptions allow 10,000 characters. Website, industry, email, phone and job title allow 500 each. Websites use HTTP or HTTPS. The API checks email format, required fields, relationships, dates, statuses and stages.

A new contact defaults to Lead. Leads, qualified contacts and customers all appear in Contacts. A deal's main contact must belong to its organization. Changing the organization on a deal clears an ineligible selection. If moving a contact would break existing links, Accountable identifies the deals whose main contact must first be changed or cleared.

### Deletion

Accountable asks for confirmation and explains the effects of each permitted deletion. Deleting a record from its detail page returns the user to the list.

| Record | Effect |
| --- | --- |
| Organization | Linked contacts or deals block deletion. The user must reassign or remove them first. |
| Contact | Clears the main-contact link on each affected deal and removes the contact's activities and follow-ups. Deals and their timelines remain. |
| Deal | Removes its timeline and follow-ups. The organization and contacts remain. |
| Manual activity | Removes the activity and its follow-up, if present. |

## Deals and pipeline

### Stages, probability and dates

| Stage | Default close probability | State |
| --- | --- | --- |
| New | 10% | Open |
| Qualified | 25% | Open |
| Proposal | 50% | Open |
| Negotiation | 75% | Open |
| Won | 100% | Closed |
| Lost | 0% | Closed |

Deal values range from $0.00 to $90,071,992,547,409.91 USD and are stored as integer cents. Probabilities range from 0% to 100% with up to two decimal places. The same rules apply in the deal form and on the board.

- **Create or change stage.** Deals start in New unless another stage is chosen. Creation and every stage change apply the destination stage's default probability. A user can override probability when editing an open deal in its current stage. That value persists until edited or the stage changes. Closed probabilities are fixed.
- **Open.** The deal shows its expected close date if present. An expected date before today earns an **Overdue** label in tables, on the detail page and on the pipeline card. Deals due today or later and deals without an expected date have no overdue label.
- **Close.** Creating a closed deal or moving an open deal to Won or Lost defaults the actual close date to today. The actual date is editable and appears in place of the expected date. Switching between Won and Lost keeps the recorded actual date.
- **Reopen.** The actual close date clears and any previous expected date returns. Overdue status depends on that date again.

### Board and moves

The header shows open and total deal counts. A Cerulean-tinted strip shows open pipeline value and expected revenue. Each tinted stage header shows the deal count and total value. Open stages also show expected revenue. Deal cards show the deal name, organization, value, applicable close date and any overdue label. The board scrolls horizontally on smaller laptop screens.

**Add deal** is available in the page header and at the foot of each column. The column action preselects its stage. New deals and deals that change stage through the edit form go to the end of their destination column.

- **Pointer.** Drag a card anywhere across the width of a column. The insertion marker shows where it will land. Drops work before, between or after cards, in an empty column and at the footer.
- **Keyboard.** On the move control, Space or Enter lifts or drops the card. Left and Right select a stage, Up and Down select a position, and Escape cancels. The board announces the proposed stage and position.
- **Save.** A drop updates the displayed order and totals immediately. The board shows the pending save and blocks another move until it finishes. A successful save returns the persisted board. A failed save restores the last saved board, explains the error and offers **Retry move**.

Moving within a stage changes only the order. A stage change also applies the probability and date rules and adds a read-only entry to the deal timeline, such as **Moved from Proposal to Negotiation**. The entry records the old stage, new stage and time of the move. It also appears in recent activity.

## Activities and follow-ups

On a contact or deal, **Log activity** opens a form for a note, call or email. The time defaults to now. Users can edit and delete manual activities. Timelines show the newest events first by when they happened. For equal timestamps, the most recently created entry comes first.

Activity times represent exact instants and display in local time. The form rejects times skipped by a daylight-saving change. When an hour repeats, editing other fields preserves the original occurrence of that hour.

Close dates and follow-up dates use the local calendar. The app checks for a change of day at midnight and when the user returns. An incomplete follow-up before today is overdue. Today and later dates are upcoming.

Adding a follow-up date creates an incomplete follow-up. Marking it done on the Dashboard removes it from active lists and preserves the activity, date and completed status on the timeline. Changing the date preserves completion. Removing the date removes the follow-up and clears completion.

## Dashboard and sales calculations

The two summary cards use the same figures as the Pipeline. The wider left column holds the charts and pipeline overview. The right column shows follow-ups above recent activity.

| Display | Calculation and interaction |
| --- | --- |
| Open pipeline | Sum the full value of every deal in New, Qualified, Proposal and Negotiation. |
| Expected revenue | Multiply each open deal's value by its probability as a fraction, then sum the results. Round each stage total and the overall total independently to the nearest cent, rounding half cents up. |
| Monthly Won sales | Group current Won deals by the calendar month of their actual close date. The line chart plots total value for the current month and previous five, extending to every recorded Won month. Months without wins show zero. Click a point or use the month selector to see the count and value. The latest displayed month is selected initially. |
| Sales funnel | Horizontal bars show the full deal value in each open stage, in pipeline order, including empty stages at zero. |
| Pipeline overview | Four adjacent segments show the open stages and deal counts. A link opens the board. |
| Follow-ups | All incomplete dated follow-ups appear in Overdue and Upcoming groups, earliest due first. The overdue group has a Raspberry-tinted background. Each item has a source link, description, due date and **Done** action. |
| Recent activity | The ten latest contact and deal activities, including stage changes, appear newest first with links to their source records. |

A $10,000 USD deal in Proposal adds $10,000 to open pipeline value and the Proposal bar. At 50% it adds $5,000 to expected revenue. Moving it to Won removes both open contributions and adds one win worth $10,000 to the actual close month. Correcting the value or date updates the affected months. Lost deals contribute only to their own column's count and value.

## Appearance and accessibility

The Dashboard and Pipeline follow the [Follow-up Desk layout](mockups/follow-up-desk.html) in both modes. Its [desktop reference](mockups/follow-up-desk.png) shows the light appearance. The [brand guidelines](../.claude/skills/brand/SKILL.md) cover typography and color.

Light mode is the default regardless of the device's appearance setting. A keyboard-accessible toggle in the shared left navigation switches between light and dark mode on every page, including record details and the unknown-route page. The app remembers the choice in the same browser profile across reloads, tab closures and browser restarts, and uses it from the first paint. The selected mode applies to the entire interface, including charts, dialogs and messages.

- Instrument Sans is the main typeface. JetBrains Mono sets figures and dates. The frontend bundles both fonts and their licenses.
- Light mode retains the original appearance with the toggle added. It uses Midnight (`#073B4C`) text, white rounded panels and cards, and a light page background (`#F0F4F5`). Dark mode uses Sea Mist (`#CDD8DB`) text, black rounded panels and cards, and a dark page background (`#04232E`).
- Both modes draw their colors from one shared set of color tokens. Sea Green (`#06D6A0`) identifies primary actions. Open stages use Sea Green, Marigold (`#FFC145`), Coral (`#F78C6B`) and Cerulean (`#118AB2`) in order. Won uses a neutral tint. Raspberry (`#EF476F`) marks Lost and alerts. Dark-mode colors preserve these meanings and use text and background pairs that meet [WCAG 2.2 AA text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), including chart labels, dialog text and messages.
- Labels, symbols and text accompany state colors. Money uses dollar amounts and USD. Chart values are available through labeled text or a keyboard-accessible month selector. The interface includes a skip link, visible keyboard focus, labeled fields and status messages.

## Local operation and storage

After [first-time setup](STATUS.md#first-time-setup), `npm run dev` starts both services offline on macOS, Linux and Windows. The React and TypeScript frontend runs through Vite and proxies relative `/api` requests to FastAPI on Python 3.12. Both services listen on loopback. See the [technology stack](TECH_STACK.md) for dependencies.

The JSON API supports listing, creating, reading, editing and deleting records and activities. It also provides deletion previews, timelines, follow-up completion, the next follow-up for an organization, dashboard figures, the pipeline board and card moves. SQLAlchemy Core stores the data in SQLite with foreign keys enabled. The default database is `accountable.db` at the repository root. `ACCOUNTABLE_DB_PATH` selects a different file.

- Writes commit before the API confirms success. A move saves the affected positions, stage, probability, dates and any history entry in one transaction. Deletions and related link updates also commit together.
- Changes survive refreshes and restarts, even when the user has removed all records. Existing IDs survive database upgrades. Deleted IDs stay retired, including after a sample reset.
- A new database starts with organizations in several industries, contacts at every status, deals in all six stages, past wins and losses, future and overdue expected closes, and activities with upcoming and overdue follow-ups. Dates are relative to the day the samples are generated.
- **`npm run seed` replaces all records in the selected database with fresh sample data**, including activities, histories and follow-ups.

## Verification

CI runs `npm run check:quick` with the pytest and Vitest suites. Run `npm run check` locally before merging to include Playwright in desktop Google Chrome. Run `npm test` from the repository root to run all three test suites directly. Tests use separate databases. A desktop walkthrough checks the following workflows.

1. Start offline after setup and inspect all five sections, local fonts and sample records. Compare the light-mode Dashboard and Pipeline at desktop and laptop widths with Follow-up Desk.
2. Create, search, sort, filter, edit and delete records. Check relationship constraints, confirmation messages and persistence across a refresh and restart.
3. Find an organization, its contacts, open deals and next follow-up. Add a deal to a column, reorder it and move it to Won. Check dates, probability, history, saved order and sales figures. Reopen it and verify the restored expected date.
4. Log, edit and delete activities. Mark a follow-up done and check its timeline and dashboard state. Check overdue labels and sales totals across day and month boundaries.
5. Check the browser console for errors. Verify the sample reset against a disposable database.
6. Open the app in a fresh browser profile with the device set to dark and verify that the app starts in light mode. Switch modes from the left navigation and check the result across sections, record details and an unknown route. Check dark-mode text contrast in charts, dialogs and messages. Check that the choice survives a reload and a browser restart in the same profile.

The browser suite verifies that the appearance toggle changes the mode, the saved appearance is visible before the app code loads after a reload, and the chart's drawn axis and tooltip text meet dark-mode contrast requirements. The Dashboard and Pipeline screenshots for both modes are kept in `docs/changes/dark-mode/`.
