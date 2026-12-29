# Environment Variable Configuration

This build supports configuration via environment variables instead of hard-coded values.

## Terminal Configuration

Configure xterm.js terminal appearance:

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `OLIVETIN_TERMINAL_SCROLLBACK` | `10000` | Number of lines to keep in scrollback buffer |
| `OLIVETIN_TERMINAL_COLS` | `200` | Terminal width in columns |
| `OLIVETIN_TERMINAL_ROWS` | `40` | Terminal height in rows |

### Examples:

**Systemd** (`/etc/systemd/system/OliveTin.service.d/override.conf`):
```ini
[Service]
Environment="OLIVETIN_TERMINAL_SCROLLBACK=20000"
Environment="OLIVETIN_TERMINAL_COLS=150"
Environment="OLIVETIN_TERMINAL_ROWS=30"
```

Then reload: `sudo systemctl daemon-reload && sudo systemctl restart OliveTin`

**Docker** (`docker-compose.yml`):
```yaml
services:
  olivetin:
    image: your-olivetin-image
    environment:
      - OLIVETIN_TERMINAL_SCROLLBACK=20000
      - OLIVETIN_TERMINAL_COLS=150
      - OLIVETIN_TERMINAL_ROWS=30
```

**Docker CLI**:
```bash
docker run -d \
  -e OLIVETIN_TERMINAL_SCROLLBACK=20000 \
  -e OLIVETIN_TERMINAL_COLS=150 \
  -e OLIVETIN_TERMINAL_ROWS=30 \
  your-olivetin-image
```

## Shell Argument Safety Configuration

Configure which argument types are considered unsafe for shell execution:

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `OLIVETIN_UNSAFE_SHELL_TYPES` | `url,email,raw_string_multiline,very_dangerous_raw_string` | Comma-separated list of unsafe types |

### Special Values:

- **Not set** (default): Uses stock OliveTin safety restrictions
- **`ALLOW_ALL`** or **`allow_all`**: Allows ALL argument types with `shell:`
- **`url,email`**: Only blocks url and email types
- **Empty string** `""`: Same as `ALLOW_ALL`

### Examples:

**Allow all types with shell:**
```bash
# Systemd
Environment="OLIVETIN_UNSAFE_SHELL_TYPES=ALLOW_ALL"

# Docker
environment:
  - OLIVETIN_UNSAFE_SHELL_TYPES=ALLOW_ALL
```

**Only block specific types:**
```bash
# Only block raw_string_multiline and very_dangerous_raw_string
Environment="OLIVETIN_UNSAFE_SHELL_TYPES=raw_string_multiline,very_dangerous_raw_string"
```

**Use stock safety (default behavior):**
```bash
# Don't set the variable at all, or explicitly set:
Environment="OLIVETIN_UNSAFE_SHELL_TYPES=url,email,raw_string_multiline,very_dangerous_raw_string"
```

## Complete Systemd Example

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

Then:
```bash
sudo systemctl daemon-reload
sudo systemctl restart OliveTin
```

## Verifying Configuration

1. **Check environment variables are set**:
   ```bash
   sudo systemctl show OliveTin | grep OLIVETIN
   ```

2. **Check webUiSettings.json**:
   ```bash
   curl http://localhost:1337/webUiSettings.json | jq
   ```

   Should show:
   ```json
   {
     "TerminalScrollback": "15000",
     "TerminalCols": "180",
     "TerminalRows": "35",
     ...
   }
   ```

3. **Check browser console** (F12):
   - Should see terminal created with your configured dimensions
   - `window.settings.TerminalScrollback` should show your value

## Notes

- Changes require OliveTin service restart
- Browser may need hard refresh (Ctrl+F5) to see changes
- Invalid values fall back to defaults (10000, 200, 40)
- Terminal size affects initial display; users can still resize the dialog
