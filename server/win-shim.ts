// The configurator price tables are browser scripts that attach to `window`; this lets the Worker load them unchanged.
(globalThis as any).window = globalThis;
