// features/removeTarget.js
// v2.0.1
export function init() {
    Hooks.on("combatTurnChange", () => {
        if (!game.user.isActiveGM) return;

        const target = game.user.targets.values().next().value;
        if (target) target.setTarget(false, { releaseOthers: true });
    });
}
