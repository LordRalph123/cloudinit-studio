# CloudInit Studio

An open-source, interactive **Ubuntu `cloud-init` (`#cloud-config`) visual builder, security linter, and Multipass command generator** built with **React** and **TypeScript**.

`cloud-init` is Canonical's industry-standard multi-distribution method for cross-platform cloud instance initialization. CloudInit Studio helps developers author valid, hardened `#cloud-config` files and launch them locally with **Canonical Multipass** in seconds.

## Features

- **Ubuntu LTS Presets** — Ready-to-customize templates for **Ubuntu Web Server (Nginx + UFW)**, **MicroK8s Node**, and **Multipass Dev VM**.
- **Deterministic `#cloud-config` YAML Generator** — Generates clean YAML covering `users`, `ssh_authorized_keys`, `disable_root`, `ssh_pwauth`, `packages`, `snap.commands`, and `runcmd` with zero external YAML runtime bloat.
- **Real-Time Security & Schema Linter** — Flags RFC-1123 hostname errors, invalid Linux usernames, missing or malformed OpenSSH public keys, `ssh_pwauth: true`, enabled root login, duplicate/invalid APT package names, and unsafe `curl | bash` patterns in `runcmd`.
- **One-Click Export & Multipass Launcher** — Copy or download `cloud-init.yaml` and copy the matching `multipass launch` command.
- **Accessible by Default (WCAG 2.1 AA)** — Semantic landmarks, explicit labels, live `aria-live="polite"` feedback, and automated `axe-core` tests in CI.

## Quickstart

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Testing & Verification

```bash
npm run typecheck
npm test
npm run build
```

## License

MIT — see [LICENSE](./LICENSE).
