## ADDED Requirements

### Requirement: Site navigation is a list of links
The desktop sidebar's section navigation SHALL be a list of links inside the main navigation landmark, not an ARIA menu: no element in it SHALL have the `menu` or `menuitem` role. The link for the section being shown SHALL be marked as the current page and visibly highlighted. When the sidebar is collapsed, each link SHALL keep its section name as its accessible name and SHALL show that name in a tooltip on hover and on keyboard focus.

#### Scenario: Navigation roles
- **WHEN** the app is shown on a desktop-width window
- **THEN** the main navigation contains a list with Dashboard, Movies and Stats links, and no menu or menuitem roles

#### Scenario: Current section
- **WHEN** the user is on `/stats`
- **THEN** the Stats link is marked as the current page and highlighted, and the other two are not

#### Scenario: Collapsed sidebar names
- **WHEN** the sidebar is collapsed and the user tabs to the Movies link
- **THEN** the link's accessible name is "Movies" and a tooltip shows "Movies"

#### Scenario: Keyboard navigation
- **WHEN** focus is on the Dashboard link and the user presses Tab
- **THEN** focus moves to the Movies link, and Enter navigates to the Movies page
