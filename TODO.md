# Scorekeeper TODO

## Next
- [ ] Redesign room sync (one record per document, globally unique IDs). Design first.
- [ ] Host previews on another address than the live app

## In Progress

## Completed

- [x] Duplicate players, games and matches from a double tap
- [x] Add matches to a game night after it has started
- [x] Phase 10 scoring
- [x] Who went out first, per round

### Gitea sync support ✅
- [x] `types.ts` — added `provider: 'github' | 'gitea'` and `baseUrl?: string` to `SyncConfig`;
  backfill shim for configs saved before this change
- [x] `github.ts` — refactored in-place; unified adapter for both providers.
  Added `validateSyncConfig()`. `syncToGitHub` / `syncFromGitHub` / `testConnection` work for
  both GitHub and Gitea unchanged API surface.
- [x] `Settings.ts` — provider pill toggle (GitHub | Gitea); Base URL field shown only
  when Gitea selected; PAT label → "API Key" for Gitea; hints updated.
- [x] `main.css` — `.provider-toggle` / `.provider-btn` styles added

## Notes
- Gitea Contents API:
  - GET  `{baseUrl}/api/v1/repos/{owner}/{repo}/contents/{path}?ref={branch}`
  - PUT  `{baseUrl}/api/v1/repos/{owner}/{repo}/contents/{path}`
    body: `{ message, content (base64), sha (required for updates), branch }`
  - Auth: `Authorization: token {apiKey}` (identical format to GitHub)
