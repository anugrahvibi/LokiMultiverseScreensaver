# LokiMultiverseScreensaver

The root manifest declares one Omarchy lock clone. Service.qml owns session locking and PAM. LockView.qml owns login. MdrScreen.qml owns sensor sampling, animation time and tab selection. Timeline.js owns simulation and rendering. telemetry.sh reads local sensors.

Preserve the LockView interface and authentication behavior. Keep `omarchy.clonedFrom: omarchy.lock` because the runtime grants authentication capability through clone metadata. Keep upstream copyright notices. Runnable QML must stay at root, and the repository must contain no symlinks.

Run `node --test tests/*.test.js`, `omarchy plugin validate "$PWD"`, and the focused QML runtime checks for visual changes. Saving keepLoaded code does not update the running lock. Restart only while unlocked, following `.agents/skills/testing-lock-changes/SKILL.md`. Fullscreen harnesses capture keyboard focus. Announce them and use only dummy credentials. Never request or enter the user's real password.

The shader transforms the pointer and rendering with matching curvature constants in MdrScreen.qml and crt.frag. Rebuild crt.frag.qsb after shader edits. Preview media uses simulated readings. Do not publish private live telemetry or show footage.
