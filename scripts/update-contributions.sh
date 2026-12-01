#!/usr/bin/env bash
# Refreshes data/contributions.js from GitHub's contribution calendar.
# Needs the GitHub CLI, logged in: gh auth login
set -euo pipefail
cd "$(dirname "$0")/.."
gh api graphql -F login=imthaghost -f query='
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}' --jq '.data.user.contributionsCollection.contributionCalendar
  | { total: .totalContributions,
      updated: (now | strftime("%Y-%m-%d")),
      weeks: [ .weeks[] | [ .contributionDays[] | [ .date, .contributionCount, ({NONE:0,FIRST_QUARTILE:1,SECOND_QUARTILE:2,THIRD_QUARTILE:3,FOURTH_QUARTILE:4}[.contributionLevel]) ] ] ] }' > data/contributions.json.tmp
{ printf "window.CONTRIBUTIONS = "; cat data/contributions.json.tmp; printf ";\n"; } > data/contributions.js
rm data/contributions.json.tmp
echo "data/contributions.js updated"
