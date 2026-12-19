# Water Glasses

Glasses of water today against a daily goal, with a ring that fills as you drink.

- **Small:** the count in a ring, with Undo and Plus.
- **Medium:** the count, how you're doing against the time of day, and the ring.
- **Large:** adds the last 7 days as columns.
- **Extra large:** adds today's plan, one capsule per glass from 8 AM to 10 PM, and the daily amount.
- **Lock Screen:** a gauge, the count over a bar, or one line.
- **Control Center:** adds a glass.

## Setup

Change the constants at the top of the widget code, after the design system:

- `GOAL`: glasses a day (8).
- `GLASS`: the size of one glass in ml and oz (250 ml, 8 oz). The widget uses the unit your iPhone uses.

## Data

Nothing leaves your iPhone. Taps are kept in the widget's own state, and only the last 7 days are kept.
