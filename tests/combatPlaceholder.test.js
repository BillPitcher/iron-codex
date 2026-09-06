import test from "node:test";
import assert from "node:assert/strict";
import { createSpy, importFresh } from "./helpers/foundry.js";

test("warns when there is no active combat", async () => {
    const warn = createSpy();
    globalThis.game = { combat: null };
    globalThis.ui = { notifications: { warn } };

    const { addCombatPlaceholder } = await importFresh("scripts/features/combatPlaceholder.js");
    await addCombatPlaceholder();

    assert.deepEqual(warn.calls, [["No active combat found."]]);
});

test("creates the placeholder actor and tokenless combatant", async () => {
    const actor = {
        id: "actor-id",
        img: "placeholder.svg",
        name: "Combat Placeholder"
    };
    const createActor = createSpy(async () => actor);
    const createCombatants = createSpy(async () => [{ id: "combatant-id" }]);
    const setInitiative = createSpy(async () => undefined);

    globalThis.Actor = { create: createActor };
    globalThis.game = {
        actors: { getName: () => undefined },
        combat: {
            createEmbeddedDocuments: createCombatants,
            setInitiative
        }
    };
    globalThis.ui = {
        notifications: {
            warn: createSpy(),
            error: createSpy()
        }
    };

    const { addCombatPlaceholder } = await importFresh("scripts/features/combatPlaceholder.js");
    await addCombatPlaceholder();

    assert.deepEqual(createActor.calls[0][0], {
        name: "Combat Placeholder",
        type: "npc",
        img: "modules/iron-codex/tokens/foundrymodules-icon.svg",
        prototypeToken: { name: "Combat Placeholder" },
        system: {}
    });
    assert.deepEqual(createCombatants.calls, [[
        "Combatant",
        [{
            actorId: "actor-id",
            tokenId: null,
            hidden: true,
            img: "placeholder.svg",
            name: "Combat Placeholder",
            initiative: null
        }]
    ]]);
    assert.deepEqual(setInitiative.calls, [["combatant-id", 20]]);
});

test("reuses an existing placeholder actor", async () => {
    const actor = {
        id: "existing-actor",
        img: "placeholder.svg",
        name: "Combat Placeholder"
    };
    const createActor = createSpy();
    const createCombatants = createSpy(async () => [{ id: "combatant-id" }]);

    globalThis.Actor = { create: createActor };
    globalThis.game = {
        actors: { getName: () => actor },
        combat: {
            createEmbeddedDocuments: createCombatants,
            setInitiative: createSpy(async () => undefined)
        }
    };
    globalThis.ui = {
        notifications: {
            warn: createSpy(),
            error: createSpy()
        }
    };

    const { addCombatPlaceholder } = await importFresh("scripts/features/combatPlaceholder.js");
    await addCombatPlaceholder();

    assert.equal(createActor.calls.length, 0);
    assert.equal(createCombatants.calls[0][1][0].actorId, "existing-actor");
});

test("reports a failure when no combatant is created", async () => {
    const error = createSpy();
    globalThis.Actor = { create: createSpy() };
    globalThis.game = {
        actors: {
            getName: () => ({
                id: "actor-id",
                img: "placeholder.svg",
                name: "Combat Placeholder"
            })
        },
        combat: {
            createEmbeddedDocuments: async () => [],
            setInitiative: createSpy()
        }
    };
    globalThis.ui = {
        notifications: {
            warn: createSpy(),
            error
        }
    };

    const { addCombatPlaceholder } = await importFresh("scripts/features/combatPlaceholder.js");
    await addCombatPlaceholder();

    assert.deepEqual(error.calls, [["Failed to create placeholder."]]);
});
