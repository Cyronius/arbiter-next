# Runs: agent sessions on cards

A run is one session of a vendor agent (Claude or Codex) on one card. A card can have several runs, one after the other. The record of the card belongs to the card and not to the agent, so another agent can continue the work.

### RUN-START: Start an agent on a card
**Applies to:** next-gen-arbiter
**Verification:** test

The user shall start Claude or Codex on a card of a project that has a folder on this machine. The user can choose the model and a separate git branch.

**Acceptance criteria:**
- The agent works in the project folder, and the card moves from an idea or queue lane to the first work lane.
- With a separate branch, the agent works in its own git worktree on the branch `arb/<card>`, and that branch has no upstream.
- A card with an open session refuses a second start.
- A project without a folder on this machine refuses the start and says why.

### RUN-SURVIVES: A session does not depend on the server
**Applies to:** next-gen-arbiter
**Verification:** test

An agent process shall continue when the Arbiter server stops, and the server shall find it again after a restart.

**Acceptance criteria:**
- A permission question that is open before the restart can get its answer after the restart, and the agent continues.
- Steps that the agent did while the server was off are in the record one time.
- A run whose process is gone becomes “failed” and asks the user what to do.

### RUN-REST: An idle session uses no memory
**Applies to:** next-gen-arbiter
**Verification:** test

When a turn is over for 10 minutes, Arbiter shall close the process of the agent. This is not a limit on sessions.

**Acceptance criteria:**
- The run stays “idle”, and its place in the inbox does not change.
- The next message opens the same session again.

### RUN-QUESTION: Questions and permissions reach the inbox
**Applies to:** next-gen-arbiter
**Verification:** test

A question of an agent, a permission request and the end of a turn shall each put the card in the inbox.

**Acceptance criteria:**
- The user can choose an option or type an answer. The agent gets the answer as its next message.
- “Allow once”, “Always allow” and “Deny” reach the agent in the form of its own protocol.
- A permission request goes away when the process that asked it ends. A question stays.
- Several questions on one card wait in order.

### RUN-TOOLS: Only a run can use the agent tools
**Applies to:** next-gen-arbiter
**Verification:** test

The tools `note`, `ask` and `state` shall accept only the token of a run, and shall write only to the card of that run.

**Acceptance criteria:**
- A request without a token, with a wrong token, or from a web page gets 403 and writes nothing.

### RUN-RECORD: The record of a card
**Applies to:** next-gen-arbiter
**Verification:** test

Arbiter shall record user messages, answers, notes, commands with their exit code, changed files and the last message of each turn. It takes them from the output of the agent and not from its summary.

**Acceptance criteria:**
- The recorded protocol lines of Claude and Codex give the same kinds of record.
- The same output, read two times, gives one record.

### RUN-HANDOFF: Continue in another agent
**Applies to:** next-gen-arbiter
**Verification:** test

The user shall hand a card to another agent. Code builds the text for the new agent from the record, without a model, and the user can read it before the start.

**Acceptance criteria:**
- The text holds the requirement, each user message, each answered question with its answer, each decision with its reason, each failed approach with its cause, and the last state.
- When the old agent stopped without notice, the text holds its steps after the last note, and tells the new agent to write the missing notes first.
- An open question goes to the new agent.
- The text says that the record is newer than the requirement, because a requirement can name an approach that failed.
- The text tells the new agent to do the rest of the requirement now, because an old note can say “wait for the user”.

### RUN-HANDOFF-LIVE: Nothing is lost between real agents
**Applies to:** next-gen-arbiter
**Verification:** manual

**Acceptance criteria:**
- The new agent asks no question that already has an answer, does not repeat a failed approach, and completes the task.

**Verification (manual):** Run `node specs/run/live/handoff.ts`. It uses real agents and their plan limits. It runs five small tasks in four ways: Claude to Codex, Codex to Claude, Claude to Codex after a killed process, and a comparison where Codex gets only the requirement and the files. All 15 runs of the first three ways must pass.

### RUN-TERMINAL: Open the session in a terminal
**Applies to:** next-gen-arbiter
**Verification:** manual

**Acceptance criteria:**
- The session stops in Arbiter and continues in a terminal with the vendor's own resume command.
- When no terminal opens, the user gets the command.
- Arbiter says that it does not record the part in the terminal.

**Verification (manual):** Start a session, wait for the end of a turn, and select “Open in terminal”. The terminal shows the same conversation.
