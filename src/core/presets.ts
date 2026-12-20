import type { CloudInitConfig } from "./cloudInit";

export interface CloudInitPreset {
  id: string;
  label: string;
  description: string;
  config: CloudInitConfig;
}

const SAMPLE_KEY =
  "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleUbuntuCloudInitKeyForDemoOnly dev@ubuntu";

export const PRESETS: CloudInitPreset[] = [
  {
    id: "ubuntu-web",
    label: "Ubuntu Web Server",
    description: "Hardened Nginx + UFW firewall on Ubuntu 24.04 LTS.",
    config: {
      hostname: "ubuntu-web-01",
      ubuntuRelease: "24.04",
      timezone: "UTC",
      username: "ubuntu-ops",
      sshAuthorizedKey: SAMPLE_KEY,
      disableRoot: true,
      sshPasswordAuth: false,
      packageUpdate: true,
      packageUpgrade: true,
      aptPackages: ["nginx", "ufw", "unattended-upgrades", "fail2ban"],
      snapCommands: ["install certbot --classic"],
      runcmd: [
        "ufw allow OpenSSH",
        "ufw allow 'Nginx Full'",
        "ufw --force enable",
        "systemctl enable --now nginx",
      ],
    },
  },
  {
    id: "microk8s-node",
    label: "MicroK8s Node",
    description: "Zero-ops Kubernetes workstation/edge node via Snap.",
    config: {
      hostname: "microk8s-edge-01",
      ubuntuRelease: "24.04",
      timezone: "UTC",
      username: "k8s-admin",
      sshAuthorizedKey: SAMPLE_KEY,
      disableRoot: true,
      sshPasswordAuth: false,
      packageUpdate: true,
      packageUpgrade: false,
      aptPackages: ["curl", "jq", "htop"],
      snapCommands: ["install microk8s --classic --channel=1.32/stable"],
      runcmd: [
        "usermod -a -G microk8s k8s-admin",
        "microk8s status --wait-ready",
        "microk8s enable dns hostpath-storage",
      ],
    },
  },
  {
    id: "multipass-dev",
    label: "Multipass Dev VM",
    description: "Clean Ubuntu 26.04 LTS dev sandbox with Git, Node, and Python.",
    config: {
      hostname: "ubuntu-dev-vm",
      ubuntuRelease: "26.04",
      timezone: "Europe/London",
      username: "dev",
      sshAuthorizedKey: SAMPLE_KEY,
      disableRoot: true,
      sshPasswordAuth: false,
      packageUpdate: true,
      packageUpgrade: true,
      aptPackages: ["git", "build-essential", "python3-venv", "ripgrep"],
      snapCommands: ["install snapcraft --classic"],
      runcmd: ["git config --system init.defaultBranch main"],
    },
  },
];
