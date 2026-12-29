# OliveTin Custom WebUI Files

This directory contains custom JavaScript and CSS files for OliveTin customization.

## Installation

1. Copy these files to your OliveTin configuration directory:

```bash
sudo mkdir -p /etc/OliveTin/custom-webui
sudo cp custom.js /etc/OliveTin/custom-webui/
sudo cp custom.css /etc/OliveTin/custom-webui/
```

2. Update your `/etc/OliveTin/config.yaml`:

```yaml
# Enable custom JavaScript
enableCustomJs: true

# Enable custom CSS
webUiSettings:
  customCss: /custom-webui/custom.css
```

3. Restart OliveTin:

```bash
sudo systemctl restart OliveTin
```

## What These Customizations Do

### custom.js

1. **Prevents action dialog auto-opening** - Removes the `?action=` query parameter that causes dialogs to auto-open when config changes
2. **Configures xterm.js terminal** - Sets scrollback to 10,000 lines and resizes terminal to 200 columns x 40 rows
3. **Wraps terminal in scrollable container** - Enables horizontal scrolling for long lines that exceed terminal width

### custom.css

1. **Horizontal scrolling styling** - CSS to support the scrollable wrapper around the xterm terminal
2. **Terminal container styling** - Ensures proper flex-grow and overflow behavior

## Benefits of This Approach

- **Zero code modifications** - Stock OliveTin codebase remains unchanged
- **Easy upgrades** - When upgrading OliveTin, just re-enable the custom files
- **Easy to disable** - Just set `enableCustomJs: false` in config.yaml
- **Maintainable** - All customizations in one place

## Backend Modification Required

One backend code modification is required to allow all argument types with `shell:` execution. This cannot be done via JavaScript/CSS as it's a backend security check.

**You have two options:**

### Option 1: Use Pre-Built Package (Easiest)
The provided `.deb` package already has this modification applied. Just install and configure the custom files above.

### Option 2: Apply Patch to Stock Source
If you prefer to build from stock OliveTin source, apply the provided patch file:

```bash
# In OliveTin source directory
patch -p0 < allow-all-shell-types.patch
# Then build normally
```

See [PATCH_INSTRUCTIONS.md](PATCH_INSTRUCTIONS.md) for detailed patching instructions.
