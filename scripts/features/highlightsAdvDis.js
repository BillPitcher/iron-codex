// Mark D&D5e d20 roll windows, including attack and skill/tool subclasses.
// Colors and default-button selection are handled entirely by the stylesheet.
export function init() {
    Hooks.on("renderD20RollConfigurationDialog", (_app, element) => {
        element.classList.add("iron-codex-highlights-adv-dis");
    });
}
