# Test Log

Invariants and success criteria that must never be violated.
Each entry represents a property of the system that has been verified and must remain true.

## Invariants

- Site builds successfully with `npm run build`
- All expected pages are generated: home, articles index, projects, individual articles
- CSS is copied to output as a passthrough
- The pi-gui page builds at `/en/pi-gui/` with the product name from `src/_data/piGui.json`, six stage headings, six feature headings and links to the playbook, upstream pi-gui, pi and the fork
- Only the pi-gui page loads `css/pi-gui.css`; the home pages load `css/style.css` only
- `src/img/pi-gui/` holds exactly the seven page images, each shown at half its pixel size with alt text
- The English, Latvian and French home pages link to the pi-gui page
- A screenshot capture never contains the user's login name, home path or git identity
