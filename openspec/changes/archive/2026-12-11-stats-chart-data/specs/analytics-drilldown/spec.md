## ADDED Requirements

### Requirement: Chart data can be downloaded
Every chart card on the Stats page SHALL offer a download of the chart's figures as a CSV file named after the chart, with the same rows and columns as its data table. Values SHALL be raw numbers (not shortened or currency-formatted), text cells SHALL be guarded against spreadsheet formulas like the Movies export, and the file SHALL start with a UTF-8 byte order mark.

#### Scenario: Downloading a chart's data
- **WHEN** the user activates "Download data as CSV" on "Movies by Language"
- **THEN** a file `movies-by-language.csv` downloads with a header row and one row per language with its count

#### Scenario: Money values
- **WHEN** the user downloads the data of a revenue chart
- **THEN** revenue cells hold whole dollar amounts, not "$1.2B"

### Requirement: Chart image export names the chart and its scope
A chart exported as an image from the Stats page SHALL show the chart's title and the Stats scope (the release year span, any other scope filter, and the number of movies) above the chart, on the theme's solid background.

#### Scenario: Scoped export
- **WHEN** Stats is narrowed to 1990–1999 with 312 movies and the user downloads "Movies by Language" as PNG
- **THEN** the image shows "Movies by Language" and "1990–1999 · 312 movies" above the chart

#### Scenario: Unscoped export
- **WHEN** Stats is not scoped
- **THEN** the image shows the title and the full year span with the catalogue's movie count
