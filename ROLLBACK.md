# Release and rollback

## Normal release
1. Change on a branch, raise the cache number in `sw.js` and `?v=` in `index.html`, open a pull request.
2. CI must be green. Merge.
3. Vercel deploys the site. If `apps-script/` changed, "Deploy Apps Script" updates the same deployment.

The site and the script deploy at the same time, so keep the script able to serve the previous site.

## Check the credential without changing anything
Actions > Deploy Apps Script > Run workflow, branch `main`, keep "Only check" ticked.

## Roll back the site
Revert the pull request on GitHub, and in the same revert raise the cache number above the current one.

## Roll back Apps Script (fastest)
Apps Script editor > Deploy > Manage deployments > pencil > Version: pick the previous one > Deploy.
Version 17 is the last one made by hand. Then revert the commit in git, so the next deploy does not bring it back.

## If "Deploy Apps Script" stops
- Different account: run `clasp login` as the account the web app runs as, and replace the `CLASPRC_JSON` secret.
- Matches no version in git: someone edited in the editor. Copy that code into `apps-script/` first.
- To switch auto deploy off: delete the `CLASPRC_JSON` secret.

Apps Script keeps at most 200 versions per project; delete old unused ones when it gets close.
