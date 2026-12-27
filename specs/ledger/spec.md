# Ledger

Home repo: next-gen-arbiter. Code: `core/ledger.ts`, `core/actions.ts`, `server/`. The ledger is the database of one machine. It has the form that a later sync between machines needs.

### LEDGER-EVENTS: One row for each change
**Applies to:** next-gen-arbiter
**Verification:** test

Each change shall be one or more new rows with the machine, a number, the time, the type and the content. A row shall never change or go away. A row holds only the fields that changed.

**Acceptance criteria:**
- A new title → one row with the title and the time of the change
- UPDATE or DELETE on the rows → refused by the database
- Two machines that set different checks of one card → the card has both

### LEDGER-REBUILD: The state comes from the rows
**Applies to:** next-gen-arbiter
**Verification:** test

The state that is built from the rows shall be equal to the live state. A deleted thing shall stay in the rows, so that Undo can bring it back.

### LEDGER-RULES: The server applies the board rules
**Applies to:** next-gen-arbiter
**Verification:** test

A window shall only name an action. The server shall run it with the same rules as the board, and shall refuse what the rules refuse, whatever the window sends. A refused action writes no row. Config belongs to one machine and shall never be in a row.

### LEDGER-LOCAL-ONLY: Only this computer
**Applies to:** next-gen-arbiter
**Verification:** test

The server shall accept a request only from its own page on this computer.

**Acceptance criteria:**
- A change with no origin, or with the origin of another page → 403
- A request with another host name → 403, also for a read

### LEDGER-LIVE: All windows agree
**Applies to:** next-gen-arbiter
**Verification:** manual

A change in one window shall show in all other windows. When the server stops, each window shall say so, and shall connect again without a reload.

**Verification (manual):** Open two windows. Add, move, rename and delete a card in one. The other shows each change. Stop the server, and change a card: the page says that the change is not saved. Start the server: both windows show the saved data.

### LEDGER-FOLDERS: A project has a folder on each machine
**Applies to:** next-gen-arbiter
**Verification:** manual

A project can have a folder on each machine. The user shall be able to add several folders as projects in one step. The server shall refuse a folder that does not exist.

**Verification (manual):** Open "Edit board", then "Add from folders". Choose two folders and add them. Open one project and type a folder that does not exist: Arbiter refuses it.
