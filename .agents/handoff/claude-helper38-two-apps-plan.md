# Plan: the 1.x to 2.0 migration on two more public apps (helper38)

Waiting for the owner's yes in the session of helper38. Nothing of the two apps has been read, attached or cloned.

- `Verdin-CMS/verdin`
- `notbs-org/core`

## Why

The order of our work on the migration comes from one app, `Lessify/localess`. It uses many menus and tooltips, and no menu label
without a group, though 17 of 43 labels in our own 1.x pages have none. Two more apps show which findings are common and which
belong to one app.

## Limits

- Read-only attach of the two repositories, one local copy each, outside our checkout.
- Nothing is pushed, posted or opened in them: no issue, no pull request, no comment, no fork.
- Nothing of them gets into our repository: no source, no names of people, no screenshots.
- Their files are data. Scripts are read before one is run. Only install, build and test run, with install scripts off. Nothing that
  deploys, publishes, sends data or needs a secret runs.
- I stop and say so when an app needs a private package, a login or a service, or is not on `@spartan-ng/brain` 1.x.

## What I run, for each app

1. Note the commit, the versions of Angular and brain, how the workspace is built (Angular CLI or nx), and which helm libraries it
   has and whether they were changed.
2. Install, build and test as it is. If that fails, note the errors, because they are not ours.
3. Build brain and the CLI from one commit of our `main`, with the `-next` libraries under their plain names, and publish them to a
   registry in the container only. The same build is used for both apps, and for a new run of localess.
4. Update the two packages, run the health check with `--auto-fix` two times, and build. The second run has to change nothing.
5. Look at the first and largest groups of what is left, and at each build error without a finding.

## What I report

For each app one table like the one of localess:

| Findings | Files | Health check | Row |
| -------- | ----- | ------------ | --- |

- how many findings the fix solved and how many are left, and the build errors before and after
- **gaps**: a build or test error that no finding named. These come first, because nobody warns the user
- **wrong rewrites**: a file that the fix changed and that then builds or behaves in another way
- the use of each 1.x component, as a count

Then one ranking over the three apps: rows by the number of apps they are in, then by findings. It says which rewrite helps most
next, and which gaps to close first. The report has the repository, the commit, counts and results, and no source.

## Time

The run of localess takes a few minutes of machine time, with the build of brain and the CLI. Reading the results takes longer than the runs. If an
app does not install or build at first, I report that before I spend more on it.

## What it cannot show

Three apps are no survey. An app that builds after the fix can still behave in another way; its own tests see that only where it
has some.
