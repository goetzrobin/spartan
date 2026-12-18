import {
	ChangeDetectionStrategy,
	Component,
	ErrorHandler,
	inject,
	PendingTasks,
	provideZonelessChangeDetection,
	type Type,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { brnMs } from '@spartan-ng/brain/core';
import { BrnScrollAreaImports } from '../index';

const HELD = brnMs(60);

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea data-testid="root">
			<div brnScrollAreaViewport data-testid="viewport">
				<div brnScrollAreaContent>content</div>
			</div>
			<div brnScrollAreaScrollbar orientation="vertical"><div brnScrollAreaThumb></div></div>
			<div brnScrollAreaScrollbar orientation="horizontal"><div brnScrollAreaThumb></div></div>
			<div brnScrollAreaCorner></div>
		</div>
	`,
})
class HeldApp {
	protected readonly _held = inject(PendingTasks).run(() => new Promise<void>((resolve) => setTimeout(resolve, HELD)));
}

function renderApp(app: Type<unknown>, errors: unknown[] = []): Promise<string> {
	const handler: ErrorHandler = {
		handleError: (error: unknown) => {
			errors.push(error);
		},
	};
	const providers = [
		provideServerRendering(),
		provideZonelessChangeDetection(),
		{ provide: ErrorHandler, useValue: handler },
	];
	return renderApplication((context) => bootstrapApplication(app, { providers }, context), {
		document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>',
		url: '/',
	});
}

async function errorsDuring(work: (errors: unknown[]) => Promise<unknown>): Promise<unknown[]> {
	const errors: unknown[] = [];
	const caught = (error: unknown) => {
		errors.push(error);
	};
	const uncaught = process.listeners('uncaughtException');
	const unhandled = process.listeners('unhandledRejection');
	process.removeAllListeners('uncaughtException').on('uncaughtException', caught);
	process.removeAllListeners('unhandledRejection').on('unhandledRejection', caught);
	try {
		await work(errors);
		await new Promise<void>((resolve) => setTimeout(resolve, HELD));
	} finally {
		process.removeListener('uncaughtException', caught);
		process.removeListener('unhandledRejection', caught);
		for (const listener of uncaught) process.on('uncaughtException', listener);
		for (const listener of unhandled) process.on('unhandledRejection', listener);
	}
	return errors;
}

describe('BrnScrollArea on the server', () => {
	it('runs without layout: the server has no window', () => {
		expect(typeof globalThis.window).toBe('undefined');
	});

	it('measures nothing and throws nothing while the render stays open longer than its waits', async () => {
		let html = '';
		const errors = await errorsDuring(async (caught) => {
			html = await renderApp(HeldApp, caught);
		});
		expect(errors).toEqual([]);
		expect(html).toContain('data-testid="viewport"');
	});

	it('leaves the layout unmeasured: no overflow, edges, scrolling or thumb placement come from the server', async () => {
		const html = await renderApp(HeldApp);
		const root = /<div[^>]*data-testid="root"[^>]*>/.exec(html)?.[0] ?? '';
		const viewport = /<div[^>]*data-testid="viewport"[^>]*>/.exec(html)?.[0] ?? '';
		expect(root).toContain('role="presentation"');
		for (const element of [root, viewport]) {
			expect(element).not.toMatch(/data-has-overflow|data-overflow-|data-scrolling/);
		}
		expect(viewport).not.toContain('--scroll-area-overflow');
		expect(viewport).toContain('tabindex="-1"');
		expect(html).not.toContain('translate3d');
	});
});
