## ADDED Requirements

### Requirement: The catalogue is re-checked when the tab returns
When the application's tab becomes visible again and the catalogue was last loaded more than about a minute earlier, the application SHALL re-check the catalogue in the background. The re-check SHALL NOT show a loading indicator or an error: if it fails, the last loaded data stays on screen with no message. If the server reports that the catalogue has not changed, the data on screen SHALL stay exactly as it was, with no re-sorting, re-paging or redraw. If it has changed, the new data SHALL appear under the same rules as any catalogue refresh (on-screen state preserved).

#### Scenario: File edited while the tab was hidden
- **WHEN** the user leaves the tab for several minutes, a movie is added to the catalogue file by another program, and the user returns to the tab
- **THEN** the new movie appears without a page reload, and the table keeps its sort and page

#### Scenario: Nothing changed
- **WHEN** the user returns to the tab after several minutes and the catalogue has not changed
- **THEN** no loading indicator appears and the page is not re-rendered with new data

#### Scenario: Quick tab switch
- **WHEN** the user switches away and back within a few seconds of the last load
- **THEN** no catalogue request is made

#### Scenario: Server unreachable on return
- **WHEN** the user returns to the tab after several minutes and the server is not running
- **THEN** the last loaded data stays on screen and no error hint or banner appears
