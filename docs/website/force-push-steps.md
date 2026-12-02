# Replace clipr main with the cleaned history (run these yourself)

The rewritten main has the same files as the current one (tree hash 45350f1f05049ef08605c08fa979e168faf99b6b before and after) with every Claude co-author and session-link line removed. The old main is saved in clipr-main-before-rewrite.bundle.

```
cd path/to/your/clipr        # your existing clone
git checkout main && git pull
git fetch ~/Downloads/clipr-main-rewritten.bundle main:cleaned
git diff main cleaned --stat          # must print nothing (same files)
git push --force-with-lease origin cleaned:main
git push origin --delete claude/project-thread-0bi0tk
```

If branch protection blocks the force-push, allow force pushes to main in Settings > Branches for the push, then switch it back. GitHub's Contributors list can take a few hours to refresh.
