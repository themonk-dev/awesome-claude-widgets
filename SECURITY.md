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
  must be plain host names, and a widget that reads a connector or your location may only list
  hosts in `scripts/reviewed-hosts.json`. Renders can't hold scripts, event handlers or outside
  links, and screenshots must be real PNG or JPEG files under 1 MB.
