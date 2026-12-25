# Color It

A personal tracking app in which people record each day of their life as one coloured cell and see a whole year at a glance.

## Language

**Tracker**:
A named, open-ended record of one aspect of a person's life, such as "Coffee Tracker". It belongs to one person and is not tied to a particular year.
_Avoid_: Habit, page, chart

**Option**:
One possible answer within a Tracker, made of a colour and a label, such as "2 cups" or "Day off". Options do not necessarily form a scale.
_Avoid_: Category, level, status

**Legend**:
The full set of Options belonging to a Tracker, shared across all its years.
_Avoid_: Palette, key, categories

**Mark**:
The single Option chosen for one calendar day in a Tracker. A day has at most one Mark, and a day in the future has none.
_Avoid_: Entry, log, check-in

**Empty Day**:
A day with no Mark, meaning nothing was recorded. It is distinct from a day marked with an Option such as "None".
_Avoid_: None, zero, default

**Year Grid**:
One calendar year of a Tracker, with months as columns and days of the month as rows.
_Avoid_: Calendar, table, year tracker

**Archived Option**:
An Option that can no longer be chosen for new Marks but still colours the existing Marks that use it. An Option removed before any Mark uses it disappears, unless a Mark made offline with it arrives later.
_Avoid_: Deleted option, hidden option

**Archived Tracker**:
A Tracker put away from the main list with its Marks intact, which can be restored or permanently deleted.
_Avoid_: Deleted tracker, inactive tracker

**Template**:
A ready-made Tracker name and Legend offered as a starting point. A Tracker created from it is independent of it.
_Avoid_: Preset, default tracker
