# A plugin blocked by a GitHub SSH failure

A blocked reason containing `Permission denied (publickey)` or `git@github.com` is an SSH auth
failure, not a managed-settings block. A marketplace add already prefers the plugin's own HTTPS
URL, so something downstream fell back to SSH: the `install` step itself, or a marketplace
source this repository did not define with a `github` source. The machine has no usable GitHub
SSH key.

Tell the user, in order:

1. Add an SSH key to GitHub — <https://docs.github.com/authentication/connecting-to-github-with-ssh>.
2. Or make git rewrite every SSH GitHub URL to HTTPS for this machine's subprocess clones:
   `git config --global url."https://github.com/".insteadOf git@github.com:`.
3. If failures persist, install and authenticate the GitHub CLI (<https://cli.github.com>) —
   `gh auth login` — which git and `claude` can use as a credential helper for HTTPS clones.

Then re-run `/workflows:setup` to retry the blocked plugin.
