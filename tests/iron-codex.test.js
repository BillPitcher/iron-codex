import test from "node:test";
import assert from "node:assert/strict";
import {
    createHooks,
    createSpy,
    FakeElement,
    importFresh,
    installDocumentMock
} from "./helpers/foundry.js";

const FEATURE_KEYS = [
    "enableFindToken",
    "enableRemoveTarget",
    "enableCombatRoundMessage",
    "enablePopoutCombat",
    "enableShowYourTurn",
    "enableCombatPlaceholders",
    "enableCombatTokenVisibility",
    "enableSwapTurnMarker",
    "enableHighlightsAdvDis"
];

test("registers settings and wires the token and placeholder controls", async () => {
    const hooks = createHooks();
    installDocumentMock();

    const values = new Map([
        ["enableFindToken", true],
        ["enableShowYourTurn", true],
        ["enableCombatPlaceholders", true]
    ]);
    const register = createSpy();
    const control = createSpy(async () => undefined);
    const animatePan = createSpy(async () => undefined);
    const setInitiative = createSpy(async () => undefined);

    globalThis.game = {
        user: {
            id: "gm-id",
            isActiveGM: true
        },
        settings: {
            register,
            get: (_moduleId, key) => values.get(key) ?? false
        },
        actors: {
            getName: () => ({
                id: "placeholder-actor",
                img: "placeholder.svg",
                name: "Combat Placeholder"
            })
        },
        combat: {
            createEmbeddedDocuments: async () => [{ id: "placeholder-combatant" }],
            setInitiative
        }
    };
    globalThis.canvas = {
        tokens: {
            placeables: [{
                id: "token-id",
                name: "Hero",
                visible: true,
                actor: { isOwner: true },
                document: { hidden: false },
                center: { x: 100, y: 200 },
                control
            }]
        },
        animatePan
    };
    globalThis.ui = {
        combat: {},
        notifications: {
            info: createSpy(),
            warn: createSpy(),
            error: createSpy()
        }
    };
    globalThis.Actor = { create: createSpy() };

    await importFresh("scripts/iron-codex.mjs");
    assert.ok(hooks.onceCallbacks.has("init"));
    await hooks.callOnce("init");

    const registrations = register.calls.map(([, key]) => key);
    assert.deepEqual(registrations, [...FEATURE_KEYS, "showTurnAlertClient"]);
    for (const call of register.calls.slice(0, FEATURE_KEYS.length)) {
        assert.equal(call[0], "iron-codex");
        assert.equal(call[2].scope, "world");
        assert.equal(call[2].type, Boolean);
        assert.equal(call[2].requiresReload, true);
    }
    assert.equal(register.calls.at(-1)[2].scope, "client");

    const controls = { tokens: { tools: {} } };
    await hooks.call("getSceneControlButtons", controls);
    assert.equal(controls.tokens.tools.findToken.name, "findToken");
    await controls.tokens.tools.findToken.onChange();
    assert.deepEqual(control.calls, [[{ releaseOthers: true }]]);
    assert.deepEqual(animatePan.calls, [[{ x: 100, y: 200, scale: 1 }]]);

    const trackerElement = new FakeElement("section");
    await hooks.call("renderApplicationV2", ui.combat, trackerElement);
    const footer = trackerElement.querySelector(".directory-footer");
    const button = footer.querySelector(".combat-placeholder-button");
    assert.ok(button);
    await button.dispatch("click");
    assert.deepEqual(setInitiative.calls, [["placeholder-combatant", 20]]);

    await hooks.call("renderApplicationV2", ui.combat, trackerElement);
    assert.equal(
        footer.children.filter(child => child.className === "combat-placeholder-button").length,
        1
    );

    const originalLog = console.log;
    console.log = createSpy();
    try {
        await hooks.callOnce("ready");
    } finally {
        console.log = originalLog;
    }
});

test("omits disabled controls and the optional client setting", async () => {
    const hooks = createHooks();
    installDocumentMock();
    const register = createSpy();

    globalThis.game = {
        user: {
            id: "player-id",
            isActiveGM: false
        },
        settings: {
            register,
            get: () => false
        }
    };
    globalThis.canvas = {
        tokens: { placeables: [] },
        animatePan: createSpy()
    };
    globalThis.ui = {
        combat: {},
        notifications: {
            info: createSpy(),
            warn: createSpy(),
            error: createSpy()
        }
    };

    await importFresh("scripts/iron-codex.mjs");
    await hooks.callOnce("init");

    assert.equal(register.calls.length, FEATURE_KEYS.length);

    const controls = { tokens: { tools: {} } };
    await hooks.call("getSceneControlButtons", controls);
    assert.equal(controls.tokens.tools.findToken, undefined);

    const trackerElement = new FakeElement("section");
    await hooks.call("renderApplicationV2", ui.combat, trackerElement);
    assert.equal(trackerElement.querySelector(".directory-footer"), null);
});
