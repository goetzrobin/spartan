import 'vitest/browser';

declare module 'vitest/browser' {
	interface BrowserCommands {
		brnMouse: (type: 'move' | 'down' | 'up', x: number, y: number) => Promise<void>;
	}
}
