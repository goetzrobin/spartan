import {
	ChangeDetectionStrategy,
	Component,
	ErrorHandler,
	inject,
	PendingTasks,
	provideZonelessChangeDetection,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { brnMs } from '@spartan-ng/brain/core';
import { BrnSliderImports } from '../index';

const HELD = brnMs(60);

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSliderRoot id="held" [defaultValue]="[20, 70]" thumbAlignment="edge">
			<label brnSliderLabel>Volume</label>
			<output brnSliderValue></output>
			<div brnSliderControl data-testid="control">
				<div brnSliderTrack><div brnSliderIndicator data-testid="indicator"></div></div>
				<div brnSliderThumb id="held-low"></div>
				<div brnSliderThumb id="held-high"></div>
			</div>
		</div>
		<div brnSliderRoot id="held-vertical" orientation="vertical" dir="rtl" [defaultValue]="40">
			<div brnSliderControl><div brnSliderThumb id="held-single"></div></div>
		</div>
	`,
})
class HeldApp {
	protected readonly _held = inject(PendingTasks).run(() => new Promise<void>((resolve) => setTimeout(resolve, HELD)));
}

function renderHeld(errors: unknown[]): Promise<string> {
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
	return renderApplication((context) => bootstrapApplication(HeldApp, { providers }, context), {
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

describe('BrnSlider on the server, held open', () => {
	it('runs without layout: the server has no window', () => {
		expect(typeof globalThis.window).toBe('undefined');
	});

	it('measures nothing and throws nothing while the render stays open longer than its waits', async () => {
		let html = '';
		const errors = await errorsDuring(async (caught) => {
			html = await renderHeld(caught);
		});
		expect(errors).toEqual([]);
		expect(html).toContain('id="held-low"');
		expect(html).toContain('id="held-single"');
	});

	it('leaves the layout unmeasured: edge thumbs wait hidden for the client, centred thumbs sit at their value', async () => {
		const html = await renderHeld([]);
		const control = /<div[^>]*data-testid="control"[^>]*>/.exec(html)?.[0] ?? '';
		expect(control).not.toContain('data-dragging');
		expect(/<div[^>]*id="held-low"[^>]*>/.exec(html)?.[0]).toContain('visibility: hidden');
		expect(/<div[^>]*id="held-single"[^>]*>/.exec(html)?.[0]).toContain('bottom: 40%');
	});
});
