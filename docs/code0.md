# Code0 review guide

**Five prompts are ready for manual use.** CodeZero 2.3.5 is installed in VS Code, but the development tools available here cannot submit its chat prompts or read its replies. All five activities are pending. Only record findings from a real session.

## Run the reviews

1. Open the CloudTrack repository in VS Code. Use **Ctrl+Shift+P** and choose **CodeZero: Open Chat**. Sign in if prompted and select your configured provider, such as GitHub Copilot CLI.
2. Confirm CloudTrack is selected. Send each prompt separately. Keep the review limited to the indicated files. Leave `server/.env` and any credentials out of the conversation.
3. Record one concrete finding or conclusion per response. Check the relevant code and reproduce any issue independently. Save a redacted transcript or screenshot if the assessment requires evidence. Keep private details out of public commits.

The [verification commands](../README.md#verification) run against a separate test database. Execute them from the repository root. Only accept changes that address a verified issue and pass the relevant tests.

## 1. Application architecture and project structure

> Review the CloudTrack project structure read-only. Trace an incident update from client/src/IncidentDialog.jsx and client/src/api.js through server/app.js, server/routes/incidents.js, server/controllers/incidents.js and server/models/Incident.js. Explain the responsibility of each layer to a junior developer. Identify one concrete architectural issue if supported by the code, cite its location and describe how to verify it. Do not inspect environment files or change code.

**Independent check** — Trace the PATCH payload, verify that the controller passes only approved fields to Mongoose and follow the error path to the JSON handler. Run `npm --prefix server test` with the test URI set. Compare the suggested failure case with observed HTTP status and response.

## 2. MongoDB schema and REST API

> Review server/models/Incident.js, server/validation.js and server/controllers/*.js read-only. Assess concurrent creation, number allocation, partial updates, literal search, pagination and zero-count stats. Choose the highest-impact concern supported by the code and give a minimal failing input and expected behavior. Do not inspect environment files.

**Independent check** — Check the proposed input against the validation functions and a fresh test database. Compare the filtered list and stats before and after the change. Confirm references are unique under simultaneous creation. Add a regression assertion if the current suite misses the issue.

## 3. React component review

> Review the React components Shell.jsx, Incidents.jsx, IncidentDialog.jsx and ui.jsx together with api.js in client/src. Check for stale search results, duplicated state, keyboard focus issues and accidental deletion. Give a short sequence of user actions for any reproducible issue and recommend the smallest fix. Do not inspect environment files or edit files.

**Independent check** — Enter two searches in quick succession and verify that only the last query controls the list. Use the keyboard to open a ticket, cancel deletion, close the dialog and return to the list. Repeat at 375 pixels. Run `npm --prefix client run test:browser`.

## 4. Debugging and error handling

> Review CloudTrack's error handling read-only. Trace GET /api/incidents?search=%00test through server/validation.js and server/middleware/errors.js. Check that it returns HTTP 400 without a database query. Then inspect client/src/IncidentDialog.jsx and api.js for how a failed PATCH affects form values and retry. Identify any remaining reproducible issue and propose a minimal fix with expected HTTP and UI behavior. Do not access environment files or change code.

**Independent check** — With the API running, run `curl.exe -i "http://127.0.0.1:5000/api/incidents?search=%00test"` and confirm the 400 response. Run the browser suite and inspect the failed-save test. The null-character fix and retry test already exist in this checkout. Attribute only new feedback to Code0.

## 5. Test case generation and code quality

> Compare server/test/api.test.js and client/test/browser.mjs with the seven documented endpoints. Propose a runnable node:test case for one meaningful coverage gap, using this repository's existing helpers and isolated database. Explain the failure it should detect. Review the proposed assertion for timing dependence and suggest one code-quality improvement if justified. Return the test as text only. Do not read environment files or modify the repository.

**Independent check** — Search both test files for equivalent coverage. If the gap is real, reproduce it and add a focused test. Run the affected suite before and after any implementation change. Document the observed result even if no code change is needed.

## Activity log

Replace each pending row with evidence from an actual session. Include the date, Code0 suggestion, independent command or observation, and whether the suggestion was accepted, modified or rejected with a reason. Summarize completed activities in the README.

| Review | Date and evidence | Code0 contribution | Independent verification | Outcome |
| --- | --- | --- | --- | --- |
| Architecture | Pending | — | — | — |
| Schema and API | Pending | — | — | — |
| React | Pending | — | — | — |
| Debugging and error handling | Pending | — | — | — |
| Test generation and quality | Pending | — | — | — |
