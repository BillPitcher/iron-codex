import test from "node:test";
import assert from "node:assert/strict";
import { createHooks, createSpy, importFresh } from "./helpers/foundry.js";

test("opens the combat tracker popout and returns the sidebar to chat", async () => {
    const hooks = createHooks();
    const renderPopout = createSpy();
    const changeTab = createSpy();
    globalThis.ui = {
        combat: { renderPopout },
        sidebar: { changeTab }
    };

    const { init } = await importFresh("scripts/features/popoutCombat.js");
    init();
    await hooks.call("createCombat");

    assert.equal(renderPopout.calls.length, 1);
    assert.deepEqual(changeTab.calls, [["chat", "primary"]]);
});

test("does nothing when the combat tracker is unavailable", async () => {
    const hooks = createHooks();
    const changeTab = createSpy();
    globalThis.ui = {
        combat: null,
        sidebar: { changeTab }
    };

    const { init } = await importFresh("scripts/features/popoutCombat.js");
    init();
    await hooks.call("createCombat");

    assert.equal(changeTab.calls.length, 0);
});
