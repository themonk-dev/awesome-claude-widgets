# Awesome Claude Widgets

Base components for building Home Screen and Lock Screen widgets in the Claude app on iPhone and
iPad, and ready-made widgets built from them.

- **Base components:** [`design-system/`](design-system/) holds the parts (hero numbers, rings,
  columns, buttons) and the theme tokens (8 accents, type sizes, colours). [`components.json`](design-system/components.json) lists them for agents.
- **Widgets:** finished examples in [`widgets/`](widgets/), each made from those parts. See the
  [gallery](https://themonk-dev.github.io/awesome-claude-widgets/gallery/).

With the skill added, Claude uses a ready-made widget when one fits, and builds a new one from the
same parts when none does.

## Add a widget

First add the awesome-widgets skill, once. In the Claude app on your iPhone or iPad, send:

```
Add this skill: https://raw.githubusercontent.com/themonk-dev/awesome-claude-widgets/main/skills/awesome-widgets/SKILL.md
```

Skills need code execution, so turn on **Code execution and file creation** in **Settings** >
**Capabilities** if it's off.

<!-- Screenshot of adding the skill goes here. -->

Then ask for a widget in the Claude app on your iPhone or iPad, by name or in your own words, like
"add a water tracker widget". If the catalog has it, Claude copies the finished widget as it is.
If not, it offers to build a new one in the same style. You
need iOS 26.4 or later and the latest Claude app.

<!-- widgets:start -->

| Widget                                                      | What it shows                                                                                                            | Ask Claude                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| [Air Quality Gauge](widgets/air-quality-gauge/)             | How clean the air is where you are, with its band, the main pollutant and the next 12 hours.                             | `Add the Air Quality Gauge widget`       |
| [Airport Conditions](widgets/airport-conditions/)           | Can planes fly by sight at your airport now: the flight category, what it means, and the weather report in plain words.  | `Add the Airport Conditions widget`      |
| [Airtable Newest Rows](widgets/airtable-newest-rows/)       | What came into one Airtable table lately, newest first, each row one tap from the record.                                | `Add the Airtable Newest Rows widget`    |
| [Album of the Day](widgets/album-of-the-day/)               | One album to try today, picked by Claude, with a line on why and a tap to find it in Apple Music.                        | `Add the Album of the Day widget`        |
| [Arriving Today](widgets/arriving-today/)                   | Parcels due today from your shipping mails, with the carrier and delivery window of each.                                | `Add the Arriving Today widget`          |
| [Asana Due Today](widgets/asana-due-today/)                 | Your open Asana tasks that are due today or late, with Complete on each one.                                             | `Add the Asana Due Today widget`         |
| [Bike Commute Check](widgets/bike-commute-check/)           | Yes or no for cycling at your next morning or evening ride, with the reason, from the rain and wind in the forecast.     | `Add the Bike Commute Check widget`      |
| [Bills Due Soon](widgets/bills-due-soon/)                   | Bills from your calendar in the next 30 days, soonest first, with the close ones in red and a Paid tick on each.         | `Add the Bills Due Soon widget`          |
| [Bin Day Board](widgets/bin-day-board/)                     | Which bins go out on the next bin day. Tap each one once it is out.                                                      | `Add the Bin Day Board widget`           |
| [Birthday Ring](widgets/birthday-ring/)                     | Your age to two decimals inside a ring that fills from one birthday to the next.                                         | `Add the Birthday Ring widget`           |
| [Bitcoin Price Card](widgets/bitcoin-price-card/)           | The Bitcoin price now, its change in green or red, and a line over 24 hours or 7 days.                                   | `Add the Bitcoin Price Card widget`      |
| [Bitcoin Stack](widgets/bitcoin-stack/)                     | What your bitcoin is worth in BTC, sats or your money, with today's move.                                                | `Add the Bitcoin Stack widget`           |
| [Chore Rotation](widgets/chore-rotation/)                   | Whose turn it is for each chore in a shared home. Done passes the chore to the next person.                              | `Add the Chore Rotation widget`          |
| [CI Status Light](widgets/ci-status-light/)                 | Did the latest build pass: one lamp in green, red or orange for the newest GitHub Actions run on a branch.               | `Add the CI Status Light widget`         |
| [Cleveland Art Shuffle](widgets/cleveland-art-shuffle/)     | A random open-access artwork from the Cleveland Museum of Art, with its title, artist and date.                          | `Add the Cleveland Art Shuffle widget`   |
| [ClickUp Due Today](widgets/clickup-due-today/)             | Your ClickUp tasks due today, late ones first, with Done on each row and a tap to open the task.                         | `Add the ClickUp Due Today widget`       |
| [Coffee Count](widgets/coffee-count/)                       | Cups of coffee today against your daily limit, with the week as columns.                                                 | `Add the Coffee Count widget`            |
| [Color Lock](widgets/color-lock/)                           | Crack a hidden code of 4 colors in 8 tries, with hint dots after each try.                                               | `Add the Color Lock widget`              |
| [Daily Market Recap](widgets/daily-market-recap/)           | What moved markets on the last trading day in three short lines, with the main index moves.                              | `Add the Daily Market Recap widget`      |
| [Daily Riddle Box](widgets/daily-riddle-box/)               | A new riddle from Claude every day. Guess, show the answer, and keep score of the ones you got.                          | `Add the Daily Riddle Box widget`        |
| [Daily Workout Idea](widgets/daily-workout-idea/)           | A short workout with no equipment each day, planned by Claude, and a streak of days you did it.                          | `Add the Daily Workout Idea widget`      |
| [Daylight Left](widgets/daylight-left/)                     | A live countdown to sunset, or to sunrise at night, with golden hour times for where you are.                            | `Add the Daylight Left widget`           |
| [Deal Pipeline](widgets/deal-pipeline/)                     | Your open HubSpot deals: total value, value by stage, and what closes this month or quarter.                             | `Add the Deal Pipeline widget`           |
| [Departure Board](widgets/departure-board/)                 | The next trains, trams and buses from one Swiss stop, with platform and delay.                                           | `Add the Departure Board widget`         |
| [Dog Walks](widgets/dog-walks/)                             | How many walks the dog has had today and when the last one was, logged with one tap.                                     | `Add the Dog Walks widget`               |
| [Doubling Grid](widgets/doubling-grid/)                     | Slide purple tiles on a 4 by 4 board and merge equal numbers to grow the biggest one you can.                            | `Add the Doubling Grid widget`           |
| [Element of the Day](widgets/element-of-the-day/)           | One chemical element a day on its own tile, as in the periodic table, with one fact about it.                            | `Add the Element of the Day widget`      |
| [ELI5 Daily Concept](widgets/eli5-daily-concept/)           | One idea a day from your field, explained by Claude in three plain sentences, simpler or deeper on a tap.                | `Add the ELI5 Daily Concept widget`      |
| [EMOM Clock](widgets/emom-clock/)                           | Every minute on the minute: the round you are on and a live countdown to the next one.                                   | `Add the EMOM Clock widget`              |
| [F1 Driver Standings](widgets/f1-driver-standings/)         | Who leads the Formula 1 championship and by how much, for drivers or teams.                                              | `Add the F1 Driver Standings widget`     |
| [Fridge Countdown](widgets/fridge-countdown/)               | What's in the fridge and how many days each thing has left, so you eat the right one first.                              | `Add the Fridge Countdown widget`        |
| [Fuel Price Watch](widgets/fuel-price-watch/)               | Where fuel is cheapest near you today: the lowest price on an orange pump sign, then the nearby stations cheapest first. | `Add the Fuel Price Watch widget`        |
| [FX Rate Sparkline](widgets/fx-rate-sparkline/)             | Where one exchange rate stands, how much it moved and a line over the last 7 or 30 days.                                 | `Add the FX Rate Sparkline widget`       |
| [GitHub Activity](widgets/github-activity/)                 | A GitHub user's public pushes, pull requests and stars this week or month, each a tap away.                              | `Add the GitHub Activity widget`         |
| [Habit Dots Grid](widgets/habit-dots-grid/)                 | Up to 3 habits, each with a 12 week grid of dots that fills as you tick it, and its streak.                              | `Add the Habit Dots Grid widget`         |
| [Halving Countdown](widgets/halving-countdown/)             | Blocks and estimated days to the next Bitcoin halving, with a ring of the epoch done.                                    | `Add the Halving Countdown widget`       |
| [In Season Now](widgets/in-season-now/)                     | The fruit and vegetables in season this month, with what's new and how long each one lasts.                              | `Add the In Season Now widget`           |
| [Inbox Triage](widgets/inbox-triage/)                       | How many unread mails wait in your Primary inbox and from whom, with Archive on each one.                                | `Add the Inbox Triage widget`            |
| [International Day Today](widgets/international-day-today/) | Which UN international day it is today, or the next one, on a date tile.                                                 | `Add the International Day Today widget` |
| [Interval Timer Card](widgets/interval-timer-card/)         | Rounds of work and rest as a live timer, with Start, Skip and Reset right on the widget.                                 | `Add the Interval Timer Card widget`     |
| [ISS Distance](widgets/iss-distance/)                       | How far the space station is from you now, its height and speed, and when it comes closest.                              | `Add the ISS Distance widget`            |
| [Jet Lag Shifter](widgets/jet-lag-shifter/)                 | Tonight's bedtime and wake time to get used to a trip's time zone, a step a night.                                       | `Add the Jet Lag Shifter widget`         |
| [Latest Release Watch](widgets/latest-release-watch/)       | The newest release of a GitHub project you follow, how fresh it is and which part of the version moved.                  | `Add the Latest Release Watch widget`    |
| [Launch Countdown](widgets/launch-countdown/)               | When the next rocket goes up and from where, with a live countdown in the last two days.                                 | `Add the Launch Countdown widget`        |
| [Laundry Dry Window](widgets/laundry-dry-window/)           | The best hours to hang washing outside today or tomorrow, from sun, wind, dry air and the chance of rain.                | `Add the Laundry Dry Window widget`      |
| [League Fixtures Today](widgets/league-fixtures-today/)     | Today's matches in one football league, with kick-off times, live scores and results.                                    | `Add the League Fixtures Today widget`   |
| [Leaving Home Check](widgets/leaving-home-check/)           | A short list to tick before you go out: keys, wallet, stove and lights. Ticks clear each morning.                        | `Add the Leaving Home Check widget`      |
| [Letter Jumble](widgets/letter-jumble/)                     | Spell the themed word hidden in mixed-up letters. Claude picks a new word each round.                                    | `Add the Letter Jumble widget`           |
| [Meeting Load Heatmap](widgets/meeting-load-heatmap/)       | How full each weekday is with meetings, as a dot grid of six weeks from your calendar.                                   | `Add the Meeting Load Heatmap widget`    |
| [Meeting Prep Line](widgets/meeting-prep-line/)             | Your next meeting, who is coming, and one line from Claude on what to raise there.                                       | `Add the Meeting Prep Line widget`       |
| [Mental Math Sprint](widgets/mental-math-sprint/)           | A quick sum to solve with a tap. Five right in a row moves you up a level, a wrong answer starts again.                  | `Add the Mental Math Sprint widget`      |
| [Met Painting Today](widgets/met-painting-of-the-day/)      | One open-access painting from The Met each day, with a wall label and a tap to its page.                                 | `Add the Met Painting Today widget`      |
| [Mind Reader](widgets/mind-reader/)                         | Think of something, answer yes or no questions, and Claude tries to guess it.                                            | `Add the Mind Reader widget`             |
| [Mine Patch](widgets/mine-patch/)                           | Clear a small minefield tile by tile. Numbers tell how many mines touch each tile.                                       | `Add the Mine Patch widget`              |
| [Morning Brief](widgets/morning-brief/)                     | What your morning holds in five short lines: meetings, mails to answer and Slack asks, with the weather.                 | `Add the Morning Brief widget`           |
| [Move Near Me](widgets/move-near-me/)                       | Where you are on a street map, and one tap to a gym, park, pool or track nearby in Apple Maps.                           | `Add the Move Near Me widget`            |
| [Movie Release Countdown](widgets/movie-release-countdown/) | Days to one film's release, with a ring that fills over the last year before it.                                         | `Add the Movie Release Countdown widget` |
| [My Open PRs](widgets/my-open-prs/)                         | Your open pull requests with their check status and review state, failing ones first.                                    | `Add the My Open PRs widget`             |
| [Nap Tracker](widgets/nap-tracker/)                         | Today's nap time, with a live timer while a nap runs and Start, End and Undo.                                            | `Add the Nap Tracker widget`             |
| [NBA Tonight](widgets/nba-tonight/)                         | Tonight's NBA games with tip-off times, live scores and finals.                                                          | `Add the NBA Tonight widget`             |
| [NHL Team Week](widgets/nhl-team-week/)                     | Your NHL team's games this week: results and scores so far, and when the next ones start.                                | `Add the NHL Team Week widget`           |
| [No-Spend Streak](widgets/no-spend-streak/)                 | How many nights in a row you spent nothing you didn't plan. Answer Yes or No each night to keep the streak going.        | `Add the No-Spend Streak widget`         |
| [Notion Reading List](widgets/notion-reading-list/)         | What to read next from your Notion reading list, and how many items are waiting.                                         | `Add the Notion Reading List widget`     |
| [Notion Task List](widgets/notion-task-list/)               | Today's open tasks from a saved Notion view, late ones marked, with Done on each row.                                    | `Add the Notion Task List widget`        |
| [npm Downloads](widgets/npm-downloads/)                     | Downloads of an npm package this week or month, with its change and two packages side by side.                           | `Add the npm Downloads widget`           |
| [On This Day](widgets/on-this-day/)                         | An event from this date in history, led by the year, from English Wikipedia.                                             | `Add the On This Day widget`             |
| [Parked Car Spot](widgets/parked-car-spot/)                 | Save where you parked with one tap, then see how far the car is and which way, with walking directions.                  | `Add the Parked Car Spot widget`         |
| [Pet Care Due](widgets/pet-care-due/)                       | Which care job for your pet is due next and when, with Done to start its cycle again.                                    | `Add the Pet Care Due widget`            |
| [Pet Fed?](widgets/pet-fed/)                                | A morning and an evening button per pet, with the time each meal was given, so nobody feeds twice.                       | `Add the Pet Fed? widget`                |
| [Phrase of the Day](widgets/phrase-of-the-day/)             | One useful phrase a day in the language you're learning, with its meaning hidden until you tap Reveal.                   | `Add the Phrase of the Day widget`       |
| [Pickup Scoreboard](widgets/pickup-scoreboard/)             | A two team scoreboard for any pickup game, with plus and minus for each team and past games.                             | `Add the Pickup Scoreboard widget`       |
| [Picture of the Day](widgets/picture-of-the-day/)           | Wikimedia's picture of the day, with its caption and who made it.                                                        | `Add the Picture of the Day widget`      |
| [Portfolio Close Note](widgets/portfolio-close-note/)       | How each of your tickers moved today and why, in a short note after the US close.                                        | `Add the Portfolio Close Note widget`    |
| [PR Board](widgets/pr-board/)                               | Your best for each lift and the day you set it, with a star on the new ones.                                             | `Add the PR Board widget`                |
| [PR Merge Time](widgets/pr-merge-time/)                     | How long pull requests wait before they merge in a repo, as the median over the last 20 or 50.                           | `Add the PR Merge Time widget`           |
| [PR Review Queue](widgets/pr-review-queue/)                 | Open pull requests waiting for your review, with how long each has waited, oldest first.                                 | `Add the PR Review Queue widget`         |
| [Protein Tally](widgets/protein-tally/)                     | Grams of protein today toward your daily goal, with a ring that fills and quick add buttons.                             | `Add the Protein Tally widget`           |
| [Punchline Drop](widgets/punchline-drop/)                   | A joke's setup, with the punchline a tap away.                                                                           | `Add the Punchline Drop widget`          |
| [Random Wikipedia Card](widgets/random-wikipedia-card/)     | One random Wikipedia article to read about, with its picture and a button for another.                                   | `Add the Random Wikipedia Card widget`   |
| [Reading Progress Ring](widgets/reading-progress-ring/)     | Pages read of your book as a ring, and how many a day you need to finish on time.                                        | `Add the Reading Progress Ring widget`   |
| [Recovery Check-in](widgets/recovery-check-in/)             | Rate sleep, soreness and energy, and get a plain call for the day: Train hard, Go easy or Rest day.                      | `Add the Recovery Check-in widget`       |
| [Repo Pulse](widgets/repo-pulse/)                           | Stars, open issues and the last commit of two public GitHub repos, with tabs to switch.                                  | `Add the Repo Pulse widget`              |
| [Sales Today](widgets/sales-today/)                         | Today's Shopify sales and orders, a chart by hour or day, and the orders still to fulfil.                                | `Add the Sales Today widget`             |
| [Saved Places Go](widgets/saved-places-go/)                 | How far your saved places are and which way, with directions a tap away.                                                 | `Add the Saved Places Go widget`         |
| [Sheets KPI Tile](widgets/sheets-kpi-tile/)                 | A key number from your Google Sheet, with its change and a line of how it got there.                                     | `Add the Sheets KPI Tile widget`         |
| [Shopping List](widgets/shopping-list/)                     | What's still to get from your Todoist shopping project, with Done on each item to tick it off at the shop.               | `Add the Shopping List widget`           |
| [Show HN Spotlight](widgets/show-hn-spotlight/)             | A new, well voted Show HN project from Hacker News in the spotlight, with its points and comments.                       | `Add the Show HN Spotlight widget`       |
| [Shutdown Checklist](widgets/shutdown-checklist/)           | End-of-day steps to tick, with a ring of how many are done. The ticks start again each morning.                          | `Add the Shutdown Checklist widget`      |
| [Site Uptime Ping](widgets/site-uptime-ping/)               | Whether your site is up, as a big Up or Down, with its response time and the last checks.                                | `Add the Site Uptime Ping widget`        |
| [Slack Catch-up](widgets/slack-catch-up/)                   | What happened since yesterday in your busiest Slack channels, one line each by Claude.                                   | `Add the Slack Catch-up widget`          |
| [Stack Four](widgets/stack-four/)                           | Four in a row against a quick bot, with the running score.                                                               | `Add the Stack Four widget`              |
| [Standup Notes](widgets/standup-notes/)                     | What you did on the last workday: pull requests merged and issues moved, ready to read out at standup.                   | `Add the Standup Notes widget`           |
| [Star Chart](widgets/star-chart/)                           | Stars for a child's good jobs, filling in one by one until the reward.                                                   | `Add the Star Chart widget`              |
| [Starter Feeder](widgets/starter-feeder/)                   | Hours since you fed your sourdough starter, in a ring that fills as it gets hungry, with a Fed button.                   | `Add the Starter Feeder widget`          |
| [Step Snake](widgets/step-snake/)                           | A snake game on a 10 by 10 board, one step per tap. Eat the dot to grow and keep clear of your tail.                     | `Add the Step Snake widget`              |
| [Steps Log](widgets/steps-log/)                             | Today's steps against a daily goal, added by hand, with the last 7 days.                                                 | `Add the Steps Log widget`               |
| [Team Next Game](widgets/team-next-game/)                   | Who your football team plays next and when, in your time zone, with a countdown to kick-off.                             | `Add the Team Next Game widget`          |
| [Ticker Sparkline](widgets/ticker-sparkline/)               | Where one stock or index stands today: its price, its change in green or red, and its line for the day or the month.     | `Add the Ticker Sparkline widget`        |
| [Tide Times](widgets/tide-times/)                           | When the tide turns next at one US station, and how high, with the day's tide curve.                                     | `Add the Tide Times widget`              |
| [Time Progress Bars](widgets/time-progress-bars/)           | How much of today, this week, this month and this year has gone, as percents and bars.                                   | `Add the Time Progress Bars widget`      |
| [Times Table Grid](widgets/times-table-grid/)               | Times table questions with four answers. Each right answer fills its cell in a 10 by 10 table.                           | `Add the Times Table Grid widget`        |
| [Todoist Today](widgets/todoist-today/)                     | Your Todoist tasks for today and late ones, with Done on each and a ring of today's progress.                            | `Add the Todoist Today widget`           |
| [Trello Due This Week](widgets/trello-due-this-week/)       | Your Trello cards due this week, nearest first, with the late ones marked in red.                                        | `Add the Trello Due This Week widget`    |
| [Trending on Wikipedia](widgets/trending-on-wikipedia/)     | What people read most on English Wikipedia yesterday, top 10 with their views.                                           | `Add the Trending on Wikipedia widget`   |
| [Trip Countdown](widgets/trip-countdown/)                   | Days to your next trip from your calendar, with its name and dates.                                                      | `Add the Trip Countdown widget`          |
| [Trip Spend Tally](widgets/trip-spend-tally/)               | Tap in what you spend on a trip and see the total against your budget, day by day. It turns red when you go over.        | `Add the Trip Spend Tally widget`        |
| [Trivia Four Choice](widgets/trivia-four-choice/)           | One trivia question, four answers and your running score. Tap to answer, then Next.                                      | `Add the Trivia Four Choice widget`      |
| [Unread Mail Digest](widgets/unread-mail-digest/)           | Your unread mail summed up by Claude in three lines, and the one to answer first.                                        | `Add the Unread Mail Digest widget`      |
| [Water Glasses](widgets/water-glasses/)                     | Glasses of water today against a daily goal, with a ring that fills as you drink.                                        | `Add the Water Glasses widget`           |
| [Weekly Volume Chart](widgets/weekly-volume-chart/)         | Sets logged this week per muscle group, each against its weekly goal, logged with a tap.                                 | `Add the Weekly Volume Chart widget`     |
| [Featured Article](widgets/wikipedia-featured-article/)     | Today's featured article on English Wikipedia: its picture, title and the gist in a few sentences.                       | `Add the Featured Article widget`        |
| [Windowsill Sprout](widgets/windowsill-sprout/)             | A plant in a pot that grows a little each day you water it, from seed to bloom.                                          | `Add the Windowsill Sprout widget`       |
| [Word Clock](widgets/word-clock/)                           | The time in plain words, in five minute steps, with the hour in colour. A tap shows the digits.                          | `Add the Word Clock widget`              |
| [Word of the Day](widgets/word-of-the-day/)                 | A new word each day for your level, with its meaning hidden until you tap Reveal.                                        | `Add the Word of the Day widget`         |
| [Workout Streak Calendar](widgets/workout-streak-calendar/) | Your workout streak, with this month as dots that fill in on the days you trained.                                       | `Add the Workout Streak Calendar widget` |

<!-- widgets:end -->

## Layout

```
index.json      components and every widget with its links, built by pnpm index
widgets/<name>/ code, widget.json, sample states and screenshots
design-system/  base components and theme tokens (ds.js, components.json)
skills/         awesome-widgets skill: finds, installs or builds a widget
gallery/        static preview page for GitHub Pages
scripts/        check, design system sync and index build
```

## Contributing

You need Node 24 and pnpm (`corepack enable` picks the pinned version).

```sh
pnpm install
pnpm verify   # format check, lint and widget check
```

- Describe a widget in the `about` block of its `widget.json`: a one-line summary, tags, what each
  size shows, the constants people can change and where its data goes.
- `sample.json` holds the states the check draws: `now`, `timeZone` and `states` (each a name and
  its taps), plus made-up `replies` for fetch, `connector` replies, `ask` answers, a `location` and
  feed `data` when the widget uses them. A state can set its own `now`, `replies`, `connector`,
  `ask`, `location` or `data`, and `offline: true` makes every call fail, to show load errors. The
  check never reaches the network.
- A widget filled by a scheduled task also has `task.txt` (the task's instructions) and
  `data.json` (its starting data).
- `node scripts/check.js <name>` checks one widget.
- Real iPhone screenshots go in `screenshots/`, named for the size: `medium.png`, `small-dark.jpg`,
  `circular.png` and so on (PNG or JPEG, up to 1 MB). The index and gallery show them.
- When you change the skill, bump its version in both places in `SKILL.md`. `index.json` carries
  it, and the skill tells people with an older copy to add it again.
- `pnpm index` rebuilds `index.json` and the table above. A pre-commit hook runs it for you when a
  commit touches a widget, the design system or the skill, and `pnpm check` fails if either is out of date.
  `pnpm install` turns the hook on.
- When you add or change a part in `ds.js`, list it in `design-system/components.json`. The check
  fails if the two differ.
- `pnpm sync` copies `design-system/ds.js` into every widget after you change it.
- A widget that reads a connector or your location can only use hosts listed in
  `scripts/reviewed-hosts.json`. A maintainer adds a host there after checking it.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`,
  `docs:`, `chore:`, `ci:`.

Widgets use made-up sample data only. Never commit real mail, calendar or personal data.

## License

[MIT](LICENSE). Icon names refer to [Phosphor Icons](https://phosphoricons.com) (MIT).
