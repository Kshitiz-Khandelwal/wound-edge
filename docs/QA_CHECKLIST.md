# QA Checklist (`docs/QA_CHECKLIST.md`)

- [ ] Landing page loads at `http://localhost:3000` with Two-Crossing-Bandages logo and `Open Workspace` CTA.
- [ ] All 6 Wikimedia Commons assets load locally from `/assets/...` with zero external hotlinks.
- [ ] Scroll-driven healing story transitions cleanly across all 5 stages and supports click selection + `prefers-reduced-motion`.
- [ ] Sidebar expands/collapses on desktop (`272px` ↔ `76px`), collapses on tablet, and uses drawer + bottom bar on mobile.
- [ ] Demo Role Switcher cleanly switches between `Reviewer` and `Patient` dashboard experiences.
- [ ] Uploading an image in `/assessment` displays the actual image preview, filename, dimensions, and `Remove / Replace` control, and carries through to `/review`.
- [ ] `ImageCanvas` supports `Original`, `Mask`, `Overlay`, `Opacity`, `Split view`, `Zoom in/out`, and `Reset zoom`.
- [ ] Uncalibrated continuation displays `"Physical area unavailable"` and pixel area (`px²`) only.
- [ ] `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass with exit code 0.
