# LancerLogin Carpool plugin

Carpool is an optional staff workspace for planning rides to and from an event: participants, drivers and seats for each direction, ride groups, a map of pickup locations and a shareable schedule. It works with or without Attendance and Outreach.

This repository is a LancerLogin module plugin (module ID `carpool`). LancerLogin composes it into an installation's own build at an exact commit. See LancerLogin's `docs/MODULE-PLUGINS.md` for how plugins are selected, composed, updated and removed.

## Selecting the plugin

Carpool is opt-in. An installation includes it only by listing it in the `lancerlogin.modules.json` file of its private deployment repository.

```json
{
  "format": 1,
  "modules": [
    { "id": "carpool", "source": "https://github.com/isriah/lancerlogin-carpool.git", "commit": "<full 40-character commit SHA>" }
  ]
}
```

- Pins are always full commit SHAs. Tags and branches are refused. Choose a release, then pin the commit it points to.
- From a LancerLogin Core checkout, `npm run plugins:resolve -- --selection path/to/lancerlogin.modules.json --track stable --module carpool` writes the commit of the newest stable release into the selection. Use `--track beta` for the beta track.
- This repository is public, so the deployment repository needs no token to fetch this plugin. `LANCERLOGIN_PLUGIN_TOKEN` only matters for private plugins.

## Compatibility

| Plugin | LancerLogin Core | Module contract |
| --- | --- | --- |
| 1.0.x | `>=2.0.0-beta.11 <3.0.0` (Modular 2.0.0-beta.11 and later 2.x releases) | 1 |
| 1.1.x | `>=2.0.0-beta.11 <3.0.0` (as 1.0.x; finding a member by a former ID needs Core 2.1.0-beta.24, the first Core with module SDK 1.19.0) | 1 |
| 1.2.x | `>=2.1.0-beta.23 <3.0.0` (Modular 2.1.0-beta.23 and later 2.x releases; the plugin now carries tests that an older Core refuses to compose, so a 2.0.x installation stays on 1.1.x) | 1 |

The supported Core range is the `lancerlogin.core` field in `package.json`. Composition refuses this plugin for a Core outside that range, before an installation build or web update starts. React, Leaflet and `@lancerlogin/module-sdk` are peer dependencies provided by Core.

## Release tracks

Releases follow the same rules as LancerLogin itself. The highest version wins, never the most recent publication.

| Track | Tags | Offered to | Use for |
| --- | --- | --- | --- |
| Stable | `vX.Y.Z` | Stable and Beta | Production installations |
| Beta | `vX.Y.Z-beta.N`, GitHub prerelease | Beta | Installations that opted in to early releases |

- `1.1.0-beta.10` follows `1.1.0-beta.9`, and `1.1.0` follows every `1.1.0-beta.N`.
- Published releases are immutable. A tag is never moved or reused, and a published release is never replaced.

Patch notes for each stable and beta release are in [docs/releases](docs/releases/README.md); [CHANGELOG.md](CHANGELOG.md) summarizes every release.

## Continuous integration

