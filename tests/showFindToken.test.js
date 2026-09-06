import test from "node:test";
import assert from "node:assert/strict";
import { createSpy, importFresh } from "./helpers/foundry.js";

function token({ id, name, visible = true, owned = true, hidden = false }) {
    return {
        id,
        name,
        visible,
        actor: { isOwner: owned },
        document: { hidden },
        center: { x: id.length, y: name.length },
        control: createSpy(async () => undefined)
    };
}

test("filters, sorts, cycles, and pans to controlled visible tokens", async () => {
    const beta = token({ id: "2", name: "Beta" });
    const alpha = token({ id: "1", name: "Alpha" });
    const hidden = token({ id: "3", name: "Hidden", hidden: true });
    const unowned = token({ id: "4", name: "Unowned", owned: false });
    const animatePan = createSpy(async () => undefined);

    globalThis.game = { user: { id: "user-id" } };
    globalThis.canvas = {
        tokens: {
            placeables: [beta, hidden, unowned, alpha]
        },
        animatePan
    };
    globalThis.ui = {
        notifications: {
            info: createSpy()
        }
    };

    const { findNextToken } = await importFresh("scripts/features/showFindToken.js");
    await findNextToken();
    await findNextToken();
    await findNextToken();

    assert.equal(alpha.control.calls.length, 2);
    assert.equal(beta.control.calls.length, 1);
    assert.deepEqual(alpha.control.calls[0], [{ releaseOthers: true }]);
    assert.deepEqual(animatePan.calls, [
        [{ x: 1, y: 5, scale: 1 }],
        [{ x: 1, y: 4, scale: 1 }],
        [{ x: 1, y: 5, scale: 1 }]
    ]);
    assert.equal(hidden.control.calls.length, 0);
    assert.equal(unowned.control.calls.length, 0);
});

test("notifies the user when no controllable tokens exist", async () => {
    const info = createSpy();
    globalThis.game = { user: { id: "user-id" } };
    globalThis.canvas = {
        tokens: { placeables: [] },
        animatePan: createSpy()
    };
    globalThis.ui = {
        notifications: { info }
    };

    const { findNextToken } = await importFresh("scripts/features/showFindToken.js");
    await findNextToken();

    assert.deepEqual(info.calls, [["You do not control any tokens on this scene."]]);
});
