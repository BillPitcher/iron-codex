import test from "node:test";
import assert from "node:assert/strict";
import { createHooks, createSpy, importFresh } from "./helpers/foundry.js";

test("the active GM clears all targets through the first targeted token", async () => {
    const hooks = createHooks();
    const setTarget = createSpy();
    globalThis.game = {
        user: {
            isActiveGM: true,
            targets: new Set([{ setTarget }, { setTarget: createSpy() }])
        }
    };

    const { init } = await importFresh("scripts/features/removeTarget.js");
    init();
    await hooks.call("combatTurnChange");

    assert.deepEqual(setTarget.calls, [[false, { releaseOthers: true }]]);
});

test("does nothing when there are no targets", async () => {
    const hooks = createHooks();
    globalThis.game = {
        user: {
            isActiveGM: true,
            targets: new Set()
        }
    };

    const { init } = await importFresh("scripts/features/removeTarget.js");
    init();
    await hooks.call("combatTurnChange");
});

test("does not clear targets from a non-active GM client", async () => {
    const hooks = createHooks();
    const setTarget = createSpy();
    globalThis.game = {
        user: {
            isActiveGM: false,
            targets: new Set([{ setTarget }])
        }
    };

    const { init } = await importFresh("scripts/features/removeTarget.js");
    init();
    await hooks.call("combatTurnChange");

    assert.equal(setTarget.calls.length, 0);
});