**Verify** (`.github/workflows/ci.yml`) runs on every push to `main`, every pull request and on demand. It checks out the LancerLogin Core commit pinned in `.github/plugin-release.json` from the public [isriah/LancerLogin](https://github.com/isriah/LancerLogin) repository (currently Modular `v2.1.0-beta.24`, pinned by its full commit SHA; the tag is recorded beside it for people), composes this plugin commit into it and runs Core's acceptance module gate for `carpool` (`npm run verify:module -- acceptance carpool`): the plugin's Core-side tests, browser specs, typechecks and builds. Plugin tests cannot skip in CI.

Verify also runs a second, non-blocking entry, **verify against Core main**: the same checks with this commit composed into the `main` branch of that Core repository. It shows a change in Core that breaks this plugin before the pin moves. Core main can change without this plugin changing, so a failure there doesn't block pull requests or releases (they require the pinned `verify` job), but it is a warning to act on: fix the plugin, or report the Core change.

No repository secrets are needed. Core and every plugin it composes are public; `scripts/verify-with-core.mjs` clones the other plugins Core pins anonymously. Two optional secrets are used only when set, for a Core pin that is ever private again: `LANCERLOGIN_CORE_TOKEN` (Contents: read on that Core repository) and `LANCERLOGIN_PLUGIN_TOKEN` (read access to private plugin repositories that Core composes).

The Core-side tests for this plugin live here under `core-tests/`, at the paths they have in Core (`core-tests/tests-ts/carpool/...`, `core-tests/tests-browser/carpool-*.spec.ts`, `core-tests/module-tests/carpool.json`), so they change in the same commit as the behaviour they test. Before the gate runs, `scripts/verify-with-core.mjs` copies them over the Core checkout, replacing Core's own copies, and puts Core's files back afterwards; Core v2.1.0-beta.23 and later also do this themselves whenever they compose this plugin, and no longer check the imports of files under `core-tests/`, so these tests may import `@lancerlogin-test/carpool` and `@playwright/test` from Core's own packages. Helpers and fixtures that Core's own tests also import stay in Core and are imported by relative path: `tests-browser/carpool-fixtures.ts`, `tests-ts/fixtures/carpool-plugin.ts` and the first-party Carpool backup and catalog fixtures.

To test against a newer Core release, update `core.commit` (the full commit SHA of the release tag) and `core.tag` in `.github/plugin-release.json` in its own pull request.

Run the same gate locally from a clean commit with a Core checkout beside it: `git clone https://github.com/isriah/LancerLogin.git ../LancerLogin`, `git -C ../LancerLogin checkout <core.commit>`, `npm ci` in that checkout, then `npm run verify:core -- ../LancerLogin` (add `--mode fast` for the logic tests only). The plugin's own tests run with `npm ci` and then `npm test`; neither needs Core. `tests/module.test.ts` mirrors the Core tests of this plugin's own code (planning, routes, CSV import, location lookup, settings, sharing, rebuilds and backup validation) on the schema Core's adopted Carpool migrations produce, dumped into `tests/fixtures/core-carpool-schema.sql`, with `tests/helpers` standing in for the module SDK and Core's credential service. `tests/d1.test.ts` runs Carpool's stale-revision guards and location-lookup lease on Miniflare's real D1; Miniflare is the repository's only dependency, a development one at the version Core uses, and is never part of the plugin. `.npmrc` sets `legacy-peer-deps` because Core provides the peer dependencies when it composes the plugin, so npm never installs them here. For writing plugins, see `docs/PLUGIN-AUTHORING.md` in isriah/LancerLogin (available from the next Modular release).

## Releasing

1. On `main`, set `package.json` `version`, add `docs/releases/vX.Y.Z.md` (title `# LancerLogin Carpool plugin vX.Y.Z`, a short summary, then **Bugs fixed**, **Features added** and **Features removed**, writing `None.` for an empty section) and a `## [X.Y.Z] - YYYY-MM-DD` entry in `CHANGELOG.md`. Commit them as `Release vX.Y.Z`.
2. Wait for **Verify** to pass for that exact commit on `main`.
3. Tag the commit and push the tag: `git tag vX.Y.Z <commit>` and `git push origin vX.Y.Z`.
4. **Release plugin** (`.github/workflows/release.yml`) checks the version, notes, changelog and release commit, requires the successful Verify run for that exact commit, and prepares a draft release with the patch notes.
5. Publish from a checkout of this repository with your GitHub CLI login: `node scripts/plugin-release.mjs publish vX.Y.Z` to check, then `node scripts/plugin-release.mjs publish vX.Y.Z --publish`. Publication requires immutable releases to be enabled, rechecks the tag, commit, Verify run and notes, publishes beta releases as prereleases, and makes a stable release Latest only when it is higher than the current Latest.
6. Installations adopt the release by updating their pin, for example with `npm run plugins:resolve`.

## License

Apache-2.0. See [LICENSE](LICENSE).
