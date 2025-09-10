# Git & Developer Workflow

We use Graphite, a Git-based SaaS tool, to organize our PR and code history.
Graphite lets you work in _Stacks_ — the preferred way to review code at companies like Meta and Google.

**A stack** is a series of PRs that are immediately built on top of one another.

For example, say starting from Main, we have three commits: Main -> A -> B -> C

The A-B-C chain would then be pushed for review as a stack, cohesively keeping the context together for the reviewer, without fatiguing them with one giant PR.

## How to use Graphite

We use the `gt` CLI tool to call Graphite commands. Under the hood, `gt` commands are abstractions built on top of native `git` commands.

Here is a convenient cheatsheet:

| Command                                               | Alias                        | Description                                                                                                                                                                      |
| ----------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gt log short`                                        | `gt ls`                      | List Graphite-tracked stacks and branches in your repository in a minimized format                                                                                               |
| `gt create --all --message <COMMIT_MESSAGE>`          | `gt c -am <COMMIT_MESSAGE>`  | Create changes, stage the changes, create a new branch and commit the changes to the new branch all at once                                                                      |
| `gt submit --stack`                                   | `gt ss`                      | Submit your changes across all PRs on a stack                                                                                                                                    |
| `gt submit --stack --update-only`                     | `gt ss -u`                   | Update all PRs for branches in your stack that already have PRs, but do not create new ones                                                                                      |
| `gt modify`                                           | `gt m -a`                    | Update an existing branch with all new changes by amending the existing commit on that branch                                                                                    |
| `gt modify --all --commit --message <COMMIT_MESSAGE>` | `gt m -cam <COMMIT_MESSAGE>` | Update an existing branch with all new changes by creating an entirely new commit on that branch                                                                                 |
| `gt undo`                                             | `gt undo`                    | Undo the most recent Graphite mutations                                                                                                                                          |
| `gt sync --force`                                     | `gt sync -f`                 | Pull your trunk branch, automatically clean up any branches corresponding to merged PRs, and restack any branches that do not conflict                                           |
| `gt up`, `gt down`                                    | `gt u`, `gt d`               | Quickly move up and down a stack of branches. By default, it takes a step argument of 1, but can add a step value (for example, `gt up 2`) to skip a certain number of branches. |
| `gt top`, `gt bottom`                                 | `gt t`, `gt b`               | Quickly move all the way down (b) or all the way up (t) a stack                                                                                                                  |

## Common workflows

### Working on a single, small feature

When the change is small enough that a single PR would suffice:

1. `gt checkout main && gt sync` - Get latest changes from remote
2. Make your code changes
3. `gt c -am "Descriptive message"` - Equivalent of `git checkout` + `git add` + `git commit` all in one
4. `gt submit` - Submit Draft PR for review
5. (Optionally) If a reviewer asks for changes, make the changes. Then run `gt m -a`, which amends the commit.
6. `gt submit` Again when you're ready.

### Working on a larger feature

When working with larger features, you should divide the changes into sensible diffs and submit the entire stack for review.

Each PR should be self-contained and independently reviewable from other code. **And as a general rule of thumb, each stack should take approximately 10 minutes or less to review**.
If your PR is very large, split it up (e.g. Split a 30-minute long PR into 3 different small PRs, and submit the stack).

**Code Workflow**
The first 3 steps are the same as above.

4. Now, on top of your previous commit/PR (remember, 1 commit = 1 PR), make additional changes
5. Run `gt c -am "Descriptive message"` to create a second commit
6. Run `gt ss` (shorthand for submit stack) to submit all commits in the stack

**Addressing a reviewer's feedback**

You will often get change requests on your code. In this case:

1. Checkout the specific commit with `gt checkout foo` or navigate with commands like `gt up` or `gt down` to interactively move up and down the stack.
2. Make the fix, then run `gt modify -a`. This command a) Stages all changes, b) commits with --amend, c) restacks all upstack commits to automatically rebase on top of this newer version
