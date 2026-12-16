# Rebel Review

Rebel Review is a video review feed for screening editorial cuts, leaving playback timecodes, and signing off on a specific version.

[Open the hosted review feed](https://rebel-review-feed.fruitygoby7.chatgpt.site)

## Editorial workflow

1. Choose **Add a cut** and import a video into the review queue. Start a new video or select an existing one to submit a revision.
2. Screen the cut and add notes at the relevant playback timecodes.
3. Choose **Approve** to sign off on that cut or **Request changes** to turn the notes into a revision brief. Export the brief as JSON for handoff to the editor.
4. Import the revised cut under the same video. The latest version returns to **Review**, and earlier cuts and their notes remain accessible in version history.

## Storage and handoff

The browser profile stores imported footage in IndexedDB and review decisions, version history, and notes in local storage. Use the JSON export to share the revision brief with an editor. Approving a cut records an editorial decision in the browser. Publishing and media-pipeline integrations are outside the v1 workflow.

## Run locally

The static app and sample footage are checked into `dist/`. From the repository root, run `python -m http.server 8000 --directory dist` and open [localhost:8000](http://localhost:8000).

Run `node --test model.test.mjs` to verify revision ordering, retained feedback, and approval isolation between versions.
