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
- **Widgets:** run on the iPhone with only the hosts listed in their `widget.json`. Sample data is
  made up.
