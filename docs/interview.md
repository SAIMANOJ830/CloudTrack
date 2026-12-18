# CloudTrack demonstration and interview notes

## One-minute technical explanation

CloudTrack helps a support team report, assign and resolve IT incidents. React displays the queue and dashboard. When someone creates a ticket, Axios sends a POST request to an Express API running on Node.js. The API validates the fields, assigns a reference number and uses Mongoose to save the document in MongoDB.

I used PATCH for edits so the browser sends only changed fields. The dashboard uses a separate statistics endpoint because counting rows on the current page would miss other incidents. Search and filters live in the URL so a teammate can open the same view.

I tested the API against an isolated MongoDB database and ran the production frontend in Chrome. One test interrupts an assignment request, retries it and checks the saved document directly. I also fixed a malformed search that returned a server error and added a regression test for the correct HTTP 400 response.

## Two-minute demonstration

1. Open the dashboard and note the total and open counts. Select **New incident**. Show required-field validation, then create a High priority Network incident titled “VPN timeout for finance”. Include a description and leave the owner blank.
2. Open **Unassigned**. Search for the reference or “finance” and apply the Network filter. Open the incident to show creation and update timestamps.
3. Choose **Edit incident**, assign a person and change the status to **In Progress**. The incident leaves the unassigned view. Clear the filters, reload and find it by reference to demonstrate persistence.
4. Mark the incident **Resolved** and open **Analytics**. Explain why the total stays the same while the status distribution changes. Click a category to open the related queue.
5. Return to the demonstration record. Cancel the first delete attempt, then confirm deletion. Check that the dashboard total has returned to the initial count.

## Expected questions

**Why keep a MongoDB ID and a separate incident number?**

The ObjectId identifies the resource in the REST API. A short number is easier to communicate and search for during a support call. MongoDB increments a shared counter atomically and enforces uniqueness on the incident number. A failed insert can leave a gap.

**How do you prevent invalid updates?**

The API accepts only named editable string fields, trims text, checks lengths and enums, and rejects empty patches. Mongoose runs validators on updates. The client sends changed fields, which reduces the chance of overwriting unrelated edits. Two writers changing the same field still need version checks for conflict detection.

**How do you distinguish a malformed ID from an absent incident?**

The router rejects malformed ObjectIds with HTTP 400 before querying MongoDB. A valid ID that finds no incident returns 404.

**Why use an aggregation for the dashboard?**

The list is paginated. Counting the displayed rows would undercount the queue. A MongoDB `$facet` gathers independent breakdowns in one query. The controller fills missing categories and dates with zeros so filters and charts remain stable.

**What do the daily charts measure?**

Each bucket contains incidents created on that UTC date. Status-specific sparklines use their current status. Measuring resolution time or historical backlog would require transition timestamps or an event log.

**How do you prevent stale search results?**

The queue delays requests until typing pauses. When the URL changes, the request hook cancels the old Axios request and ignores late responses. Literal search input is escaped before being used in a regular expression.

**How did you verify persistence and correctness?**

The server tests create an isolated database, issue real HTTP requests, disconnect and reconnect Mongoose, and compare the persisted document. Health returns 503 during disconnection and 200 after reconnection. The browser suite creates, assigns and resolves a ticket, reloads the production build, verifies counts, filters the queue and checks both paths through delete confirmation. Verification used local MongoDB. The configured Atlas hostname did not resolve.

**What would you change before deploying to a larger team?**

Add identity and role checks, change history, backups, monitoring and conflict handling. Measure query latency before adopting indexed search or precomputed statistics.
