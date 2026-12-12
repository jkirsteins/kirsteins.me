# Test Log

Invariants and success criteria that must never be violated.
Each entry represents a property of the system that has been verified and must remain true.

## Invariants

- Site builds successfully with `npm run build`
- All expected pages are generated: home, articles index, projects, individual articles
- CSS is copied to output as a passthrough
- The pi-gui page builds at `/en/pi-gui/` with the product name from `src/_data/piGui.json`. Its hero points to two lead sections of equal rank, "An AI-Native SDLC, Built In" (`#sdlc`) and "Whole Epics, Run as Workflows" (`#workflows`), each with three features, followed by the six playbook stages, the supporting features and links to the playbook, upstream pi-gui, pi and the fork
- Only the pi-gui page loads `css/pi-gui.css`; the home pages load `css/style.css` only
- `src/img/pi-gui/` holds exactly the nine page images, each shown at half its pixel size with alt text and placed after its feature heading: `hero.webp`, `task-kind.webp`, `question-card.webp`, `design-approval.webp`, `workflow-plan.webp`, `workflow-board.webp`, `workflow-leads.webp`, `backlog.webp` and `mcp-servers.webp`
- The pi-gui page is unlisted: no other built page links to it, the build makes no sitemap or feed, and only the pi-gui page has `<meta name="robots" content="noindex">`
- A screenshot capture never contains the user's login name, home path or git identity
