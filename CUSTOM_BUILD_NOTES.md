# OliveTin 2025.11.25-custom9 Build Notes

## Summary

This is a minimally-modified build of OliveTin 2025.11.25 that adds **environment variable configuration** for terminal settings and shell argument safety, while using custom JavaScript/CSS for UI enhancements.

## Key Features

✅ **Environment variable configuration** - Configure via Docker env vars or systemd
✅ **Custom JS/CSS support** - Minimal code changes, maximum flexibility
✅ **Horizontal scrolling terminal** - No line wrapping for long output
✅ **Configurable terminal** - Scrollback, columns, rows all adjustable
✅ **Flexible shell safety** - Choose which argument types to allow/block

## Code Modifications

**Four files** modified in the codebase:

### 1. `service/internal/executor/arguments.go`
**Change**: Read `OLIVETIN_UNSAFE_SHELL_TYPES` environment variable
**Purpose**: Configure which argument types are unsafe for shell execution
**Default behavior**: Stock OliveTin restrictions (url, email, raw_string_multiline, very_dangerous_raw_string)
**Patch file**: `allow-all-shell-types-envvar.patch`

### 2. `service/internal/httpservers/webuiServer.go`
**Change**: Read terminal env vars and expose via webUiSettings.json
**Purpose**: Pass terminal configuration to frontend
**Environment variables**: `OLIVETIN_TERMINAL_SCROLLBACK`, `OLIVETIN_TERMINAL_COLS`, `OLIVETIN_TERMINAL_ROWS`
**Patch file**: `webui-settings-envvar.patch`

### 3. `webui.dev/js/OutputTerminal.js`
**Changes**:
- Read terminal config from window.settings
- Fixed callback handling bug (then() was called even when undefined)
- Override fit() method to maintain configured column width for horizontal scrolling
**Purpose**: Apply terminal configuration and enable horizontal scrolling
**Defaults**: 10000 scrollback, 200 cols, 40 rows
**Patch file**: `terminal-config-envvar.patch`

### 4. `service/internal/executor/executor.go`
**Change**: Prevent `buildEnv()` from overriding existing parent environment variables
**Purpose**: Fix shell variable expansion in argument default values
**Fixes**: Allows `$DOMAIN`, `${HOST_PORT:-1337}`, `${CHANNELS_DVR%%:*}` to expand correctly
**Preserves**: Documented feature where arguments become uppercase environment variables
**Patch file**: `env-var-no-shadow.patch`

## Customizations (via custom.js and custom.css)

Features implemented through OliveTin's built-in customization system:

1. **Prevent action dialog auto-opening** - Removes `?action=` query parameter on page load
2. **Horizontal scrolling** - CSS styles to enable horizontal scrolling in xterm.js terminal

## Environment Variables

### Terminal Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `OLIVETIN_TERMINAL_SCROLLBACK` | `10000` | Scrollback buffer lines |
| `OLIVETIN_TERMINAL_COLS` | `200` | Terminal width (columns) |
| `OLIVETIN_TERMINAL_ROWS` | `40` | Terminal height (rows) |

### Shell Argument Safety

| Variable | Default | Description |
|----------|---------|-------------|
| `OLIVETIN_UNSAFE_SHELL_TYPES` | `url,email,raw_string_multiline,very_dangerous_raw_string` | Comma-separated list of blocked types |

**Special values**:
- Not set: Use stock OliveTin defaults
- `ALLOW_ALL`: Allow all argument types with shell:
- `url,email`: Only block url and email

## Installation

### 1. Install Package

```bash
sudo dpkg -i dist/OliveTin_linux_amd64.deb
```

### 2. Copy Custom Files

```bash
sudo mkdir -p /etc/OliveTin/custom-webui
sudo cp custom-webui-files/custom.js /etc/OliveTin/custom-webui/
sudo cp custom-webui-files/custom.css /etc/OliveTin/custom-webui/
```

### 3. Configure `/etc/OliveTin/config.yaml`

