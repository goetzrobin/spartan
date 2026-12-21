/// <reference types="@vitest/browser-playwright" />

import type { BrowserCommand } from 'vitest/node';

/**
 * Real mouse input at a point of the top-level page, through Playwright's mouse, so a spec can press, move and
 * release the same way in Chromium, Firefox and WebKit. A press and a release first move the mouse to the point.
 */
export const brnMouse: BrowserCommand<[type: 'move' | 'down' | 'up', x: number, y: number]> = async (
	context,
	type,
	x,
	y,
) => {
	if (context.provider.name !== 'playwright') {
		throw new Error(`brnMouse needs the playwright provider, not ${context.provider.name}.`);
	}
	await context.page.mouse.move(x, y);
	if (type === 'down') await context.page.mouse.down();
	if (type === 'up') await context.page.mouse.up();
};
