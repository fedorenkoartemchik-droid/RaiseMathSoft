# Testing RaiseMath with Playwright MCP

[Playwright MCP](https://playwright.dev/docs/getting-started-mcp) lets an AI client (Claude Code, Claude Desktop,
VS Code, Cursor…) drive a real browser. This folder gets the single-file edition of RaiseMath, the one that runs
inside Claude, ready to test that way on your own machine.

| File | What it is |
|------|------------|
| `claude-stub.js` | Init script that stands in for Claude inside the test browser, so Bob and file saving work. **Not Claude:** Bob's answers are canned (built from his own tools' numbers) and a banner on the page says so. |
| `test-plan.md` | The prompt to give your AI client: 7 steps with the values to expect. |

You need Node.js 18 or newer and Google Chrome (Playwright MCP drives Chrome by default).

## 1. Run the app

```bash
npm ci
npm run test:mcp:serve      # builds dist-single/index.html and serves it on http://localhost:4173
```

Leave it running.

## 2. Add Playwright MCP to your client, with the stub

The stub has to be given by absolute path. From the repository root, `echo "$PWD/testing/playwright-mcp/claude-stub.js"`
prints it. `0.0.83` is the version this kit was checked with; `@latest` also works.

**Claude Code**

```bash
claude mcp add playwright -- npx @playwright/mcp@0.0.83 --isolated --init-script "$PWD/testing/playwright-mcp/claude-stub.js"
```

**Claude Desktop, Cursor, Windsurf and most others** (the client's MCP settings file):

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@0.0.83", "--isolated", "--init-script", "/ABSOLUTE/PATH/TO/raisemath/testing/playwright-mcp/claude-stub.js"]
    }
  }
}
```

**VS Code**

```bash
code --add-mcp '{"name":"playwright","command":"npx","args":["@playwright/mcp@0.0.83","--isolated","--init-script","/ABSOLUTE/PATH/TO/raisemath/testing/playwright-mcp/claude-stub.js"]}'
```

Restart the client so it picks up the server. `--isolated` starts each session with a clean browser profile.

Optional: add `--device "iPhone 15"` to test the phone layout, or `--headless` to hide the browser window.

## 3. Run the test

Open `test-plan.md`, copy everything below the line, and paste it into your client. It reports PASS or FAIL for each
step, with what it saw.

## What this does and doesn't cover

- **Covered:** the page itself (forecast, the break-even and "Spend less" fixes, the Excel export, the one-pager, the
  slide rewrite) and Bob's wiring to his tools and to file saving.
- **Not covered:** Claude's real answers (use the published artifact for that), and the hosted site's sign-in, sessions
  and rate limits. Those need the server; they are covered by `npm test` and the PR's end-to-end checks.
- Without the `--init-script` flag the page still works; Bob's free-text box then asks you to sign in, which is
  expected in a plain browser.
