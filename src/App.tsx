import { useMemo, useState } from "react";
import {
  buildMultipassCommand,
  generateCloudConfigYaml,
  lintCloudConfig,
} from "./core/cloudInit";
import type { CloudInitConfig, UbuntuCloudRelease } from "./core/cloudInit";
import { PRESETS } from "./core/presets";

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function App() {
  const [activePresetId, setActivePresetId] = useState(PRESETS[0].id);
  const [config, setConfig] = useState<CloudInitConfig>(PRESETS[0].config);
  const [announcement, setAnnouncement] = useState("");

  const yaml = useMemo(() => generateCloudConfigYaml(config), [config]);
  const diagnostics = useMemo(() => lintCloudConfig(config), [config]);
  const multipassCmd = useMemo(() => buildMultipassCommand(config), [config]);

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setConfig(preset.config);
    setAnnouncement(`Loaded ${preset.label} preset`);
  };

  const copyText = async (text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setAnnouncement(`${label} copied to clipboard`);
    } catch {
      setAnnouncement(`Unable to access clipboard for ${label}`);
    }
  };

  const downloadYaml = () => {
    const blob = new Blob([yaml], { type: "text/yaml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${config.hostname.trim() || "cloud-init"}.yaml`;
    link.click();
    URL.revokeObjectURL(url);
    setAnnouncement("Downloaded cloud-init YAML file");
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <div className="brand">
            <h1>CloudInit Studio</h1>
            <p>
              Ubuntu <code>#cloud-config</code> builder, security linter &amp;
              Multipass launcher
            </p>
          </div>

          <div className="preset-bar" role="group" aria-label="Ubuntu presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="btn btn-preset"
                aria-pressed={activePresetId === preset.id}
                onClick={() => applyPreset(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main id="main-content" className="container main-grid">
        <section className="panel" aria-labelledby="builder-heading">
          <h2 id="builder-heading">Instance configuration</h2>

          <div className="field-grid">
            <div className="field">
              <label htmlFor="ci-hostname">Hostname</label>
              <input
                id="ci-hostname"
                type="text"
                value={config.hostname}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, hostname: e.target.value }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor="ci-release">Ubuntu LTS release</label>
              <select
                id="ci-release"
                value={config.ubuntuRelease}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    ubuntuRelease: e.target.value as UbuntuCloudRelease,
                  }))
                }
              >
                <option value="26.04">Ubuntu 26.04 LTS</option>
                <option value="24.04">Ubuntu 24.04 LTS (Noble)</option>
                <option value="22.04">Ubuntu 22.04 LTS (Jammy)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="ci-timezone">Timezone</label>
              <input
                id="ci-timezone"
                type="text"
                value={config.timezone}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, timezone: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="ci-username">Primary sudo username</label>
            <input
              id="ci-username"
              type="text"
              value={config.username}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, username: e.target.value }))
              }
            />
          </div>

          <div className="field">
            <label htmlFor="ci-ssh-key">SSH authorized public key</label>
            <input
              id="ci-ssh-key"
              type="text"
              value={config.sshAuthorizedKey}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  sshAuthorizedKey: e.target.value,
                }))
              }
              placeholder="ssh-ed25519 AAAA..."
            />
          </div>

          <div className="checkbox-grid">
            <label className="checkbox-item">
              <input
                type="checkbox"
                checked={config.disableRoot}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    disableRoot: e.target.checked,
                  }))
                }
              />
              Disable root SSH login
            </label>

            <label className="checkbox-item">
              <input
                type="checkbox"
                checked={config.sshPasswordAuth}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sshPasswordAuth: e.target.checked,
                  }))
                }
              />
              Allow SSH password auth
            </label>

            <label className="checkbox-item">
              <input
                type="checkbox"
                checked={config.packageUpdate}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    packageUpdate: e.target.checked,
                  }))
                }
              />
              Run apt package_update
            </label>

            <label className="checkbox-item">
              <input
                type="checkbox"
                checked={config.packageUpgrade}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    packageUpgrade: e.target.checked,
                  }))
                }
              />
              Run apt package_upgrade
            </label>
          </div>

          <div className="field">
            <label htmlFor="ci-apt">APT packages (one per line)</label>
            <textarea
              id="ci-apt"
              rows={4}
              value={config.aptPackages.join("\n")}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  aptPackages: splitLines(e.target.value),
                }))
              }
            />
          </div>

          <div className="field">
            <label htmlFor="ci-snaps">Snap commands (one per line)</label>
            <textarea
              id="ci-snaps"
              rows={2}
              value={config.snapCommands.join("\n")}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  snapCommands: splitLines(e.target.value),
                }))
              }
            />
          </div>

          <div className="field">
            <label htmlFor="ci-runcmd">runcmd scripts (one per line)</label>
            <textarea
              id="ci-runcmd"
              rows={4}
              value={config.runcmd.join("\n")}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  runcmd: splitLines(e.target.value),
                }))
              }
            />
          </div>
        </section>

        <aside className="output-stack" aria-label="Generated YAML and validation">
          <section className="panel" aria-labelledby="linter-heading">
            <h2 id="linter-heading">Security &amp; schema linter</h2>
            {diagnostics.length === 0 ? (
              <div className="diag-item diag-item--ok" role="status">
                ✓ All cloud-init schema and Ubuntu hardening checks passed.
              </div>
            ) : (
              <ul className="diag-list">
                {diagnostics.map((diag) => (
                  <li
                    key={diag.id}
                    className={`diag-item diag-item--${diag.severity}`}
                    role={diag.severity === "error" ? "alert" : "status"}
                  >
                    <strong>{diag.severity.toUpperCase()}:</strong>{" "}
                    {diag.message}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel" aria-labelledby="yaml-heading">
            <div className="code-header">
              <h2 id="yaml-heading">Generated cloud-init.yaml</h2>
              <div className="code-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => void copyText(yaml, "cloud-init YAML")}
                >
                  Copy YAML
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={downloadYaml}
                >
                  Download YAML
                </button>
              </div>
            </div>
            <pre className="yaml-pre">
              <code>{yaml}</code>
            </pre>
          </section>

          <section className="panel" aria-labelledby="multipass-heading">
            <h2 id="multipass-heading">Test locally with Canonical Multipass</h2>
            <div className="multipass-box">
              <code>{multipassCmd}</code>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void copyText(multipassCmd, "Multipass command")}
              >
                Copy
              </button>
            </div>
          </section>
        </aside>
      </main>

      <footer className="site-footer">
        <div className="container">
          CloudInit Studio · Open-source MIT licensed Ubuntu cloud-init builder
        </div>
      </footer>
    </>
  );
}

export default App;
