# Preview deploys

A maintainer comments `/preview` on a pull request and gets a live copy of the docs site, with
every test page, on a Zerops subdomain. `/preview stop` removes it. It is also removed when the
pull request closes, and a nightly job removes any preview older than seven days.

## How it works

1. `ci.yml` builds the site for every pull request in its `preview-site` job and uploads it as the
   `preview-site` artifact. This is the same static build the verify job tests (`VERIFY_BUILD=1`),
   so a pull request that already ran verify reuses that build from the cache.
2. `preview.yml` reacts to the comment. It ignores anyone without write access, takes the pull
   request's current commit, waits for that commit's CI run and downloads its `preview-site`
   artifact.
3. It creates a static Zerops service named `pr<number>` if there is none, deploys the files to it
   and posts the address on the pull request. New commits are not deployed until a maintainer
   comments `/preview` again.

`preview.yml` holds the Zerops token and never checks out or runs code from the pull request. It
only uploads the built files. The build itself runs in `ci.yml` with no secrets, which keeps this
safe for pull requests from forks.

## Setup

In a Zerops project that holds nothing but previews:

1. Create an access token and save it as the repository secret `ZEROPS_PREVIEW_TOKEN`.
2. Save the project's ID as the repository variable `ZEROPS_PREVIEW_PROJECT_ID`.
3. Save the project's subdomain host, for example `1df2.prg1.zerops.app`, as the repository
   variable `ZEROPS_PREVIEW_SUBDOMAIN_HOST`. A service's address is
   `https://<service>-<first part of the host>.<rest of the host>`, so `pr12` in the example above
   is served at `https://pr12-1df2.prg1.zerops.app`.

Comment-triggered workflows run from the default branch, so `/preview` works only once this
workflow is on `main`.

The nightly job also deletes the `ci-proof/pr-<number>` screenshot branches of closed pull
requests.
