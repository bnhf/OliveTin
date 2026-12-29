# Alternative: Apply Patch Instead of Pre-Built Package

If you prefer to build OliveTin yourself from the stock source code, you can apply the patch file instead of using the pre-built `.deb` package.

## Option 1: Use the Pre-Built Package (Recommended)

Simply install the provided `.deb` package which already has the patch applied:

```bash
sudo dpkg -i OliveTin_linux_amd64.deb
```

Then follow the custom.js/custom.css installation instructions in README.md.

## Option 2: Apply Patch to Stock OliveTin

If you want to build from source yourself:

### 1. Download Stock OliveTin Source

```bash
cd /tmp
curl -sL https://github.com/OliveTin/OliveTin/archive/refs/tags/2025.11.25.tar.gz | tar xz
cd OliveTin-2025.11.25
```

### 2. Apply the Patch

```bash
patch -p0 < /path/to/allow-all-shell-types.patch
```

Expected output:
```
patching file service/internal/executor/arguments.go
```

### 3. Verify the Patch

```bash
grep -A 2 "Allow all argument types" service/internal/executor/arguments.go
```

Should show:
```go
// Allow all argument types with shell: (custom modification)
unsafeTypes := []string{}
```

### 4. Build OliveTin

Follow OliveTin's standard build instructions:

```bash
# Install dependencies
make webui-dist
make service-prep

# Build packages (requires goreleaser)
goreleaser build --snapshot --clean
```

### 5. Install Custom Files

After building and installing, copy the custom JS/CSS files as described in README.md.

## What the Patch Does

The patch modifies one line in `service/internal/executor/arguments.go`:

**Before:**
```go
unsafeTypes := []string{"url", "email", "raw_string_multiline", "very_dangerous_raw_string"}
```

**After:**
```go
// Allow all argument types with shell: (custom modification)
unsafeTypes := []string{}
```

This allows ALL argument types to be used with `shell:` execution in OliveTin actions. By default, OliveTin restricts certain "unsafe" types to only work with `exec:` for security reasons.

## Reverting the Patch

To remove the patch:

```bash
cd /tmp/OliveTin-2025.11.25
patch -R -p0 < /path/to/allow-all-shell-types.patch
```

## Security Note

This patch removes OliveTin's built-in type safety restrictions for shell execution. The original restrictions exist for good security reasons. Only apply this patch if you:

1. Understand the security implications
2. Trust all users who can define actions
3. Have other security measures in place (ACLs, authentication, etc.)
4. Sanitize/validate user input yourself in your action definitions

If you're unsure, consider using `exec:` instead of `shell:` for actions that need these argument types.
