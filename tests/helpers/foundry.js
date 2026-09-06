import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

let importId = 0;

export function importFresh(path) {
    const url = pathToFileURL(resolve(path));
    url.searchParams.set("test", String(importId++));
    return import(url.href);
}

export function createSpy(implementation = () => undefined) {
    const spy = (...args) => {
        spy.calls.push(args);
        return implementation(...args);
    };
    spy.calls = [];
    return spy;
}

export function createHooks() {
    const onceCallbacks = new Map();
    const onCallbacks = new Map();

    globalThis.Hooks = {
        once(name, callback) {
            onceCallbacks.set(name, callback);
        },
        on(name, callback) {
            const callbacks = onCallbacks.get(name) ?? [];
            callbacks.push(callback);
            onCallbacks.set(name, callbacks);
        }
    };

    return {
        onceCallbacks,
        onCallbacks,
        async callOnce(name, ...args) {
            const callback = onceCallbacks.get(name);
            onceCallbacks.delete(name);
            return callback?.(...args);
        },
        async call(name, ...args) {
            const results = [];
            for (const callback of onCallbacks.get(name) ?? []) {
                results.push(await callback(...args));
            }
            return results;
        }
    };
}

export class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.listeners = new Map();
        this.className = "";
        this.classList = {
            add: (...names) => {
                const classes = new Set(this.className.split(/\s+/).filter(Boolean));
                for (const name of names) classes.add(name);
                this.className = [...classes].join(" ");
            }
        };
    }

    appendChild(child) {
        this.children.push(child);
        return child;
    }

    querySelector(selector) {
        const className = selector.startsWith(".") ? selector.slice(1) : null;
        for (const child of this.children) {
            if (className && child.className.split(/\s+/).includes(className)) return child;
            const nested = child.querySelector?.(selector);
            if (nested) return nested;
        }
        return null;
    }

    addEventListener(name, callback) {
        this.listeners.set(name, callback);
    }

    async dispatch(name) {
        return this.listeners.get(name)?.();
    }
}

export function installDocumentMock() {
    globalThis.document = {
        createElement: (tagName) => new FakeElement(tagName)
    };
}
