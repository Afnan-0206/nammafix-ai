# NammaFix · Bengaluru meetup

**Opening line** — “If I report a pothole today, who gets to decide whether it’s actually fixed?”

## Before the talk

Open [the local demo](http://127.0.0.1:4178). If it is stopped, double-click **Start NammaFix.cmd** in this project or run `npm run demo`. Wait for “Local demo ready” and keep the server running. This machine has the packages and MongoDB binary cached. A new computer needs both dependency installs from the README and internet access on first launch.

Use the role selector at the top right in one browser window. Switching from a report follows its ID across roles. Select **Show all reports** to return to the full staff queue. Start signed out or as Citizen. The local demo database resets when the process restarts. Sample uploads can remain in the computer's temporary folder. Use fictional details and the bundled pictures. The demo role selector is only served by the separate local launcher.

## Three-minute walkthrough

1. **Citizen** — Select **Report an issue** from Home. Choose **Use a sample report and photo**. Review the suggested department, priority and target, then submit. Point out the unique reference.
2. **Admin** — Switch roles, find **Pothole at the school gate**, click **Verify**, then select Ravi Shah. Wait for **Assigned**.
3. **Officer** — Switch roles, find the same title, then **Move to In Progress**. Choose **Use a sample repair note and inspection photo**. Submit the evidence.
4. **Citizen** — Switch back. The same report opens automatically. Slide between the illustrative photos, show the history and choose **Confirm repair**. If you have extra time, demonstrate **Still unresolved?** before confirming. Reopening requires an explanation and another officer repair cycle.

**Closing line** — “The officer supplies evidence. The resident gets the final say.”

## Engineering Q&A

- React, Express, MongoDB and separate role permissions. The demo uses the same complaint endpoints with an isolated local database.
- Routing uses explicit categories and weighted keywords. The photo is evidence. There is no computer vision or language model. Resolution targets are illustrative.
- Duplicate suggestions use recent active reports, category and text overlap. With GPS they also use a 1 km search radius. Suggestions never silently merge two reports.
- The public list contains titles and areas. Keep identifying information out. This prototype has no municipal integration.
- A useful Codex example is the water leak on Old Airport Road. Previously the word “road” overrode the chosen category. There is now a regression test for both selected and automatic routing.

## Repeat the checks

Run `npm test` and `npm run build`. Run `npm run demo --prefix server -- --check` to exercise the browser walkthrough twice in an isolated database on port 4189. The checks use Python Playwright, Pillow and Chrome. They leave the presentation session alone.
