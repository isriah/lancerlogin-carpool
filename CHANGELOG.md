# Changelog

All notable changes to the LancerLogin Carpool plugin. Versions follow LancerLogin's release rules: stable `X.Y.Z`, beta `X.Y.Z-beta.N`. Full patch notes for each release are in [docs/releases](docs/releases/README.md).

## [1.2.1] - 2026-12-27

No visible changes. The LancerLogin-side tests the plugin carries now also accept Core 2.1.0-beta.26, which has a newer backup format. Works with the same Core releases as 1.2.0; no migration. [Release notes](docs/releases/v1.2.1.md).

## [1.2.0] - 2026-12-21

No changes to Carpool itself. The plugin now carries the rest of the tests LancerLogin runs against it. It needs LancerLogin Core 2.1.0-beta.23 or later (`>=2.1.0-beta.23 <3.0.0`), the first Core that can build a plugin carrying those tests; an installation on LancerLogin 2.0.x stays on v1.1.0. See [v1.2.0](docs/releases/v1.2.0.md).

## [1.1.0] - 2026-12-21

After an Admin changes a member's ID in LancerLogin, a CSV import or plan restore that still names the member by the old ID links to that member, on Core 2.1.0-beta.24 or later (module SDK 1.19.0). A member who holds an ID now always wins, and an inactive member is never linked. Supports LancerLogin Core `>=2.0.0-beta.11 <3.0.0`, as before, and matches only current IDs on an older Core. See [v1.1.0](docs/releases/v1.1.0.md).

## [1.0.2] - 2026-12-20

No changes to Carpool itself. The plugin now carries some of the tests LancerLogin runs against it, so they change together with the behaviour they test, and it is verified against LancerLogin Core v2.1.0-beta.23. Supports LancerLogin Core `>=2.0.0-beta.11 <3.0.0`, as before. See [v1.0.2](docs/releases/v1.0.2.md).

## [1.0.1] - 2026-11-02

No changes to Carpool itself. The plugin is now verified against the public LancerLogin Core repository, and the README describes it as public. Supports LancerLogin Core `>=2.0.0-beta.11 <3.0.0`. See [v1.0.1](docs/releases/v1.0.1.md).

## [1.0.0] - 2026-10-26

This first standalone release packages Carpool as a LancerLogin module plugin. Supports LancerLogin Core `>=2.0.0-beta.11 <3.0.0`. See [v1.0.0](docs/releases/v1.0.0.md).
