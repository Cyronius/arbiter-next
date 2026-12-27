# Board

Home repo: next-gen-arbiter. Code: `web/` and the shared rules in `core/`. The data comes from the server (`specs/ledger/spec.md`). `npm run demo` starts the board with invented data and saves nothing.

### BOARD-LANES: Lanes are configurable
**Applies to:** next-gen-arbiter
**Verification:** manual

Each board shall have its own ordered lanes. A lane has a name, a kind, guidance for the agent, a role, a card limit and entry checks. Arbiter ships default lanes with guidance.

**Verification (manual):** Click a lane name. Change its name, guidance and position, and add a lane. The board shows each change, and the change is there after a reload.

### BOARD-LANE-LIMIT: Card limits
**Applies to:** next-gen-arbiter
**Verification:** test

A card limit is optional, and no shipped lane has one. When a lane is at its limit, the board shall refuse a new card, unless the user overrules it. The history of the card shall record the overrule.

### BOARD-LANE-CHECKS: Entry checks
**Applies to:** next-gen-arbiter
**Verification:** test

When a card moves forward, the board shall refuse the move if an entry check is not complete, unless the user overrules it. A move back needs no checks.

### BOARD-LANE-EDIT: Valid lanes
**Applies to:** next-gen-arbiter
**Verification:** test

A board shall keep at least one queue, one work and one done lane. The board shall not delete a lane that holds cards.

### BOARD-OWNS-PROJECTS: One board for each project
**Applies to:** next-gen-arbiter
**Verification:** test

A project shall be on exactly one board. When a project moves, each card shall go to a lane of the same kind. If no such lane exists, nothing moves until the user chooses a lane.

### BOARD-CONFIG: Board settings
**Applies to:** next-gen-arbiter
**Verification:** manual

"Edit board" shall open one page for the name, projects and lanes of a board. These settings sync with the board.

**Verification (manual):** Click "Edit board". Change the name, add a project and open a lane. The board shows each change.

### BOARD-PROJECT-CONFIG: Project settings
**Applies to:** next-gen-arbiter
**Verification:** test

The user shall be able to rename, move and delete a project, and change its symbol. A deleted project takes its cards with it, and an undo shall bring back both. A board with projects cannot be deleted.

### BOARD-CONFIG-MACHINE: Config of one machine
**Applies to:** next-gen-arbiter
**Verification:** test

Config shall belong to one machine and shall not be part of the board data. It holds the Arbiter Agent, the permission rules and the theme. The machine name comes from Tailscale, and the user cannot change it here.

One table shall list the rules of the user and all default rules, each with one choice: Allow, Ask or Never. The user shall be able to delete an own rule, and to put a default rule back.

**Acceptance criteria:**
- A changed default is marked as changed. The default choice removes the mark.
- The same rule cannot be in the table two times.
- The default rules are the 10 safety tags and the 16 permission tags of the action classifier.
- A safety rule can be Ask or Never. Allow → refused, also when it comes from saved data.

### BOARD-ARBITER-AGENT: Arbiter Agent
**Applies to:** next-gen-arbiter
**Verification:** test

The user shall be able to choose the agent that plans the work, and to add one: a command on this machine, or an OpenAI-compatible server with an address and an optional API key. Each agent has an optional model. Config shall never save an API key as plain text.

**Acceptance criteria:**
- `192.168.1.20:8080` → `http://192.168.1.20:8080/v1`
- Text that is not an http or https address → refused
- When the chosen agent is deleted, the first agent takes its place

### BOARD-SESSIONS: No limit on sessions
**Applies to:** next-gen-arbiter
**Verification:** test

Arbiter shall not limit the number of sessions on a machine or for an agent. The user works on 20 to 30 projects at the same time on 4 machines. The machine page shows the number of sessions of each agent.

**Acceptance criteria:**
- All cards on a machine that do not wait for the user have a session.
- The shipped lanes accept 30 more cards.

### BOARD-COMMAND-RULE: Command rules
**Applies to:** next-gen-arbiter
**Verification:** test

An allowed command shall name only command words, such as `sudo apt` or `sudo apt update`. It covers these words with any flags and arguments after them. A rule with Ask or Never can also name flags.

An allowed command shall skip the safety question for the safety tags that the command words alone cause. When flags or arguments add another safety tag, Arbiter shall ask. The classifier is not connected yet, so this part has no test.

**Acceptance criteria:**
- `sudo apt` covers `sudo apt update -y`, but not `sudo apt-get update`
- `git status` does not cover `git status && rm -rf x`, or a line with a redirect
- Never for `git push --force origin main` also matches when it is the second command of a line
- A rule with Allow is saved without its flags. The dialog shows what it covers, and warns about a word that can run any program

