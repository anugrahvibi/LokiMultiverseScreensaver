# LokiMultiverseScreensaver

An amber CRT screensaver and matching Elara lock screen for Omarchy. Switch between a horizontal timeline and a flowing multiverse tree, with local CPU, RAM, GPU, temperature, battery and Wi-Fi readings shaping the animation.

![Elara multiverse tree](preview.png)

## Two views and one lock screen

Click **TIMELINE** or **TREE** near the upper-right corner to switch views. The default is Timeline. Every key and clicks elsewhere reveal the password screen while locked. Both views share event timing and path IDs. The standalone screensaver exits on any key.

| Timeline | Tree |
|---|---|
| ![Timeline](docs/timeline.png) | ![Tree](docs/tree.png) |

| Collision and recovery | Elara login |
|---|---|
| ![Tree collision](docs/collision.png) | ![Elara login](docs/login.png) |

Gallery images are 1920 × 1080 renders of the actual QML, with simulated readings and CRT disabled for clarity. The installed default adds CRT curvature, bloom, vignette and scanlines. No show footage or screenshots are distributed.

## Installation

Requires the Omarchy Quattro shell plugin runtime with clone-based authentication capabilities. Developed against the installed Omarchy 4.6-era runtime. Future lock API changes may require an update.

```bash
omarchy plugin add https://github.com/anugrahvibi/LokiMultiverseScreensaver --enable
omarchy restart shell
omarchy-shell lock preview
```

This plugin replaces the stock lock service after explicit enablement. Inspect it first and restart only while unlocked. If another custom lock clone is enabled, disable that clone first so two lock services do not compete. The running development installation may still be named `lumon.lock`.

The plugin retains `omarchy.clonedFrom: omarchy.lock`. The installed runtime uses this metadata to grant the lock clone its authentication capability and restore the stock service when the clone is disabled. Removing it prevents this lock from operating correctly.

### Screensaver only

```bash
git clone https://github.com/anugrahvibi/LokiMultiverseScreensaver
cd LokiMultiverseScreensaver
qs -n -p screensaver.qml
```

This standalone mode is a visual screensaver and does not lock the session. The installed plugin runs inside the existing Omarchy shell. Choose your idle lock delay through Omarchy's normal settings.

## Local telemetry and reactions

Sensors are sampled every four seconds, and animation influences ease toward new readings over eight seconds. All measurements stay on the machine. No remote service or network request is used.

| Measurement | Visual response |
|---|---|
| CPU | More timeline branches, faster movement and stronger tree ripples. Sensitivity spans 2–30% CPU, then saturates. |
| RAM | More timeline density and a tighter tree trunk. Influence spans 50–100% RAM usage. |
| GPU | Cyan pulses travelling along the timeline and tree paths. |
| CPU temperature | Timeline branches reach toward orange thresholds. Heat contributes to collision frequency and tree geometry, spanning 50–85°C. |
| Battery | Subtle dimming below 50%, amber pulses at 20% or below while discharging, red pulses below 10%. Charging adds upward energy pulses. Full charge gives normal steady luminance. |
| Wi-Fi | ONLINE when a wireless interface has carrier, OFFLINE otherwise. This is Wi-Fi association status, not internet reachability. Ethernet alone does not mark Wi-Fi online. |

The event scheduler combines 60% baseline activity and 40% RAM/temperature influence. CPU separately controls motion. This keeps the screen alive when idle. Simulated two-minute runs produce approximately three idle events or five at sustained maximum pressure.

Each collision lasts about ten seconds. In Timeline, a red glow travels from the root of an existing branch, pulses gently twice over three seconds, then recedes to amber. In Tree, two paths converge, blink three times, and separate as one fades and returns. These are artistic events scheduled from system measurements, not reports of real hardware faults or geometric collision detection. RAM pressure and temperature increase event frequency. Switching views preserves the event and its IDs.

Unavailable readings display `--`. CPU needs two samples. The GPU reader currently supports NVIDIA only, and skips a suspended NVIDIA GPU rather than intentionally waking it. Intel/AMD GPU utilization is not implemented. Temperature supports `coretemp` and `k10temp`. Missing battery or temperature sensors are allowed. Animation pauses when the screensaver is covered or displays are asleep.

## Dependencies

- Omarchy with Hyprland, Quickshell and the Qt Quick, Effects, Wayland, PAM and I/O modules already used by its lock service.
- Bash, awk, coreutils (`timeout`), and readable Linux `/proc` and `/sys` sensors.
- Liberation Mono and Liberation Sans fonts, with system fallback when absent.
- Optional `nvidia-smi` for active NVIDIA GPU utilization.
- Node.js for tests, Qt `qsb` to rebuild the shader, and `qmllint` for development.

No installer script, extra daemon, sudo rule or external package is installed by this repository.

## Settings

Edit the plugin entry in `~/.config/omarchy/shell.json`, then restart the shell while unlocked.

```json
{
  "id": "io.github.anugrahvibi.loki-multiverse-screensaver",
  "crt": "full",
  "idleScreen": "mdr",
  "displayOffSeconds": 600,
  "hidePointerSeconds": 3,
  "loginTimeoutSeconds": 10
}
```

`crt` accepts `full`, `subtle`, or `off`. `idleScreen` accepts `mdr` (the timeline/tree screen, retained as a compatibility value) or `login`. Legacy `clusters` and `files` settings remain accepted for host compatibility and have no visual effect.

## Removal and recovery

```bash
omarchy plugin enable omarchy.lock
omarchy plugin disable io.github.anugrahvibi.loki-multiverse-screensaver
omarchy restart shell
omarchy plugin remove io.github.anugrahvibi.loki-multiverse-screensaver
```

Run those commands while unlocked. If login ever becomes unusable, switch to a text console with Ctrl+Alt+F3, sign in there, enable the stock lock and disable this plugin with the first two commands above, then restart the shell. Return to the graphical session with Ctrl+Alt+F1 or F2. Never disable authentication to recover the display.

## Development and verification

```bash
node --test tests/*.test.js
omarchy plugin validate "$PWD"
qmllint -I /usr/share/omarchy/shell ./*.qml
```

The lock service inherits Omarchy runtime imports and dynamically injected host objects that standalone qmllint cannot fully resolve. The test suites cover settings, lock decisions and deterministic simulation behavior. Runtime fake-auth testing and installed preview checks were performed during development. Real password authentication was not exercised by the agent.

`test-lock.qml` is a separate fake-auth harness. It captures keyboard focus, accepts the dummy password `lumon`, and exits after 60 seconds. Never enter a real password into it. The production service does not use that dummy password.

After editing `crt.frag`, rebuild its Qt shader using `/usr/lib/qt6/bin/qsb --qt6 -o crt.frag.qsb crt.frag`.

## Credits and license

MIT, retaining the upstream copyright notices in [LICENSE](LICENSE).

- Elara visual identity, timeline/tree animation, telemetry and reactive events by Anugrah Vibi.
- Derived from [Jarred Stelfox's omarchy-lumon](https://github.com/jarstelfox/omarchy-lumon). Git history is preserved.
- Lock service and original lock view derived from Omarchy by David Heinemeier Hansson and contributors.

An independent fan-inspired project. Loki, TVA and related marks belong to their respective owners. No affiliation with or endorsement by Marvel, Disney or Omarchy is implied. The Elara artwork is custom vector artwork, and the previews are rendered from this plugin.
