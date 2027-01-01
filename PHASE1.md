# Phase 1: test, cutover, rollback

## Before cutover
- Compare the `add` block of the live Code.gs with apps-script/Code.gs. Three live lines differ from the old repo copy.
- Test on the Sheet "TEST DailyTaskHub Phase 1": paste apps-script/Code.gs into a script **bound to that copy**
  (Extensions > Apps Script). Never run it from a standalone project: it would open the real Sheet.

## Cutover (needs your "go"; pick a quiet time, everyone is logged out)
1. Fresh backup of the Sheet.
2. Paste Code.gs. Project Settings > Script Properties: add ADMIN_NEW_PASSWORD. Run setupAdmin.
3. Deploy > Manage deployments > edit the existing one > New version (the /exec URL stays the same).
4. Merge the branch; Vercel deploys the site.
5. Log in as Admin > Links > Generate new PINs > copy the list > Save. No employee can log in before this.
6. Run removePlaintextCodes.
7. Delete the "index (25/26/27).html" and backup HTML files (only after your "yes").

## Rollback
- Script: edit the deployment and select Version 15. Site: Vercel > Deployments > previous one > Rollback.
- If removePlaintextCodes already ran, copy the Users and Employees tabs back from the backup.
- Rollback reopens the security hole.

## Tests
`node --test test/security.test.js`

## Data change: New Learning
Daily_Tasks gets column H `learning` (added on first read when H1 is empty). Take a fresh Sheet backup before cutover and check column H is empty. Rolling back the script leaves column H in place.
