# Security

## Reporting a problem

Report security issues privately through
[GitHub's private vulnerability reporting](https://github.com/themonk-dev/awesome-claude-widgets/security/advisories/new),
not in a public issue. You'll get a reply within a week.

## How this repo is protected

- **Actions:** every action is pinned to a full commit SHA. The workflow token is read-only, checkout
  keeps no credentials, and CI uses no secrets or caches. No `pull_request_target` or `workflow_run`
  triggers. zizmor and actionlint check the workflows on every push.
- **Dependencies:** dev tools only, at exact versions with a committed lockfile. pnpm refuses
  packages published less than 14 days ago, blocks install scripts, rejects dependencies from git
  or URLs, and fails if a package's trust level drops. Dependabot waits the same 14 days.
- **Publishing:** the skill and every install read `main` directly, so a merge reaches users at
  once. Review widget pull requests with that in mind.
- **Widgets:** run on the iPhone with only the hosts listed in their `widget.json`. Sample data is
  made up. `pnpm check` runs each widget in its own Node process that can only read the repo. Hosts
  must be plain host names. A widget that reads private data (a connector, your location, or a
  scheduled task's data) may only list hosts in `scripts/reviewed-hosts.json`, and may only fetch
  from its `fetch` list; `link` hosts are only opened from a tap. Widget code can't print to the
  check's output, and host rules it breaks fail the check even if the widget catches the error.
  Screenshots must be real PNG or JPEG files under 1 MB.
- **Scheduled tasks:** a feed widget's `task.txt` runs with access to the person's apps. It is
  reviewed by hand, and the skill shows it to the person in full before setting it up.
