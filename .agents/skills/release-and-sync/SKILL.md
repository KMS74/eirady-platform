---
name: release-and-sync
description: >-
  Prepares and publishes a Git release from dev to main, tags the release, and
  synchronizes main and dev. Use this skill whenever the user asks to cut a
  release, open a release branch, merge dev into main, tag a new version, or
  sync main and dev branches.
---

# Release and Branch Sync

Automates this repository's Git release workflow: cutting `release/vX.Y.Z` from
`dev`, merging into `main` with `--no-ff`, creating an annotated `vX.Y.Z` tag,
fast-forwarding `dev` to match `main`, and pushing all refs to `origin`.

## Prerequisites & Safety Checks

Before creating any branch or commit, inspect the repository state:

1. **Check working tree**: Run `git status -sb`.
   - If there are uncommitted changes or untracked files, **stop** and ask the
     user how to handle them before continuing.
2. **Fetch remotes**: Run `git fetch --all --prune`.
3. **Verify releasable commits**: Run `git log main..dev --oneline`.
   - If empty, inform the user that `dev` has no new commits ahead of `main`
     and stop.
4. **Verify `main` is not behind `origin/main`**: Check `git rev-list --left-right --count origin/main...main`.
   - If `main` is strictly behind `origin/main`, fast-forward `main` first.
   - If diverged, stop and ask the user before proceeding.

## Determine Release Version

1. Check the latest version tag: `git tag --sort=-v:refname` (first entry).
2. Choose the next version `vX.Y.Z`:
   - Use the exact version if the user specified one.
   - Otherwise, bump the **minor** version (e.g., `v0.11.0` -> `v0.12.0`),
     matching this repository's release cadence, unless the user explicitly
     requests a patch or major bump.
3. Draft a concise one-line summary of the commits in `main..dev` for the
   annotated tag message.

## Release Procedure

Execute these steps in order, checking that each command succeeds before moving
to the next:

1. **Cut the release branch from `dev`**:
   ```bash
   git checkout dev
   git checkout -b release/vX.Y.Z
   ```

2. **Merge the release branch into `main` (no fast-forward)**:
   ```bash
   git checkout main
   git merge --no-ff release/vX.Y.Z -m "Merge branch 'release/vX.Y.Z' into main"
   ```

3. **Create an annotated release tag on `main`**:
   ```bash
   git tag -a vX.Y.Z -m "Release vX.Y.Z: <concise summary of changes>"
   ```

4. **Synchronize `dev` with `main` via fast-forward**:
   ```bash
   git checkout dev
   git merge --ff-only main
   ```
   - If `--ff-only` fails, stop and report the divergence instead of creating
     an unexpected merge commit.

5. **Push all updated refs to `origin`**:
   ```bash
   git push -u origin release/vX.Y.Z
   git push origin main dev vX.Y.Z
   ```
   - If pushing fails with an authentication/permission error (e.g. HTTP 403),
     stop, report the exact error, confirm that the local branches and tag are
     ready, and provide the exact push commands for the user to run once their
     Git credentials are switched.

## Verification

After pushing, run:

```bash
git log --oneline --graph --decorate -n 6
git status -sb
```

Confirm all of the following before reporting completion:
- `HEAD` is back on `dev` with a clean working tree (`## dev...origin/dev`).
- `main`, `dev`, `origin/main`, `origin/dev`, and `tag: vX.Y.Z` all point to the
  exact same merge commit.
- `release/vX.Y.Z` and `origin/release/vX.Y.Z` point to the tip commit merged
  into `main`.
