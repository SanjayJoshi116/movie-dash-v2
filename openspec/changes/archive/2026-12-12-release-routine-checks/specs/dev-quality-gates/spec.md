## ADDED Requirements

### Requirement: The README's mechanical facts are checked
The unit tests SHALL fail when the README names an `npm run` script `package.json` lacks, when a version badge's number doesn't start the version `package.json` declares (`19` matches `^19.0.0`, `6.7` doesn't match `^6.8.0`), when its Node.js requirement differs from `engines.node`, or when the README, `.env.example` and the server's reads name different environment variables (apart from listed exceptions, each with a reason).

#### Scenario: Script renamed
- **WHEN** a script is renamed in `package.json` and the README still names the old one
- **THEN** the unit tests fail, naming the script

#### Scenario: New server variable
- **WHEN** the server starts reading a new environment variable that neither the README nor `.env.example` lists
- **THEN** the unit tests fail, naming the variable and where it is missing

#### Scenario: Node bump
- **WHEN** `engines.node` changes and the README's Node.js line doesn't
- **THEN** the unit tests fail

### Requirement: The release version is consistent
The unit tests SHALL fail when the newest released version in `CHANGELOG.md` differs from `package.json` `version`, when released versions don't strictly decrease down the file, or when `[Unreleased]` is not the first section.

#### Scenario: Version bumped in one place
- **WHEN** `package.json` `version` is bumped without a matching CHANGELOG entry
- **THEN** the unit tests fail, naming both versions

#### Scenario: Entries out of order
- **WHEN** a CHANGELOG entry is placed below an older version
- **THEN** the unit tests fail, naming the out-of-order versions
