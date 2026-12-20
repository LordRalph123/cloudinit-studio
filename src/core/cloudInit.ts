export type UbuntuCloudRelease = "26.04" | "24.04" | "22.04";

export interface CloudInitConfig {
  hostname: string;
  ubuntuRelease: UbuntuCloudRelease;
  timezone: string;
  username: string;
  sshAuthorizedKey: string;
  disableRoot: boolean;
  sshPasswordAuth: boolean;
  packageUpdate: boolean;
  packageUpgrade: boolean;
  aptPackages: string[];
  snapCommands: string[];
  runcmd: string[];
}

export type DiagnosticSeverity = "error" | "warning" | "info";

export interface LintDiagnostic {
  id: string;
  severity: DiagnosticSeverity;
  field: keyof CloudInitConfig;
  message: string;
}

const HOSTNAME_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const USERNAME_RE = /^[a-z_][a-z0-9_-]{0,31}$/;
const APT_PKG_RE = /^[a-z0-9][a-z0-9+.=-]*$/;
const SSH_KEY_PREFIXES = [
  "ssh-ed25519 ",
  "ssh-rsa ",
  "ecdsa-sha2-nistp256 ",
  "ecdsa-sha2-nistp384 ",
  "ecdsa-sha2-nistp521 ",
  "sk-ssh-ed25519@openssh.com ",
];

function yamlQuote(value: string): string {
  const escaped = value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${escaped}"`;
}

export function generateCloudConfigYaml(config: CloudInitConfig): string {
  const lines: string[] = ["#cloud-config"];

  lines.push(`hostname: ${config.hostname.trim() || "ubuntu-node"}`);
  lines.push(`timezone: ${config.timezone.trim() || "UTC"}`);
  lines.push(`disable_root: ${config.disableRoot ? "true" : "false"}`);
  lines.push(`ssh_pwauth: ${config.sshPasswordAuth ? "true" : "false"}`);
  lines.push(`package_update: ${config.packageUpdate ? "true" : "false"}`);
  lines.push(`package_upgrade: ${config.packageUpgrade ? "true" : "false"}`);

  const user = config.username.trim();
  if (user) {
    lines.push("");
    lines.push("users:");
    lines.push("  - default");
    lines.push(`  - name: ${user}`);
    lines.push("    groups: [sudo]");
    lines.push("    shell: /bin/bash");
    lines.push("    sudo: ALL=(ALL) NOPASSWD:ALL");
    const key = config.sshAuthorizedKey.trim();
    if (key) {
      lines.push("    ssh_authorized_keys:");
      lines.push(`      - ${yamlQuote(key)}`);
    }
  }

  const pkgs = config.aptPackages.map((p) => p.trim()).filter(Boolean);
  if (pkgs.length > 0) {
    lines.push("");
    lines.push("packages:");
    for (const pkg of pkgs) {
      lines.push(`  - ${pkg}`);
    }
  }

  const snaps = config.snapCommands.map((s) => s.trim()).filter(Boolean);
  if (snaps.length > 0) {
    lines.push("");
    lines.push("snap:");
    lines.push("  commands:");
    for (const cmd of snaps) {
      lines.push(`    - ${yamlQuote(cmd)}`);
    }
  }

  const cmds = config.runcmd.map((c) => c.trim()).filter(Boolean);
  if (cmds.length > 0) {
    lines.push("");
    lines.push("runcmd:");
    for (const cmd of cmds) {
      lines.push(`  - ${yamlQuote(cmd)}`);
    }
  }

  lines.push("");
  return lines.join("\n");
}

export function lintCloudConfig(config: CloudInitConfig): LintDiagnostic[] {
  const diagnostics: LintDiagnostic[] = [];

  const host = config.hostname.trim();
  if (!host || !HOSTNAME_RE.test(host)) {
    diagnostics.push({
      id: "invalid-hostname",
      severity: "error",
      field: "hostname",
      message:
        "Hostname must be RFC-1123 lowercase alphanumeric with optional hyphens (e.g. ubuntu-web-01).",
    });
  }

  const user = config.username.trim();
  if (!user || !USERNAME_RE.test(user)) {
    diagnostics.push({
      id: "invalid-username",
      severity: "error",
      field: "username",
      message:
        "Username must start with a lowercase letter or underscore and contain only a-z, 0-9, _, or -.",
    });
  }

  if (config.sshPasswordAuth) {
    diagnostics.push({
      id: "ssh-pwauth-enabled",
      severity: "warning",
      field: "sshPasswordAuth",
      message:
        "Password SSH authentication is enabled. Disable ssh_pwauth and use SSH keys in production.",
    });
  }

  if (!config.disableRoot) {
    diagnostics.push({
      id: "root-login-enabled",
      severity: "warning",
      field: "disableRoot",
      message:
        "Direct root SSH login is permitted. Keep disable_root: true to follow Ubuntu hardening defaults.",
    });
  }

  const key = config.sshAuthorizedKey.trim();
  if (!key) {
    diagnostics.push({
      id: "missing-ssh-key",
      severity: "warning",
      field: "sshAuthorizedKey",
      message:
        "No SSH public key provided. Add an ssh-ed25519 key so you can connect securely after boot.",
    });
  } else if (!SSH_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    diagnostics.push({
      id: "invalid-ssh-key-prefix",
      severity: "error",
      field: "sshAuthorizedKey",
      message:
        "SSH key does not start with a recognized OpenSSH prefix (such as ssh-ed25519 or ssh-rsa).",
    });
  }

  const seenPkgs = new Set<string>();
  for (const raw of config.aptPackages) {
    const pkg = raw.trim();
    if (!pkg) continue;
    if (!APT_PKG_RE.test(pkg)) {
      diagnostics.push({
        id: `invalid-pkg-${pkg}`,
        severity: "error",
        field: "aptPackages",
        message: `APT package "${pkg}" contains invalid characters.`,
      });
    } else if (seenPkgs.has(pkg)) {
      diagnostics.push({
        id: `dup-pkg-${pkg}`,
        severity: "info",
        field: "aptPackages",
        message: `Duplicate APT package "${pkg}" can be removed.`,
      });
    }
    seenPkgs.add(pkg);
  }

  for (const rawCmd of config.runcmd) {
    if (/(curl|wget)\s+.+\|\s*(sh|bash)/i.test(rawCmd)) {
      diagnostics.push({
        id: "unsafe-pipe-shell",
        severity: "warning",
        field: "runcmd",
        message:
          "Avoid piping remote scripts directly into sh/bash inside runcmd; prefer signed APT or Snap packages.",
      });
      break;
    }
  }

  return diagnostics;
}

export function buildMultipassCommand(config: CloudInitConfig): string {
  const host = config.hostname.trim() || "ubuntu-node";
  return `multipass launch ${config.ubuntuRelease} --name ${host} --cloud-init cloud-init.yaml`;
}
