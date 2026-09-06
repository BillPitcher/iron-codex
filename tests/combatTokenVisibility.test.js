import test from "node:test";
import assert from "node:assert/strict";
import { createHooks, createSpy, importFresh } from "./helpers/foundry.js";

test("only the active GM registers visibility synchronization hooks", async () => {
    const hooks = createHooks();
    globalThis.game = { user: { isActiveGM: false } };

    const { init } = await importFresh("scripts/features/combatTokenVisibility.js");
    init();

    assert.equal(hooks.onCallbacks.size, 0);
});

test("making a combatant visible also makes its token visible", async () => {
    const hooks = createHooks();
    const updateToken = createSpy(async () => undefined);
    globalThis.game = { user: { isActiveGM: true } };

    const { init } = await importFresh("scripts/features/combatTokenVisibility.js");
    init();

    await hooks.call("updateCombatant", {
        token: {
            object: {
                document: {
                    hidden: true,
                    update: updateToken
                }
            }
        }
    }, { hidden: false });

    assert.deepEqual(updateToken.calls, [[{ hidden: false }]]);
});

test("making a token visible also makes its combatant visible", async () => {
    const hooks = createHooks();
    const updateCombatant = createSpy(async () => undefined);
    globalThis.game = { user: { isActiveGM: true } };

    const { init } = await importFresh("scripts/features/combatTokenVisibility.js");
    init();

    await hooks.call("updateToken", {
        combatant: {
            hidden: true,
            update: updateCombatant
        }
    }, { hidden: false });

    assert.deepEqual(updateCombatant.calls, [[{ hidden: false }]]);
});

test("ignores unrelated visibility updates", async () => {
    const hooks = createHooks();
    const update = createSpy();
    globalThis.game = { user: { isActiveGM: true } };

    const { init } = await importFresh("scripts/features/combatTokenVisibility.js");
    init();
    await hooks.call("updateCombatant", {
        token: {
            object: {
                document: {
                    hidden: true,
                    update
                }
            }
        }
    }, { hidden: true });
    await hooks.call("updateToken", {
        combatant: {
            hidden: true,
            update
        }
    }, { name: "Renamed" });

    assert.equal(update.calls.length, 0);
});
