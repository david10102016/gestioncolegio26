Firebase Support request - Hosting shows 404 despite release

Project ID: gestioncolegio-325df
Project Number: 496490044930
Contact: (add your email)

Problem summary:
- After deploying files to Firebase Hosting the site returns the Firebase "Site Not Found" page (HTTP 404) for both the live site and test channels.
- Multiple deploys completed successfully according to the CLI (`release complete`) and versions are FINALIZED, but HTTP GET requests to the hosting domains return the generic 404.

What I tried:
- `firebase deploy --only hosting --project gestioncolegio-325df --debug` (deploy from repo root where `index.html` is present). CLI shows uploading files and `release complete`.
- Created `public-test/index.html` and deployed with `--config firebase-test.json`. CLI shows version finalized and release complete.
- Created a new hosting site `gestioncolegio-325df-alt` and deployed; release complete.
- Deployed to a preview channel `test-channel`; release complete.
- Confirmed via CLI that versions and releases exist (version names and timestamps included in logs).
- `curl -I` to the live URL and preview channel return HTTP/1.1 404 and the "Site Not Found" HTML page.

Logs & artifacts:
- Attach the `firebase deploy --debug` terminal output (I can supply a file). Example versions created:
  - projects/496490044930/sites/gestioncolegio-325df/versions/650481c1850423e9 (live)
  - projects/496490044930/sites/gestioncolegio-325df-alt/versions/4c24f7555f70be90 (alt)
  - Channel test -> https://gestioncolegio-325df--test-channel-1vc1hsm8.web.app (release created)
- `curl` output: returns HTTP/1.1 404 with Firebase "Site Not Found" HTML body.

Requested action:
- Please check the Hosting delivery stack for project `gestioncolegio-325df` and confirm why finalized releases are not being served publicly; verify CDN/routing configuration and whether the releases are active in the live channel.
- If there is a project/account-level restriction (billing suspension, org policy, domain block) please indicate which and how to resolve it.

I can provide full `firebase deploy --debug` logs and authorize you to run additional checks via CLI if needed.

Thank you.