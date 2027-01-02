# Changelog
* 3.6.0
	* Choose, add, and remove world clock locations from options
	* Pick each world clock timezone from a dropdown
	* Search world clock timezones by city, country, or abbreviation such as EST
	* Warn when leaving options with unsaved changes
	* Reset world clock locations to the original timezones
	* Fill the Jira site and project from any pasted Jira page or ticket link
	* Show the current quarter, dates, and days left in the fiscal quarter display
* 3.5.0
	* Use one ticket parser for the popup and the address bar
	* Open a typed project key on the site configured for that project
	* Keep the site URL with each recent ticket
	* Open options on first install, and ask for setup before opening a ticket
	* Accept a pasted ticket URL when saving a site and project
	* Show an error instead of cutting a project key short when it contains an underscore
	* If an earlier version saved a shortened project key, turn on the underscore setting and enter the full project key again
	* Show a one-time review link after 25 ticket opens
* 3.4.1
	* Treat an en dash in a ticket key as a regular hyphen
	* Fix Sydney clock label
* 3.4.0
	* Support up to 5 JIRA configurations
	* Cycle the toolbar toggle through every configured project
	* Add and remove extra JIRA configurations from options
* 3.3.1
	* Add opera support
* 3.3.0
	* Add work hours feature
	* Add options scrollbar arrow
	* Fix readme
	* Reduce build size
* 3.2.1
	* Add options link display
	* Add project button customization
* 3.2.0
	* Add underscore support for projects
	* Revamp options styling
* 3.1.3
	* Fix a few undefined states, cleanup
* 3.1.2
	* Prevent bad toggle state
* 3.1.1
	* Minor fix for undefined button click
* 3.1.0
	* Add in secondary jira projects feature
	* Add in less strict filtering for projects with numbers like R2D2
	* We still don't support projects with underscore
	* Move UTC to a better spot
* 3.0.9
	* Remove tabs permission again.
	* Update timezone locations. Remove Arizona and London, replace with Sydney Australia and Los Angeles
* 3.0.8
    * Fix default project to support numbers in options
    * Add Enable History Display preference to show/hide
* 3.0.7
    * Update world clock for the inevitable DST. Use timezones instead of arbitrary offsets
* 3.0.6
	* Add Q to display
    * Add fun feature with ranks on usage
    * Add missing i18n translations
    * Minor options cleanup
* 3.0.5
	* Add simple show me what quarter of the year I'm in option
* 3.0.4
	* Refactor back to deduped code. Need an open request for fixing the pipeline
	* Minor modifications to clock. Disable persistent seconds update (was too slow imo)
	* Remove seconds indicator
* 3.0.3
	* Hotfix permission back. Need it to open toolbar with shortcut
* 3.0.2
	* Remove unnecessary tabs permission
	* Add World Clock option
	* Fix testing, minor refactor
* 3.0.1
	* Refactor and add back in omnibox support using new keyword - 'ojira', short for openjira and avoid conflict with simple search of jira in toolbar
	* Disable tests due to import/export issue, avoid duping code
* 3.0.0
	* Upgrade to manifest v3
	* Remove travis and codecov
	* Move from qunit to jasmine and update unit tests
	* Remove jquery implementation of i18n
	* Remove favorites feature
	* Disable omnibox support (unable to get it to work in v3 yet)
	* Add keyboard support for history navigation
	* Add chrome i18n
	* Add Japanese, Korean and Chinese language support (all google translated, apologies if errors. Feel free to submit a PR for bad language translations)
	* Simplify, update and remove cruft
* 2.0
	* Add top 5 favorites feature
* 1.1
	* Add localization for English, Spanish, French, German and Russian
* 1.0
	* Full release of Chrome Extension.
		* Default Project
		* Selectable History
		* Omnibox support
		* Keyboard shortcut support
		* Cleaner look
* 0.2
	* Beta release
		* Core functionality testing