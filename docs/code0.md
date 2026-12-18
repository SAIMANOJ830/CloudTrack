# Code0 review guide

**Status** — Four reviews prepared. No Code0 chat sessions have been run from this environment. The prompts and checks below are a plan. Record results only after observing a real response.

## Run the reviews

1. Open the CloudTrack repository in VS Code. Use **Ctrl+Shift+P** and choose **CodeZero: Open Chat**. Sign in if prompted and select your configured provider, such as GitHub Copilot CLI.
2. Confirm CloudTrack is selected. Send each prompt separately. Keep the review limited to the indicated files. Leave `server/.env` and any credentials out of the conversation.
3. Record one concrete finding or conclusion per response. Check the relevant code and reproduce any issue independently. Save a redacted transcript or screenshot if the assessment requires evidence. Keep private details out of public commits.

The [verification commands](../README.md#verification) run against a separate test database. Execute them from the repository root. Only accept changes that address a verified issue and pass the relevant tests.

## 1. Architecture and error handling

> Review the local CloudTrack checkout read-only. Trace an incident update from client/src/IncidentDialog.jsx and client/src/api.js through server/app.js, server/routes/incidents.js, server/controllers/incidents.js and server/middleware/errors.js. Identify a concrete coupling or error-handling risk, cite the exact location and describe a reproducible check. Do not inspect environment files or change code.

**Independent check** — Trace the PATCH payload, verify that the controller passes only approved fields to Mongoose and follow the error path to the JSON handler. Run `npm --prefix server test` with the test URI set. Compare the suggested failure case with observed HTTP status and response.

## 2. Schema, validation and statistics

> Review server/models/Incident.js, server/validation.js and server/controllers/*.js read-only. Assess concurrent creation, number allocation, partial updates, literal search, pagination and zero-count stats. Choose the highest-impact concern supported by the code and give a minimal failing input and expected behavior. Do not inspect environment files.

**Independent check** — Check the proposed input against the validation functions and a fresh test database. Compare the filtered list and stats before and after the change. Confirm references are unique under simultaneous creation. Add a regression assertion if the current suite misses the issue.

## 3. React workflow and accessibility

> Inspect client/src/Shell.jsx, Incidents.jsx, IncidentDialog.jsx, ui.jsx and api.js read-only. Check for stale search results, duplicated state, keyboard focus issues and accidental deletion. Give a short sequence of user actions for any reproducible issue and recommend the smallest fix. Do not inspect environment files.

**Independent check** — Enter two searches in quick succession and verify that only the last query controls the list. Use the keyboard to open a ticket, cancel deletion, close the dialog and return to the list. Repeat at 375 pixels. Run `npm --prefix client run test:browser`.

## 4. Test coverage

> Compare server/test/api.test.js and client/test/browser.mjs with the seven documented endpoints and the queue workflow. Identify one meaningful untested edge case, explain why it matters and propose an assertion that would catch it. Review only, with no file changes or access to environment files.

**Independent check** — Search both test files for equivalent coverage. If the gap is real, reproduce it and add a focused test. Run the affected suite before and after any implementation change. Document the observed result even if no code change is needed.

## Activity log

Replace each pending row with evidence from an actual session. Include the date, Code0 suggestion, independent command or observation, and whether the suggestion was accepted, modified or rejected with a reason. Summarize completed activities in the README.

| Review | Date and evidence | Code0 contribution | Independent verification | Outcome |
| --- | --- | --- | --- | --- |
| Architecture | Pending | — | — | — |
| Schema and API | Pending | — | — | — |
| React | Pending | — | — | — |
| Test coverage | Pending | — | — | — |
