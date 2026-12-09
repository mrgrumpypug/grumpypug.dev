# Windows overlay scaffold

The native shell creates two transparent always-on-top Tauri v2 windows. The canvas covers the primary monitor and passes input through to the host app. The smaller HUD owns its controls. Drag its wordmark to move it. Selecting Annotate temporarily captures pointer input on the canvas. Completing a circle or pressing Escape restores click-through. Close on the HUD exits both windows.

Both windows import the React components from `web/src/overlay` and the same authored sample tutorials. A same-origin BroadcastChannel carries step and mode changes. The guide advances with a HUD button. Native host-app observation, global hotkeys and automatic MCP process launch remain future desktop integration work. The native stub does not run inside the published site.

## Local Windows build

Install Tauri v2's Windows prerequisites, including Rust's MSVC toolchain, Microsoft C++ Build Tools, the Windows SDK, Node.js and WebView2. In PowerShell, from the repository root:

```powershell
npm ci
cd desktop-tauri
npm ci
npm run tauri dev
```

For a release executable and NSIS installer, use `npm run tauri build` from this folder. Artifacts appear in `src-tauri/target/release`. To compile just the desktop React entry, use `npm run build`.

The two window roles come from the native window labels, so the static build needs only one HTML entry point. Desktop colors use CSS custom properties with native fallback fonts when working offline.