```yaml
# Enable custom JavaScript
enableCustomJs: true

# Enable custom CSS
webUiSettings:
  customCss: /custom-webui/custom.css
```

### 4. Set Environment Variables (Optional)

Create `/etc/systemd/system/OliveTin.service.d/custom.conf`:

```ini
[Service]
# Terminal configuration
Environment="OLIVETIN_TERMINAL_SCROLLBACK=15000"
Environment="OLIVETIN_TERMINAL_COLS=180"
Environment="OLIVETIN_TERMINAL_ROWS=35"

# Allow all argument types with shell
Environment="OLIVETIN_UNSAFE_SHELL_TYPES=ALLOW_ALL"
```

### 5. Restart OliveTin

```bash
sudo systemctl daemon-reload
sudo systemctl restart OliveTin
```

## Files

**Packages:**
- `dist/OliveTin_linux_amd64.deb` - Debian package for x86_64
- `dist/OliveTin_linux_arm64.deb` - Debian package for ARM64

**Custom Files:**
- `custom-webui-files/custom.js` - Custom JavaScript (dialog fix, horizontal scroll wrapper)
- `custom-webui-files/custom.css` - Custom CSS (horizontal scroll styling)

**Patch Files:**
- `custom-webui-files/allow-all-shell-types-envvar.patch` - arguments.go changes
- `custom-webui-files/terminal-config-envvar.patch` - OutputTerminal.js changes
- `custom-webui-files/webui-settings-envvar.patch` - webuiServer.go changes

**Documentation:**
- `custom-webui-files/README.md` - Installation instructions
- `custom-webui-files/ENV_VARS.md` - Environment variable reference
- `custom-webui-files/PATCH_INSTRUCTIONS.md` - How to apply patches to stock source

## Benefits of This Approach

- **Configurable without rebuilding** - Change terminal size via environment variables
- **Easy upgrades** - Reapply patches to new OliveTin versions
- **Flexible security** - Choose your own shell argument safety level
- **Minimal code changes** - Only 3 files modified
- **Clean separation** - Code changes vs customizations vs configuration

## Docker Example

```yaml
version: '3'
services:
  olivetin:
    image: your-custom-olivetin:2025.11.25-custom7
    ports:
      - "1337:1337"
    volumes:
      - ./config.yaml:/etc/OliveTin/config.yaml
      - ./custom-webui:/etc/OliveTin/custom-webui
    environment:
      - OLIVETIN_TERMINAL_SCROLLBACK=20000
      - OLIVETIN_TERMINAL_COLS=150
      - OLIVETIN_TERMINAL_ROWS=30
      - OLIVETIN_UNSAFE_SHELL_TYPES=ALLOW_ALL
```

## Testing

After installation:

1. Visit OliveTin web interface
2. Open browser console (F12):
   - Should see "OliveTin custom.js loaded"
   - Check `window.settings.TerminalScrollback` (should be your value or "10000")
3. Run an action with long output:
   - Terminal should have horizontal scrollbar for long lines
   - Scrollback should support configured number of lines
4. Modify config.yaml - action dialog should NOT auto-open
5. Verify terminal size: `window.terminal.terminal.cols` should match your setting

## Reverting

**Disable customizations:**
```yaml
enableCustomJs: false
webUiSettings:
  # customCss: /custom-webui/custom.css  # Comment out
```

**Reset to stock behavior:**
Remove environment variables from systemd or Docker config, restart OliveTin.

## Version History

- **custom11**: Skip adding variable references to environment - let shell handle all expansion including undefined vars
- **custom10**: Fixed environment variable expansion in argument default values - prevents shadowing parent environment
- **custom9**: Fixed horizontal scrolling by overriding fit() to maintain configured column width
- **custom8**: Fixed JavaScript callback bug in OutputTerminal.js that caused terminal write errors
- **custom7**: Added environment variable configuration for terminal and shell safety
- **custom6**: Reverted to stock webui files, moved customizations to custom.js/custom.css
- **custom5**: Fixed horizontal scrolling with wrapper approach
- **custom4**: First build with minimal code changes approach
