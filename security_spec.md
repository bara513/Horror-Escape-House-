# Security Specification — بيت الجدة (Granny Horror Escape)

1. **Authentication & Verification**:
   - All authenticated user writes require Google Sign-In (`email_verified == true`).
   - Guest mode (`المتابعة بدون حساب`) stores progress locally in `localStorage` without writing to Firestore.

2. **User Profiles (`/users/{userId}`)**:
   - Owner-only `get`, `create`, and `update`. Public listing disabled (`allow list: if false`).
   - Zero PII (no email, phone, or address stored).
   - Server-time validation (`updatedAt == request.time`).
   - Economy invariant (`winsBalance`): increases only by `+1` per recorded escape (`totalEscapes` `+1`), or decreases by the exact catalog price (`1`, `2`, or `3`) per single new shop item unlocked (`hijab`, `perk_speed`, `perk_backpack`, `perk_starter_vase`, `skin_crimson`, `skin_hazmat`, `skin_shadow`). Equipped flags require item ownership.

3. **Co-op Online Rooms (`/rooms/{roomId}`)**:
   - Waiting rooms (`status == 'waiting'`) are discoverable via `allow list`.
   - Creating a room requires `hostUid == request.auth.uid`, `status == 'waiting'`, `playerCount == 1`, and `outcome == 'none'`.
   - Terminal State Lock: finished rooms (`resource.data.status == 'finished'`) cannot be mutated.
   - Host-authoritative updates control game state, `gameMode` (`classic`, `blackout`, `turbo`, `one_day`), `peaceful` non-competitive practice/explore rooms, `micEnabled` voice toggle, door/car escape progress, missions, secret Easter egg state, and Granny synchronization; joining/leaving peers may only update `playerCount` and `updatedAt`.

4. **Room Subcollections (`/players/{playerId}`, `/events/{eventId}`, `/signals/{signalId}`)**:
   - Protected by Master Gate checks on single-document `get`/`create`/`update`/`delete` verifying parent room existence and membership.
   - `allow list` rules avoid `get()`/`exists()` calls and strictly enforce `resource.data` relational predicates (`resource.data.roomId == roomId` for `players` & `events`, `resource.data.targetUid == request.auth.uid` for `signals`).
   - Players can write only their own pose/skin/cage document (`request.auth.uid == playerId`).
   - Events are immutable append-only records (`allow update, delete: if false`) created by verified room members when the room is not finished.
   - WebRTC audio signals (`/signals/{signalId}`) can only be created when parent room `micEnabled == true` and `status != 'finished'`, read/listed by `targetUid == request.auth.uid`, and deleted once consumed by sender or recipient.