### BOARD-LOCATION-RULE: Locations extend the sandbox
**Applies to:** next-gen-arbiter
**Verification:** manual

A location with Allow shall give an agent the same access to the files there as to the files of its project. It shall not allow a command or a tool: all other rules still apply there. A location with Never shall block access. Arbiter gives the allowed locations to each agent when it starts, so the user sets them one time for all agents.

**Verification (manual):** Add a folder outside the project as a location with Allow. Start each agent. It can change a file there without a question, and `git push` from that folder still follows its own rule.

### BOARD-SCROLL: Lane names stay in place
**Applies to:** next-gen-arbiter
**Verification:** manual

The bar, the menu, the board controls and the lane names shall stay in place. With lanes, each lane scrolls its own cards. With rows, only the rows scroll.

**Verification (manual):** Make the window low, and scroll a lane and the rows in each theme.

### BOARD-NAVIGATION: Menu and highlight
**Applies to:** next-gen-arbiter
**Verification:** manual

The left menu holds Dashboard, Inbox, Machines and Config. On a phone, it is at the bottom. The bar holds the boards. Only the open page is highlighted, and a page change fades. The Arbiter logo opens the dashboard.

**Verification (manual):** Click each button in the menu and the bar. Only that button is highlighted.

### BOARD-DASHBOARD: All machines and agents
**Applies to:** next-gen-arbiter
**Verification:** test

The dashboard shall show the active work of all machines on one page, with equal weight for each machine. The user shall be able to group the work by machine, agent, project, board, stage or status, or to see it by last change. It shall highlight a card only when a question waits for the user.

**Acceptance criteria:**
- Active work is a card with a question, or a card in a work, check or user lane.
- Cards with a question come first, oldest first.
- An answered question removes the highlight.

### BOARD-LIMITS: Agent limits
**Applies to:** next-gen-arbiter
**Verification:** test

The dashboard shall show each limit of each agent, with the use, the time to the reset, and a warning when the agent will run out before the reset. An agent that reports no limit shall say so.

**Acceptance criteria:**
- 62% used, 170 of 300 minutes passed → runs out in 104 minutes
- 41% used, 4 of 7 days passed → no warning
- 100% used → used up now
- Less than 5% of the time passed → no warning

### BOARD-MACHINES: Machines
**Applies to:** next-gen-arbiter
**Verification:** test

The user shall be able to see each machine with its number of sessions, CPU, GPU, memory and free disk space, and to add or remove a machine. The number of sessions includes the sessions that Arbiter did not start. A sleeping machine shall not show an old CPU, GPU or memory value.

**Acceptance criteria:**
- Memory or GPU memory at 90% or more, CPU at 90% or more, or a disk with less than 10% free → a warning
- A machine with active cards cannot be removed
- A device without Arbiter cannot be added

### BOARD-VIEWS: Board and list
**Applies to:** next-gen-arbiter
**Verification:** test

The user shall be able to switch each board between a board view and a list view. The board view shows lanes only, or lanes with one row for each project, agent or machine. The list view shows the same cards by last change, or in groups by project, agent, machine, lane or status. The choice of board or list, and the grouping, shall stay in the browser and shall not be board data.

**Acceptance criteria:**
- The recent list shows the card with the last change first.
- A move, an answer or an edit is a change.

### BOARD-FILTER: Filter and search
**Applies to:** next-gen-arbiter
**Verification:** test

The board view, the list view and the dashboard shall have the same filter and search. The page shall say how many cards are shown and how many hidden questions wait for the user. A lane shall count its hidden cards, because its limit still applies to them.

**Acceptance criteria:**
- Two choices in one group (Claude, Codex) show the cards of both.
- Choices in different groups (Claude, atlas) show only cards that match all groups.
- Each search word must occur in the card. Capital letters and accents do not matter.

### BOARD-INBOX: One inbox
**Applies to:** next-gen-arbiter
**Verification:** test

The inbox shall show the open questions from all boards, oldest first. An answer shall remove the question and apply its result to the card.

### BOARD-THEMES: Twelve themes
**Applies to:** next-gen-arbiter
**Verification:** manual

Each machine shall have one theme for all boards: Daybreak (default), Night Line, Quilt, Stained Glass, Moonrise, Ember, Gatework, The Pass, Quiet, Overworld, Fog or E-Paper. Every theme shall show the same facts and functions, in each board view and in the list view. The theme list in Config shows the open board in each theme.

**Verification (manual):** Open Config and choose each theme. Look at lanes, rows and the list. All cards, limits and questions stay visible.

### BOARD-THEME-CONTRAST: Readable text
**Applies to:** next-gen-arbiter
**Verification:** test

Text on lanes, cards, panels and buttons shall have a contrast of at least 4.5:1 in every theme, for 3 to 10 lanes and all project colors.
