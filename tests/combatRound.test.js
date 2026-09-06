import test from "node:test";
import assert from "node:assert/strict";
import { createHooks, createSpy, importFresh } from "./helpers/foundry.js";

test("registers combat lifecycle hooks and posts the expected messages", async () => {
    const hooks = createHooks();
    const createMessage = createSpy(async () => undefined);
    const draw = createSpy(async () => undefined);

    globalThis.game = {
        user: {
            id: "gm-id",
            isActiveGM: true
        }
    };
    globalThis.ChatMessage = {
        implementation: {
            create: createMessage
        }
    };

    const { init } = await importFresh("scripts/features/combatRound.js");
    init();

    assert.deepEqual([...hooks.onCallbacks.keys()], [
        "combatStart",
        "combatRound",
        "deleteCombat"
    ]);

    await hooks.call("combatStart");
    assert.equal(createMessage.calls[0][0].user, "gm-id");
    assert.match(createMessage.calls[0][0].content, /Combat begins/);

    await hooks.call("combatRound", {}, { round: 1 });
    assert.equal(createMessage.calls.length, 1);

    await hooks.call("combatRound", {}, { round: 3 });
    assert.match(createMessage.calls[1][0].content, /Round 3/);

    await hooks.call("deleteCombat", {
        round: 3,
        combatant: {
            token: {
                object: { draw }
            }
        }
    });
    assert.match(createMessage.calls[2][0].content, /Combat Ends \(Round 3\)/);
    assert.equal(draw.calls.length, 1);
});

test("does not post messages from a non-active GM client", async () => {
    const hooks = createHooks();
    const createMessage = createSpy(async () => undefined);
    globalThis.game = {
        user: {
            id: "player-id",
            isActiveGM: false
        }
    };
    globalThis.ChatMessage = {
        implementation: {
            create: createMessage
        }
    };

    const { init } = await importFresh("scripts/features/combatRound.js");
    init();
    await hooks.call("combatStart");
    await hooks.call("combatRound", {}, { round: 2 });
    await hooks.call("deleteCombat", { round: 2 });

    assert.equal(createMessage.calls.length, 0);
});
