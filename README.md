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

| Widget                                                        | What it shows                                                                                                            | Ask Claude                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| [Air Quality Gauge](widgets/air-quality-gauge/)               | How clean the air is where you are, with its band, the main pollutant and the next 12 hours.                             | `Add the Air Quality Gauge widget`        |
| [Airport Conditions](widgets/airport-conditions/)             | Can planes fly by sight at your airport now: the flight category, what it means, and the weather report in plain words.  | `Add the Airport Conditions widget`       |
| [Airtable Newest Rows](widgets/airtable-newest-rows/)         | What came into one Airtable table lately, newest first, each row one tap from the record.                                | `Add the Airtable Newest Rows widget`     |
| [Album of the Day](widgets/album-of-the-day/)                 | One album to try today, picked by Claude, with a line on why and a tap to find it in Apple Music.                        | `Add the Album of the Day widget`         |
| [Arriving Today](widgets/arriving-today/)                     | Parcels due today from your shipping mails, with the carrier and delivery window of each.                                | `Add the Arriving Today widget`           |
| [Asana Due Today](widgets/asana-due-today/)                   | Your open Asana tasks that are due today or late, with Complete on each one.                                             | `Add the Asana Due Today widget`          |
| [Aurora Chance](widgets/aurora-chance/)                       | The Kp index now with a Low, Fair or Good chance of aurora, and the next 3 days in 3 hour bars.                          | `Add the Aurora Chance widget`            |
| [Baby Feed Timer](widgets/baby-feed-timer/)                   | A live timer since the last feed, with buttons to log Left, Right or Bottle and the side due next.                       | `Add the Baby Feed Timer widget`          |
| [Bedtime Routine](widgets/bedtime-routine/)                   | A child's bedtime steps to tick off, with a ring that fills and the next step to do.                                     | `Add the Bedtime Routine widget`          |
| [Bedtime Story Seed](widgets/bedtime-story-seed/)             | A gentle bedtime story Claude starts each day, one twist at a time, with your child's favorite things.                   | `Add the Bedtime Story Seed widget`       |
| [Bedtime Wind-down](widgets/bedtime-wind-down/)               | How long until bed, and which wind-down steps are left tonight.                                                          | `Add the Bedtime Wind-down widget`        |
| [Best Hour to Run](widgets/best-hour-to-run/)                 | The best dry hour left today for a run where you are, picked for a comfortable temperature.                              | `Add the Best Hour to Run widget`         |
| [Bike Commute Check](widgets/bike-commute-check/)             | Yes or no for cycling at your next morning or evening ride, with the reason, from the rain and wind in the forecast.     | `Add the Bike Commute Check widget`       |
| [Bills Due Soon](widgets/bills-due-soon/)                     | Bills from your calendar in the next 30 days, soonest first, with the close ones in red and a Paid tick on each.         | `Add the Bills Due Soon widget`           |
| [Bin Day Board](widgets/bin-day-board/)                       | Which bins go out on the next bin day. Tap each one once it is out.                                                      | `Add the Bin Day Board widget`            |
| [Birthday Ring](widgets/birthday-ring/)                       | Your age to two decimals inside a ring that fills from one birthday to the next.                                         | `Add the Birthday Ring widget`            |
| [Bitcoin Price Card](widgets/bitcoin-price-card/)             | The Bitcoin price now, its change in green or red, and a line over 24 hours or 7 days.                                   | `Add the Bitcoin Price Card widget`       |
| [Bitcoin Stack](widgets/bitcoin-stack/)                       | What your bitcoin is worth in BTC, sats or your money, with today's move.                                                | `Add the Bitcoin Stack widget`            |
| [Blob Buddy](widgets/blob-buddy/)                             | A small blob that lives on your Home Screen. Feed it, play with it and put it to bed.                                    | `Add the Blob Buddy widget`               |
| [Box Breathing Guide](widgets/box-breathing-guide/)           | Guided box breathing: tap Start for rounds of in, hold, out, hold, with a live timer for each step.                      | `Add the Box Breathing Guide widget`      |
| [BTC Fee Gauge](widgets/btc-fee-gauge/)                       | What it costs to send bitcoin now, in sat/vB, and whether that is cheap, moderate or high.                               | `Add the BTC Fee Gauge widget`            |
| [Bubble Sheet](widgets/bubble-sheet/)                         | A sheet of bubble wrap on your Home Screen. Tap a bubble to pop it.                                                      | `Add the Bubble Sheet widget`             |
| [Budget Envelopes](widgets/budget-envelopes/)                 | What is left in each budget envelope this month or week, from your own Google Sheet.                                     | `Add the Budget Envelopes widget`         |
| [Capital Cities Quiz](widgets/capital-cities-quiz/)           | A quick geography question: a country and four capitals to pick from, with your running score.                           | `Add the Capital Cities Quiz widget`      |
| [Chore Rotation](widgets/chore-rotation/)                     | Whose turn it is for each chore in a shared home. Done passes the chore to the next person.                              | `Add the Chore Rotation widget`           |
| [CI Status Light](widgets/ci-status-light/)                   | Did the latest build pass: one lamp in green, red or orange for the newest GitHub Actions run on a branch.               | `Add the CI Status Light widget`          |
| [Cleveland Art Shuffle](widgets/cleveland-art-shuffle/)       | A random open-access artwork from the Cleveland Museum of Art, with its title, artist and date.                          | `Add the Cleveland Art Shuffle widget`    |
| [ClickUp Due Today](widgets/clickup-due-today/)               | Your ClickUp tasks due today, late ones first, with Done on each row and a tap to open the task.                         | `Add the ClickUp Due Today widget`        |
| [Coffee Count](widgets/coffee-count/)                         | Cups of coffee today against your daily limit, with the week as columns.                                                 | `Add the Coffee Count widget`             |
| [Color Lock](widgets/color-lock/)                             | Crack a hidden code of 4 colors in 8 tries, with hint dots after each try.                                               | `Add the Color Lock widget`               |
| [Cooked at Home](widgets/cooked-at-home/)                     | How many meals you cooked at home this month, with the month as a grid of dots.                                          | `Add the Cooked at Home widget`           |
| [Crate Stats](widgets/crate-stats/)                           | All-time downloads and the latest version of one Rust crate, with daily downloads as columns.                            | `Add the Crate Stats widget`              |
| [Crypto Portfolio](widgets/crypto-portfolio/)                 | What your coins are worth now and today's change, with each coin's share and the last 7 days.                            | `Add the Crypto Portfolio widget`         |
| [Crypto Watchlist](widgets/crypto-watchlist/)                 | Your coins with their price, a small line and the change over 24 hours or 7 days.                                        | `Add the Crypto Watchlist widget`         |
| [Cycle Progress Gauge](widgets/cycle-progress-gauge/)         | How much of your Linear team's current cycle is done, as a ring, with the days left.                                     | `Add the Cycle Progress Gauge widget`     |
| [Daily Chess Puzzle](widgets/daily-chess-puzzle/)             | Lichess's puzzle of the day: its rating, who moves, and the best first move once you reveal it.                          | `Add the Daily Chess Puzzle widget`       |
| [Daily Market Recap](widgets/daily-market-recap/)             | What moved markets on the last trading day in three short lines, with the main index moves.                              | `Add the Daily Market Recap widget`       |
| [Daily Riddle Box](widgets/daily-riddle-box/)                 | A new riddle from Claude every day. Guess, show the answer, and keep score of the ones you got.                          | `Add the Daily Riddle Box widget`         |
| [Daily Workout Idea](widgets/daily-workout-idea/)             | A short workout with no equipment each day, planned by Claude, and a streak of days you did it.                          | `Add the Daily Workout Idea widget`       |
| [Daylight Left](widgets/daylight-left/)                       | A live countdown to sunset, or to sunrise at night, with golden hour times for where you are.                            | `Add the Daylight Left widget`            |
| [Deal Pipeline](widgets/deal-pipeline/)                       | Your open HubSpot deals: total value, value by stage, and what closes this month or quarter.                             | `Add the Deal Pipeline widget`            |
| [Departure Board](widgets/departure-board/)                   | The next trains, trams and buses from one Swiss stop, with platform and delay.                                           | `Add the Departure Board widget`          |
| [Dependency Version Check](widgets/dependency-version-check/) | Which of your pinned npm packages are behind the latest, by a major, minor or patch step.                                | `Add the Dependency Version Check widget` |
| [Destination Briefing](widgets/destination-briefing/)         | Before a trip: the forecast for each trip day, public holidays and one tip for the city.                                 | `Add the Destination Briefing widget`     |
| [Destination Forecast](widgets/destination-forecast/)         | The next 5 days of weather in the city you are going to, with each day's low to high and its hours.                      | `Add the Destination Forecast widget`     |
| [Dice Tray](widgets/dice-tray/)                               | Roll up to five dice with a tap and see the total.                                                                       | `Add the Dice Tray widget`                |
| [Dinner Decider](widgets/dinner-decider/)                     | A random meal to cook tonight, with its photo and ingredients. Another picks a new one.                                  | `Add the Dinner Decider widget`           |
| [Dog of the Moment](widgets/dog-of-the-moment/)               | A random dog photo and its breed, with a button for another dog.                                                         | `Add the Dog of the Moment widget`        |
| [Dog Walks](widgets/dog-walks/)                               | How many walks the dog has had today and when the last one was, logged with one tap.                                     | `Add the Dog Walks widget`                |
| [Doubling Grid](widgets/doubling-grid/)                       | Slide purple tiles on a 4 by 4 board and merge equal numbers to grow the biggest one you can.                            | `Add the Doubling Grid widget`            |
| [Element of the Day](widgets/element-of-the-day/)             | One chemical element a day on its own tile, as in the periodic table, with one fact about it.                            | `Add the Element of the Day widget`       |
| [ELI5 Daily Concept](widgets/eli5-daily-concept/)             | One idea a day from your field, explained by Claude in three plain sentences, simpler or deeper on a tap.                | `Add the ELI5 Daily Concept widget`       |
| [EMOM Clock](widgets/emom-clock/)                             | Every minute on the minute: the round you are on and a live countdown to the next one.                                   | `Add the EMOM Clock widget`               |
| [F1 Driver Standings](widgets/f1-driver-standings/)           | Who leads the Formula 1 championship and by how much, for drivers or teams.                                              | `Add the F1 Driver Standings widget`      |
| [F1 Next Session](widgets/f1-next-session/)                   | The next Formula 1 session, where and when in your time zone, with a countdown.                                          | `Add the F1 Next Session widget`          |
| [Fact or Fib](widgets/fact-or-fib/)                           | Claude writes a surprising claim; tap Fact or Fib, then see the truth and your score.                                    | `Add the Fact or Fib widget`              |
| [Family Agenda](widgets/family-agenda/)                       | What the family has on today and tomorrow, each event led by its time.                                                   | `Add the Family Agenda widget`            |
| [Find Near Me](widgets/find-near-me/)                         | Where you are, with one tap to coffee, a pharmacy, an ATM or fuel nearby in Apple Maps.                                  | `Add the Find Near Me widget`             |
| [Fork Tale](widgets/fork-tale/)                               | A short story where you pick one of two paths each turn and Claude writes what happens next.                             | `Add the Fork Tale widget`                |
| [Fresh CVEs](widgets/fresh-cves/)                             | The newest CVEs for a product you watch, with their scores and how many came out in the last 30 days.                    | `Add the Fresh CVEs widget`               |
| [Fridge Countdown](widgets/fridge-countdown/)                 | What's in the fridge and how many days each thing has left, so you eat the right one first.                              | `Add the Fridge Countdown widget`         |
| [Fuel Price Watch](widgets/fuel-price-watch/)                 | Where fuel is cheapest near you today: the lowest price on an orange pump sign, then the nearby stations cheapest first. | `Add the Fuel Price Watch widget`         |
| [FX Rate Sparkline](widgets/fx-rate-sparkline/)               | Where one exchange rate stands, how much it moved and a line over the last 7 or 30 days.                                 | `Add the FX Rate Sparkline widget`        |
| [GitHub Activity](widgets/github-activity/)                   | A GitHub user's public pushes, pull requests and stars this week or month, each a tap away.                              | `Add the GitHub Activity widget`          |
| [Habit Dots Grid](widgets/habit-dots-grid/)                   | Up to 3 habits, each with a 12 week grid of dots that fills as you tick it, and its streak.                              | `Add the Habit Dots Grid widget`          |
| [Halving Countdown](widgets/halving-countdown/)               | Blocks and estimated days to the next Bitcoin halving, with a ring of the epoch done.                                    | `Add the Halving Countdown widget`        |
| [Hand Duel](widgets/hand-duel/)                               | Rock, paper, scissors against the widget, first to 3 rounds takes the match.                                             | `Add the Hand Duel widget`                |
| [High or Low](widgets/high-or-low/)                           | Guess if the next card is higher or lower and build a streak. One wrong guess ends the run.                              | `Add the High or Low widget`              |
| [HN Top Story](widgets/hn-story-of-the-day/)                  | The Hacker News story with the most points in the last 24 hours, with its points and comments.                           | `Add the HN Top Story widget`             |
| [HN Top Five](widgets/hn-top-five/)                           | What tops Hacker News now, with points and comments. A tap opens the thread.                                             | `Add the HN Top Five widget`              |
| [Home Upkeep Clock](widgets/home-upkeep-clock/)               | Which home job is due next, like the air filter or smoke alarm, with a ring of time left on each.                        | `Add the Home Upkeep Clock widget`        |
| [Hourly Stretch Card](widgets/hourly-stretch-card/)           | A new desk stretch each work hour, with how to do it and a ring of the ones done today.                                  | `Add the Hourly Stretch Card widget`      |
| [In Season Now](widgets/in-season-now/)                       | The fruit and vegetables in season this month, with what's new and how long each one lasts.                              | `Add the In Season Now widget`            |
| [Inbox Triage](widgets/inbox-triage/)                         | How many unread mails wait in your Primary inbox and from whom, with Archive on each one.                                | `Add the Inbox Triage widget`             |
| [International Day Today](widgets/international-day-today/)   | Which UN international day it is today, or the next one, on a date tile.                                                 | `Add the International Day Today widget`  |
| [Interval Timer Card](widgets/interval-timer-card/)           | Rounds of work and rest as a live timer, with Start, Skip and Reset right on the widget.                                 | `Add the Interval Timer Card widget`      |
| [ISS Distance](widgets/iss-distance/)                         | How far the space station is from you now, its height and speed, and when it comes closest.                              | `Add the ISS Distance widget`             |
| [Jet Lag Shifter](widgets/jet-lag-shifter/)                   | Tonight's bedtime and wake time to get used to a trip's time zone, a step a night.                                       | `Add the Jet Lag Shifter widget`          |
| [Jira Sprint Board](widgets/jira-sprint-board/)               | Where your Jira sprint stands by status, and how many open issues are yours.                                             | `Add the Jira Sprint Board widget`        |
| [Journey Progress](widgets/journey-progress/)                 | A live bar from departure to arrival for a train, with the next stop and time to arrival.                                | `Add the Journey Progress widget`         |
| [Kanji of the Day](widgets/kanji-of-the-day/)                 | One jōyō kanji a day with its meanings, and its readings behind a Reveal button.                                         | `Add the Kanji of the Day widget`         |
| [KEXP Recently Played](widgets/kexp-recently-played/)         | What KEXP radio just played, newest first, with the time each song aired.                                                | `Add the KEXP Recently Played widget`     |
| [Kitchen Timers](widgets/kitchen-timers/)                     | Three kitchen timers with presets, each a ring with a live countdown and Start or Stop.                                  | `Add the Kitchen Timers widget`           |
| [Latest Podcast Episode](widgets/latest-podcast-episode/)     | The newest episode of a show you follow, how fresh it is and how long it runs.                                           | `Add the Latest Podcast Episode widget`   |
| [Latest Release Watch](widgets/latest-release-watch/)         | The newest release of a GitHub project you follow, how fresh it is and which part of the version moved.                  | `Add the Latest Release Watch widget`     |
| [Launch Countdown](widgets/launch-countdown/)                 | When the next rocket goes up and from where, with a live countdown in the last two days.                                 | `Add the Launch Countdown widget`         |
| [Laundry Dry Window](widgets/laundry-dry-window/)             | The best hours to hang washing outside today or tomorrow, from sun, wind, dry air and the chance of rain.                | `Add the Laundry Dry Window widget`       |
| [League Fixtures Today](widgets/league-fixtures-today/)       | Today's matches in one football league, with kick-off times, live scores and results.                                    | `Add the League Fixtures Today widget`    |
| [Leaving Home Check](widgets/leaving-home-check/)             | A short list to tick before you go out: keys, wallet, stove and lights. Ticks clear each morning.                        | `Add the Leaving Home Check widget`       |
| [Letter Jumble](widgets/letter-jumble/)                       | Spell the themed word hidden in mixed-up letters. Claude picks a new word each round.                                    | `Add the Letter Jumble widget`            |
| [Light Switch Grid](widgets/light-switch-grid/)               | Turn every light off. A tap flips a light and the ones next to it.                                                       | `Add the Light Switch Grid widget`        |
| [Linear My Issues](widgets/linear-my-issues/)                 | Your Linear issues in progress, most urgent first, with Done on each one.                                                | `Add the Linear My Issues widget`         |
| [London Line Status](widgets/london-line-status/)             | Whether the London Tube is running well, with disrupted lines first and each line's colour.                              | `Add the London Line Status widget`       |
| [Long Weekend Finder](widgets/long-weekend-finder/)           | When the next long weekend is, how many days off it gives and every one still to come this year and next.                | `Add the Long Weekend Finder widget`      |
| [Meal Plan Week](widgets/meal-plan-week/)                     | What's for dinner tonight and the rest of the week, from your own Google Sheet.                                          | `Add the Meal Plan Week widget`           |
| [Med Taken Check](widgets/med-taken-check/)                   | A tick for each time of day you take your meds, so you know whether you did. No doses or names.                          | `Add the Med Taken Check widget`          |
| [Meeting Load Heatmap](widgets/meeting-load-heatmap/)         | How full each weekday is with meetings, as a dot grid of six weeks from your calendar.                                   | `Add the Meeting Load Heatmap widget`     |
| [Meeting Prep Line](widgets/meeting-prep-line/)               | Your next meeting, who is coming, and one line from Claude on what to raise there.                                       | `Add the Meeting Prep Line widget`        |
| [Mental Math Sprint](widgets/mental-math-sprint/)             | A quick sum to solve with a tap. Five right in a row moves you up a level, a wrong answer starts again.                  | `Add the Mental Math Sprint widget`       |
| [Met Painting Today](widgets/met-painting-of-the-day/)        | One open-access painting from The Met each day, with a wall label and a tap to its page.                                 | `Add the Met Painting Today widget`       |
| [Mind Reader](widgets/mind-reader/)                           | Think of something, answer yes or no questions, and Claude tries to guess it.                                            | `Add the Mind Reader widget`              |
| [Mine Patch](widgets/mine-patch/)                             | Clear a small minefield tile by tile. Numbers tell how many mines touch each tile.                                       | `Add the Mine Patch widget`               |
| [Mini Grid Logic](widgets/mini-grid-logic/)                   | A small daily number puzzle: fill the 4 by 4 grid so each row, column and box holds 1 to 4.                              | `Add the Mini Grid Logic widget`          |
| [MLB Opening Countdown](widgets/mlb-opening-countdown/)       | Days to Opening Day for your baseball team, then today's game and its start time.                                        | `Add the MLB Opening Countdown widget`    |
| [Mobility of the Day](widgets/mobility-of-the-day/)           | A 5 minute stretch routine picked by Claude each day, with a Done tick that keeps your streak.                           | `Add the Mobility of the Day widget`      |
| [Mocktail Hour](widgets/mocktail-hour/)                       | An alcohol-free drink to make today, with its photo and ingredients. Tap Another for a different one.                    | `Add the Mocktail Hour widget`            |
| [monday.com My Items](widgets/monday-com-my-items/)           | Your monday.com items on one board with their status, stuck ones first.                                                  | `Add the monday.com My Items widget`      |
| [Moon Phase](widgets/moon-phase/)                             | Tonight's moon and how much of it is lit, with the days to the next full and new moon.                                   | `Add the Moon Phase widget`               |
| [Morning Brief](widgets/morning-brief/)                       | What your morning holds in five short lines: meetings, mails to answer and Slack asks, with the weather.                 | `Add the Morning Brief widget`            |
| [Move Near Me](widgets/move-near-me/)                         | Where you are, with one tap to a gym, park, pool or running track nearby in Apple Maps.                                  | `Add the Move Near Me widget`             |
| [Movie Release Countdown](widgets/movie-release-countdown/)   | Days to one film's release, with a ring that fills over the last year before it.                                         | `Add the Movie Release Countdown widget`  |
| [My Open PRs](widgets/my-open-prs/)                           | Your open pull requests with their check status and review state, failing ones first.                                    | `Add the My Open PRs widget`              |
| [Nap Tracker](widgets/nap-tracker/)                           | Today's nap time, with a live timer while a nap runs and Start, End and Undo.                                            | `Add the Nap Tracker widget`              |
| [NBA Tonight](widgets/nba-tonight/)                           | Tonight's NBA games with tip-off times, live scores and finals.                                                          | `Add the NBA Tonight widget`              |
| [Newsletter Inbox](widgets/newsletter-inbox/)                 | How many newsletters wait unread in Gmail, with the newest subjects and Mark all read.                                   | `Add the Newsletter Inbox widget`         |
| [Next Episode Countdown](widgets/next-episode-countdown/)     | Days to the next episode of one TV show, with its name and air time in your time zone.                                   | `Add the Next Episode Countdown widget`   |
| [Next Flight Card](widgets/next-flight-card/)                 | Your next flight from your airline mails: where, when and which terminal, with the check-in mail when check-in opens.    | `Add the Next Flight Card widget`         |
| [Next Meeting Countdown](widgets/next-meeting-countdown/)     | Your next meeting with a live countdown in the last hour, and Join to open its video call.                               | `Add the Next Meeting Countdown widget`   |
| [Next Meeting Directions](widgets/next-meeting-directions/)   | Where your next in-person meeting is and when it starts, with Go for directions in Maps.                                 | `Add the Next Meeting Directions widget`  |
| [Next Public Holiday](widgets/next-public-holiday/)           | Days to go until the next public holiday in your country, with its name and date.                                        | `Add the Next Public Holiday widget`      |
| [NHL Team Week](widgets/nhl-team-week/)                       | Your NHL team's games this week: results and scores so far, and when the next ones start.                                | `Add the NHL Team Week widget`            |
| [No-Spend Streak](widgets/no-spend-streak/)                   | How many nights in a row you spent nothing you didn't plan. Answer Yes or No each night to keep the streak going.        | `Add the No-Spend Streak widget`          |
| [Notion Reading List](widgets/notion-reading-list/)           | What to read next from your Notion reading list, and how many items are waiting.                                         | `Add the Notion Reading List widget`      |
| [Notion Task List](widgets/notion-task-list/)                 | Today's open tasks from a saved Notion view, late ones marked, with Done on each row.                                    | `Add the Notion Task List widget`         |
| [npm Downloads](widgets/npm-downloads/)                       | Downloads of an npm package this week or month, with its change and two packages side by side.                           | `Add the npm Downloads widget`            |
| [On This Day](widgets/on-this-day/)                           | An event from this date in history, led by the year, from English Wikipedia.                                             | `Add the On This Day widget`              |
| [One Small Tidy](widgets/one-small-tidy/)                     | One five-minute home task for today, picked by Claude, with a ring that fills when it is done.                           | `Add the One Small Tidy widget`           |
| [Open the Windows](widgets/open-the-windows/)                 | Yes or no for opening the windows now, from temperature, rain and air quality, and the next good hour.                   | `Add the Open the Windows widget`         |
| [Outlook Day Agenda](widgets/outlook-day-agenda/)             | What is left of your day in Outlook, each event with its time, and tomorrow a tap away.                                  | `Add the Outlook Day Agenda widget`       |
| [Packing Checklist](widgets/packing-checklist/)               | Your packing list with a tick on each item and how many are still left to pack.                                          | `Add the Packing Checklist widget`        |
| [Pair Flip](widgets/pair-flip/)                               | A memory game of purple tiles: flip two at a time to find the pairs.                                                     | `Add the Pair Flip widget`                |
| [Pantry Low](widgets/pantry-low/)                             | Tap the pantry staples that run low; they make your shopping list until you tap Bought.                                  | `Add the Pantry Low widget`               |
| [Parked Car Spot](widgets/parked-car-spot/)                   | Save where you parked with one tap, then see how far the car is and which way, with walking directions.                  | `Add the Parked Car Spot widget`          |
| [Pet Care Due](widgets/pet-care-due/)                         | Which care job for your pet is due next and when, with Done to start its cycle again.                                    | `Add the Pet Care Due widget`             |
| [Pet Fed?](widgets/pet-fed/)                                  | A morning and an evening button per pet, with the time each meal was given, so nobody feeds twice.                       | `Add the Pet Fed? widget`                 |
| [Phrase of the Day](widgets/phrase-of-the-day/)               | One useful phrase a day in the language you're learning, with its meaning hidden until you tap Reveal.                   | `Add the Phrase of the Day widget`        |
| [Pickup Scoreboard](widgets/pickup-scoreboard/)               | A two team scoreboard for any pickup game, with plus and minus for each team and past games.                             | `Add the Pickup Scoreboard widget`        |
| [Picture of the Day](widgets/picture-of-the-day/)             | Wikimedia's picture of the day, with its caption and who made it.                                                        | `Add the Picture of the Day widget`       |
| [Planes Overhead](widgets/planes-overhead/)                   | How many planes are flying near you, with a radar of dots and each one's callsign and height.                            | `Add the Planes Overhead widget`          |
| [Plant Watering](widgets/plant-watering/)                     | Days since each plant was watered, the thirsty ones in orange. Tap a plant to water it.                                  | `Add the Plant Watering widget`           |
| [Pocket Noughts](widgets/pocket-noughts/)                     | Noughts and crosses against a simple bot, one tap at a time, with a running tally.                                       | `Add the Pocket Noughts widget`           |
| [Poem of the Day](widgets/poem-of-the-day/)                   | A short poem each day with its title and poet, a few lines at a time.                                                    | `Add the Poem of the Day widget`          |
| [Pollen Watch](widgets/pollen-watch/)                         | How much grass, birch or ragweed pollen is in the air where you are, in Europe.                                          | `Add the Pollen Watch widget`             |
| [Pomodoro Focus](widgets/pomodoro-focus/)                     | A live focus timer with Start, Pause and Reset, and the sessions you finished today.                                     | `Add the Pomodoro Focus widget`           |
| [Portfolio Close Note](widgets/portfolio-close-note/)         | How each of your tickers moved today and why, in a short note after the US close.                                        | `Add the Portfolio Close Note widget`     |
| [PR Board](widgets/pr-board/)                                 | Your best for each lift and the day you set it, with a star on the new ones.                                             | `Add the PR Board widget`                 |
| [PR Merge Time](widgets/pr-merge-time/)                       | How long pull requests wait before they merge in a repo, as the median over the last 20 or 50.                           | `Add the PR Merge Time widget`            |
| [PR Review Queue](widgets/pr-review-queue/)                   | Open pull requests waiting for your review, with how long each has waited, oldest first.                                 | `Add the PR Review Queue widget`          |
| [Protein Tally](widgets/protein-tally/)                       | Grams of protein today toward your daily goal, with a ring that fills and quick add buttons.                             | `Add the Protein Tally widget`            |
| [Punchline Drop](widgets/punchline-drop/)                     | A joke's setup, with the punchline a tap away.                                                                           | `Add the Punchline Drop widget`           |
| [Push-up Tally](widgets/push-up-tally/)                       | Push-ups done today against a daily goal, with a ring that fills and the last 7 days.                                    | `Add the Push-up Tally widget`            |
| [PyPI Downloads](widgets/pypi-downloads/)                     | Recent downloads of one Python package by day, week or month, and the change on the span before.                         | `Add the PyPI Downloads widget`           |
| [Quakes Near Me](widgets/quakes-near-me/)                     | How many earthquakes hit near you this week, with each one's magnitude, place and distance.                              | `Add the Quakes Near Me widget`           |
| [Quote of the Day](widgets/quote-of-the-day/)                 | One short quote a day with its author. Another steps through more.                                                       | `Add the Quote of the Day widget`         |
| [Race Day Countdown](widgets/race-day-countdown/)             | Days to race day, or weeks of training left, with a ring of the plan done.                                               | `Add the Race Day Countdown widget`       |
| [Radio Station Picker](widgets/radio-station-picker/)         | Three popular internet radio stations for a genre you like, with a shuffle for three more.                               | `Add the Radio Station Picker widget`     |
| [Random Wikipedia Card](widgets/random-wikipedia-card/)       | One random Wikipedia article to read about, with its picture and a button for another.                                   | `Add the Random Wikipedia Card widget`    |
| [Reading Progress Ring](widgets/reading-progress-ring/)       | Pages read of your book as a ring, and how many a day you need to finish on time.                                        | `Add the Reading Progress Ring widget`    |
| [Recovery Check-in](widgets/recovery-check-in/)               | Rate sleep, soreness and energy, and get a plain call for the day: Train hard, Go easy or Rest day.                      | `Add the Recovery Check-in widget`        |
| [Repo Pulse](widgets/repo-pulse/)                             | Stars, open issues and the last commit of two public GitHub repos, with tabs to switch.                                  | `Add the Repo Pulse widget`               |
| [Sales Today](widgets/sales-today/)                           | Today's Shopify sales and orders, a chart by hour or day, and the orders still to fulfil.                                | `Add the Sales Today widget`              |
| [Saved Places Go](widgets/saved-places-go/)                   | How far your saved places are and which way, with directions a tap away.                                                 | `Add the Saved Places Go widget`          |
| [Savings Jar](widgets/savings-jar/)                           | A jar that fills as you add money toward a goal, with what is left to save.                                              | `Add the Savings Jar widget`              |
| [School Break Countdown](widgets/school-break-countdown/)     | Days to the next school break for one region, with a ring of the term gone.                                              | `Add the School Break Countdown widget`   |
| [School Run Outfit](widgets/school-run-outfit/)               | What a child wears for the next school run, from the forecast where you are.                                             | `Add the School Run Outfit widget`        |
| [Series Watch Tracker](widgets/series-watch-tracker/)         | How far you are through a series and what is next, with a Watched button.                                                | `Add the Series Watch Tracker widget`     |
| [Service Status Board](widgets/service-status-board/)         | Is anything you rely on down right now: each service's status from its public status page.                               | `Add the Service Status Board widget`     |
| [Set and Rep Counter](widgets/set-rep-counter/)               | Counts your reps and sets through today's lifts, with a live rest timer between sets.                                    | `Add the Set and Rep Counter widget`      |
| [Sheets KPI Tile](widgets/sheets-kpi-tile/)                   | A key number from your Google Sheet, with its change and a line of how it got there.                                     | `Add the Sheets KPI Tile widget`          |
| [Shopping List](widgets/shopping-list/)                       | What's still to get from your Todoist shopping project, with Done on each item to tick it off at the shop.               | `Add the Shopping List widget`            |
| [Show HN Spotlight](widgets/show-hn-spotlight/)               | A new, well voted Show HN project from Hacker News in the spotlight, with its points and comments.                       | `Add the Show HN Spotlight widget`        |
| [Shutdown Checklist](widgets/shutdown-checklist/)             | End-of-day steps to tick, with a ring of how many are done. The ticks start again each morning.                          | `Add the Shutdown Checklist widget`       |
| [Site Uptime Ping](widgets/site-uptime-ping/)                 | Whether your site is up, as a big Up or Down, with its response time and the last checks.                                | `Add the Site Uptime Ping widget`         |
| [Slack Catch-up](widgets/slack-catch-up/)                     | What happened since yesterday in your busiest Slack channels, one line each by Claude.                                   | `Add the Slack Catch-up widget`           |
| [Slack Mentions](widgets/slack-mentions/)                     | The latest Slack messages that mention you or are sent to you, newest first.                                             | `Add the Slack Mentions widget`           |
| [Slide Nine](widgets/slide-nine/)                             | An eight-tile sliding puzzle. Tap a tile next to the gap to slide it, and Shuffle for a new board.                       | `Add the Slide Nine widget`               |
| [Solstice Countdown](widgets/solstice-countdown/)             | Days to the next solstice or equinox in a ring, with how much daylight you gained or lost today.                         | `Add the Solstice Countdown widget`       |
| [SomaFM Last Tracks](widgets/somafm-last-tracks/)             | What your SomaFM station just played, newest first, with two stations to switch between.                                 | `Add the SomaFM Last Tracks widget`       |
| [Space Picture Today](widgets/space-picture-today/)           | Today's top space story with its picture, from the Spaceflight News feed.                                                | `Add the Space Picture Today widget`      |
| [Spotify Now Playing](widgets/spotify-now-playing/)           | The song or episode playing on your Spotify, who it is by and how far in.                                                | `Add the Spotify Now Playing widget`      |
| [Stack Four](widgets/stack-four/)                             | Four in a row against a quick bot, with the running score.                                                               | `Add the Stack Four widget`               |
| [Standup Notes](widgets/standup-notes/)                       | What you did on the last workday: pull requests merged and issues moved, ready to read out at standup.                   | `Add the Standup Notes widget`            |
| [Star Chart](widgets/star-chart/)                             | Stars for a child's good jobs, filling in one by one until the reward.                                                   | `Add the Star Chart widget`               |
| [Starter Feeder](widgets/starter-feeder/)                     | Hours since you fed your sourdough starter, in a ring that fills as it gets hungry, with a Fed button.                   | `Add the Starter Feeder widget`           |
| [Step Snake](widgets/step-snake/)                             | A snake game on a 10 by 10 board, one step per tap. Eat the dot to grow and keep clear of your tail.                     | `Add the Step Snake widget`               |
| [Steps Log](widgets/steps-log/)                               | Today's steps against a daily goal, added by hand, with the last 7 days.                                                 | `Add the Steps Log widget`                |
| [Stock Watch](widgets/stock-watch/)                           | A few stocks with price and day change in green or red, and a line over 1 day or 1 month.                                | `Add the Stock Watch widget`              |
| [Subscriptions Total](widgets/subscriptions-total/)           | What your subscriptions cost a month or a year, and which one renews next.                                               | `Add the Subscriptions Total widget`      |
| [Sunscreen Timer](widgets/sunscreen-timer/)                   | How strong the sun is where you are, and a countdown to your next coat of sunscreen.                                     | `Add the Sunscreen Timer widget`          |
| [Surf and Sea Check](widgets/surf-and-sea-check/)             | How big the waves are at your beach now or tomorrow, with the period and water temperature.                              | `Add the Surf and Sea Check widget`       |
| [Synonym Match](widgets/synonym-match/)                       | A word and four answers: pick the one that means the same, with a running score.                                         | `Add the Synonym Match widget`            |
| [Tap Flashcards](widgets/tap-flashcards/)                     | Learn a small deck of flash cards: flip each card, then mark it known or see it again soon.                              | `Add the Tap Flashcards widget`           |
| [Team Next Game](widgets/team-next-game/)                     | Who your football team plays next and when, in your time zone, with a countdown to kick-off.                             | `Add the Team Next Game widget`           |
| [Ticker Sparkline](widgets/ticker-sparkline/)                 | Where one stock or index stands today: its price, its change in green or red, and its line for the day or the month.     | `Add the Ticker Sparkline widget`         |
| [Tide Times](widgets/tide-times/)                             | When the tide turns next at one US station, and how high, with the day's tide curve.                                     | `Add the Tide Times widget`               |
| [Time Progress Bars](widgets/time-progress-bars/)             | How much of today, this week, this month and this year has gone, as percents and bars.                                   | `Add the Time Progress Bars widget`       |
| [Times Table Grid](widgets/times-table-grid/)                 | Times table questions with four answers. Each right answer fills its cell in a 10 by 10 table.                           | `Add the Times Table Grid widget`         |
| [Todoist Today](widgets/todoist-today/)                       | Your Todoist tasks for today and late ones, with Done on each and a ring of today's progress.                            | `Add the Todoist Today widget`            |
| [Tonight on TV](widgets/tonight-on-tv/)                       | What is on TV tonight in prime time, with the next start time big and the shows to come.                                 | `Add the Tonight on TV widget`            |
| [Top Albums Chart](widgets/top-albums-chart/)                 | Apple Music's most played albums in your country, ranked, with covers.                                                   | `Add the Top Albums Chart widget`         |
| [Top Podcasts Chart](widgets/top-podcasts-chart/)             | The 10 most popular shows on Apple Podcasts in one country, ranked, with their covers.                                   | `Add the Top Podcasts Chart widget`       |
| [Topic Morning Digest](widgets/topic-morning-digest/)         | Three headlines on your topic each morning, with their sources.                                                          | `Add the Topic Morning Digest widget`     |
| [Travel Docs Expiry](widgets/travel-docs-expiry/)             | Which travel document runs out first, and how many months it has left.                                                   | `Add the Travel Docs Expiry widget`       |
| [Travel Money Cheat Sheet](widgets/travel-money-cheat-sheet/) | What 1, 5, 10 and 50 in the local money come to in yours, with a swap for the other way.                                 | `Add the Travel Money Cheat Sheet widget` |
| [Trello Due This Week](widgets/trello-due-this-week/)         | Your Trello cards due this week, nearest first, with the late ones marked in red.                                        | `Add the Trello Due This Week widget`     |
| [Trending on Wikipedia](widgets/trending-on-wikipedia/)       | What people read most on English Wikipedia yesterday, top 10 with their views.                                           | `Add the Trending on Wikipedia widget`    |
| [Trip Countdown](widgets/trip-countdown/)                     | Days to your next trip from your calendar, with its name and dates.                                                      | `Add the Trip Countdown widget`           |
| [Trip Spend Tally](widgets/trip-spend-tally/)                 | Tap in what you spend on a trip and see the total against your budget, day by day. It turns red when you go over.        | `Add the Trip Spend Tally widget`         |
| [Trivia Four Choice](widgets/trivia-four-choice/)             | One trivia question, four answers and your running score. Tap to answer, then Next.                                      | `Add the Trivia Four Choice widget`       |
| [Unread Mail Digest](widgets/unread-mail-digest/)             | Your unread mail summed up by Claude in three lines, and the one to answer first.                                        | `Add the Unread Mail Digest widget`       |
| [Use It Up](widgets/use-it-up/)                               | A dinner idea from the staples you usually have in, with which ones it uses.                                             | `Add the Use It Up widget`                |
| [Waiting On Replies](widgets/waiting-on-replies/)             | Mail you sent that nobody has answered, with who and how long you've waited, oldest first.                               | `Add the Waiting On Replies widget`       |
| [Walk Minutes Log](widgets/walk-minutes-log/)                 | Minutes walked this week against a weekly goal, logged with one tap after each walk.                                     | `Add the Walk Minutes Log widget`         |
| [Water Glasses](widgets/water-glasses/)                       | Glasses of water today against a daily goal, with a ring that fills as you drink.                                        | `Add the Water Glasses widget`            |
| [Weather Here Now](widgets/weather-here-now/)                 | How warm it is where you are and whether it will rain, with the next 12 hours.                                           | `Add the Weather Here Now widget`         |
| [Weekend Sports Preview](widgets/weekend-sports-preview/)     | When your teams play this weekend, with kick-off times, the next game first.                                             | `Add the Weekend Sports Preview widget`   |
| [Weekly Split Planner](widgets/weekly-split-planner/)         | Which workout of your split is up today, with Done to move on to the next one.                                           | `Add the Weekly Split Planner widget`     |
| [Weekly Volume Chart](widgets/weekly-volume-chart/)           | Sets logged this week per muscle group, each against its weekly goal, logged with a tap.                                 | `Add the Weekly Volume Chart widget`      |
| [Featured Article](widgets/wikipedia-featured-article/)       | Today's featured article on English Wikipedia: its picture, title and the gist in a few sentences.                       | `Add the Featured Article widget`         |
| [Windowsill Sprout](widgets/windowsill-sprout/)               | A plant in a pot that grows a little each day you water it, from seed to bloom.                                          | `Add the Windowsill Sprout widget`        |
| [Word Clock](widgets/word-clock/)                             | The time in plain words, in five minute steps, with the hour in colour. A tap shows the digits.                          | `Add the Word Clock widget`               |
| [Word of the Day](widgets/word-of-the-day/)                   | A new word each day for your level, with its meaning hidden until you tap Reveal.                                        | `Add the Word of the Day widget`          |
| [Workout Streak Calendar](widgets/workout-streak-calendar/)   | Your workout streak, with this month as dots that fill in on the days you trained.                                       | `Add the Workout Streak Calendar widget`  |
| [World Clocks](widgets/world-clocks/)                         | Local time in up to 4 cities, with day or night and how far ahead or behind each one is.                                 | `Add the World Clocks widget`             |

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
