# Open JIRA Ticket Extension
[![Code Climate](https://codeclimate.com/github/jjwong/open_jira_ticket_toolbar/badges/gpa.svg)](https://codeclimate.com/github/jjwong/open_jira_ticket_toolbar)
[![Issue Count](https://codeclimate.com/github/jjwong/open_jira_ticket_toolbar/badges/issue_count.svg)](https://codeclimate.com/github/jjwong/open_jira_ticket_toolbar)

# Download Extension
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Open%20JIRA%20Ticket-blue?logo=google-chrome&logoColor=white)](https://chrome.google.com/webstore/detail/open-jira-ticket/blblhnpjhhjdbgbcgmmldohpalmbedci?hl=en-US)

[![Open Jira Ticket @Edge Store](https://get.microsoft.com/images/en-us%20dark.svg "Open Jira Ticket @Edge Store")](https://microsoftedge.microsoft.com/addons/detail/open-jira-ticket/mcgalgcbedknfbohhhnngnbofngoifkm)

# Description
Type a ticket number and open it on the right Jira site. Set your site and default project once, then a number is enough.

* Forgiving input: `4312`, `OPS-88`, `ops88`, and `ops 88` all work
* Up to 5 projects or Jira sites. A full key opens on the site for that project
* Address bar: type `ojira`, press space, enter a ticket. Normal searches are left alone
* Recent tickets: the last 10, one click away
* One permission: storage, for settings and recent tickets

Works with Cloud, Server, and Data Center. No login or API token.

## Optional extras
* World clock, with work hours
* Fiscal quarter calendar

# Testing
Run the Jasmine specs from the command line:

```bash
npm test
```

You can view the coverage summary in the command line when you run `npm run coverage`.
For more information, you can view the the full report under the `coverage/Chrome Headless (version **)/loc-report` directory and search for `index.html`.

All pushes to the master branch will sync the coverage data to code climate.

# Changelog
See [CHANGELOG.md](CHANGELOG.md)

# Donate
[![Buy Me a Coffee at ko-fi.com](https://storage.ko-fi.com/cdn/kofi1.png?v=3 "Buy Me a Coffee at ko-fi.com")](https://ko-fi.com/A0A3H3GR7)