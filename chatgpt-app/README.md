# The Deleometer ChatGPT App

This is a small ChatGPT Apps SDK package for The Deleometer. It runs a local MCP server at `/mcp` and serves a vanilla widget that prepares a reflective journaling workspace inside ChatGPT.

## Shape

- Archetype: `vanilla-widget`
- Server: `src/server.ts`
- Widget: `public/widget.html`
- Local MCP endpoint: `http://localhost:8787/mcp`

## Tools

- `list_deleometer_lenses`: read-only catalogue of Deleometer lens groups and all available lens titles.
- `create_reflection_workspace`: prepares the widget, selected interpretive lenses, safety notice, grounding prompts, and optional goal prompts for a journal entry.

Each selected lens includes a model-readable analysis protocol: its method, evidence to notice, required interpretive moves, guardrails, and an honest basis label. This keeps outputs recognisably tied to the chosen lens instead of collapsing them into generic psychology or self-help. See [LENS_QUALITY_AUDIT.md](./LENS_QUALITY_AUDIT.md) for the source-backed revisions and the catalogue entries that still need narrower scholarly definitions.

The tool does not call the OpenAI API itself. ChatGPT supplies the model reasoning after the MCP tool returns the structured workspace.

`create_reflection_workspace` supports `lensIds` for exact lenses, `lensGroup` for every lens in a group, `lensLimit` for a chronological subset, and `includeAllLenses: true` for the full catalogue.

## Private Alpha Privacy

The MCP server is stateless. It uses the journal entry only to prepare the requested reflection workspace and does not write entries to disk, create user profiles, or retain sessions. MCP responses use `Cache-Control: no-store`, and the tool result contains only a short entry excerpt rather than duplicating the full entry in widget metadata.

The full entry still passes through the MCP endpoint as a tool argument and remains available to ChatGPT in the conversation. Production hosting must keep request-body logging disabled and document the host, recipients, retention behavior, and user controls in a published privacy policy before public submission.

## Sync The Lens Catalogue

The ChatGPT app catalogue is generated from the Obsidian plugin source:

```bash
npm run sync:catalogue
```

This rewrites `src/deleometer-catalogue.ts` from `../main.ts`.

## Run Locally

```bash
cd chatgpt-app
npm install
npm test
npm start
```

Then expose the server through HTTPS for ChatGPT Developer Mode, for example:

```bash
ngrok http 8787
```

In ChatGPT, enable Developer Mode in Settings, create a new app, and use the tunneled URL with `/mcp` appended.

The widget domain warning in ChatGPT is safe to ignore during local Developer Mode testing. It is required for public app submission. When you have a stable HTTPS production domain, start the server with:

```bash
WIDGET_DOMAIN=https://your-production-domain.example npm start
```

Do not use a temporary ngrok URL as the submission domain unless you are only doing a temporary metadata test.

For a static widget preview during local development:

```bash
python3 -m http.server 8790 --directory public
```

Then open `http://localhost:8790/preview.html`.

## Docs Used

- https://developers.openai.com/apps-sdk/quickstart
- https://developers.openai.com/apps-sdk/build/mcp-server
- https://developers.openai.com/apps-sdk/build/chatgpt-ui
- https://developers.openai.com/apps-sdk/plan/tools
- https://developers.openai.com/apps-sdk/reference
