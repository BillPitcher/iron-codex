import test from "node:test";
import assert from "node:assert/strict";
import { createSpy, importFresh } from "./helpers/foundry.js";

const CUSTOM_MARKER = "modules/iron-codex/artwork/fm-turnmarker.png";

test("enables the custom marker and redraws the active token", async () => {
    const draw = createSpy(async () => undefined);
    globalThis.game = {
        settings: { get: () => true },
        combat: {
            combatant: {
                token: {
                    object: { draw }
                }
            }
        }
    };
    globalThis.CONFIG = {
        Combat: {
            fallbackTurnMarker: "icons/vtt-512.png"
        }
    };

    const { init } = await importFresh("scripts/features/swapTurnMarker.js");
    await init();

    assert.equal(CONFIG.Combat.fallbackTurnMarker, CUSTOM_MARKER);
    assert.equal(draw.calls.length, 1);
});

test("restores the default marker when the custom marker is already active", async () => {
    const draw = createSpy();
    globalThis.game = {
        settings: { get: () => true },
        combat: {
            combatant: {
                token: {
                    object: { draw }
                }
            }
        }
    };
    globalThis.CONFIG = {
        Combat: {
            fallbackTurnMarker: CUSTOM_MARKER
        }
    };

    const { init } = await importFresh("scripts/features/swapTurnMarker.js");
    await init();

    assert.equal(CONFIG.Combat.fallbackTurnMarker, "icons/vtt-512.png");
    assert.equal(draw.calls.length, 0);
});

test("leaves the marker unchanged when the feature is disabled", async () => {
    globalThis.game = {
        settings: { get: () => false },
        combat: null
    };
    globalThis.CONFIG = {
        Combat: {
            fallbackTurnMarker: "default-marker.png"
        }
    };

    const { init } = await importFresh("scripts/features/swapTurnMarker.js");
    await init();

    assert.equal(CONFIG.Combat.fallbackTurnMarker, "default-marker.png");
});
