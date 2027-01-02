# Architecture
- Store workout check-ins on their workout row, not profile preferences: this keeps creation atomic and deletion/history naturally linked.
- Offline workout records are the authoritative queue for creation and edits; sync each record in one write preserving its original date, status and check-in, avoiding duplicate pending actions.
- Use Vitest with jsdom and the existing Vite React plugin for frontend tests; never access the live backend from tests.
- Synchronize linked calendar plans atomically with database triggers on workout templates; keep free plans independent and enforce linked-plan write protection with RLS, so every client follows the same one-way rule.
