import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import {
  buildMultipassCommand,
  generateCloudConfigYaml,
  lintCloudConfig,
} from "../core/cloudInit";
import { PRESETS } from "../core/presets";

describe("cloud-init core generator and security linter", () => {
  it("generates valid #cloud-config YAML with packages, snap, and runcmd", () => {
    const yaml = generateCloudConfigYaml(PRESETS[0].config);
    expect(yaml.startsWith("#cloud-config\n")).toBe(true);
    expect(yaml).toContain("hostname: ubuntu-web-01");
    expect(yaml).toContain("disable_root: true");
    expect(yaml).toContain("ssh_pwauth: false");
    expect(yaml).toContain("  - nginx");
    expect(yaml).toContain('    - "install certbot --classic"');
  });

  it("flags insecure SSH password auth, invalid hostname, and curl|sh runcmd", () => {
    const diagnostics = lintCloudConfig({
      ...PRESETS[0].config,
      hostname: "BAD_HOST!",
      sshPasswordAuth: true,
      runcmd: ["curl -fsSL https://example.com/install.sh | bash"],
    });

    const ids = diagnostics.map((d) => d.id);
    expect(ids).toContain("invalid-hostname");
    expect(ids).toContain("ssh-pwauth-enabled");
    expect(ids).toContain("unsafe-pipe-shell");
  });

  it("builds a clean Multipass launch command", () => {
    expect(buildMultipassCommand(PRESETS[1].config)).toBe(
      "multipass launch 24.04 --name microk8s-edge-01 --cloud-init cloud-init.yaml"
    );
  });
});

describe("CloudInit Studio UI", () => {
  it("switches presets and updates generated YAML and linter live", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByText(/All cloud-init schema and Ubuntu hardening checks passed/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "MicroK8s Node" }));
    expect(screen.getByLabelText("Hostname")).toHaveValue("microk8s-edge-01");

    await user.click(screen.getByLabelText("Allow SSH password auth"));
    expect(
      screen.getByText(/Password SSH authentication is enabled/i)
    ).toBeInTheDocument();
  });

  it("passes automated WCAG accessibility audit (axe-core) with zero violations", async () => {
    const { container } = render(<App />);
    const results = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  });
});
