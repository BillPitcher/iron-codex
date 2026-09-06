import test from "node:test";
import assert from "node:assert/strict";
import { createHooks, createSpy, importFresh } from "./helpers/foundry.js";

test("shows a permanent alert when an opted-in user owns the combatant", async () => {
    const hooks = createHooks();
    const warn = createSpy();
    globalThis.game = {
        settings: {
            get: () => true
        }
    };
    globalThis.ui = {
        notifications: { warn }
    };

    const { init } = await importFresh("scripts/features/showYourTurn.js");
    init();
    await hooks.call("combatTurnChange", {
        combatant: { isOwner: true }
    });

    assert.deepEqual(warn.calls, [["🎯 It's your turn!", { permanent: true }]]);
});

test("does not alert users who are not opted in or do not own the combatant", async () => {
    const hooks = createHooks();
    const warn = createSpy();
    let enabled = true;
    globalThis.game = {
        settings: {
            get: () => enabled
        }
    };
    globalThis.ui = {
        notifications: { warn }
    };

    const { init } = await importFresh("scripts/features/showYourTurn.js");
    init();
    await hooks.call("combatTurnChange", {
        combatant: { isOwner: false }
    });
    enabled = false;
    await hooks.call("combatTurnChange", {
        combatant: { isOwner: true }
    });

    assert.equal(warn.calls.length, 0);
});
