import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnPopoverImports } from '../index';

@Component({
	selector: 'brn-test-hydration-app',
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="popup">
				<h2 brnPopoverTitle>Title</h2>
				Rendered on the server
			</div>
		</div>
		<div brnPopover>
			<button brnPopoverTrigger data-testid="closed-trigger">Closed</button>
			<div brnPopoverContent *brnPopoverPortal>Not rendered</div>
		</div>
	`,
})
class HydrationApp {}

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				HydrationApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection(), provideClientHydration()] },
				context,
			),
		{
			document: '<html><head></head><body><brn-test-hydration-app></brn-test-hydration-app></body></html>',
			url: '/',
		},
	);
}

function attributeOf(html: string, marker: string, name: string): string | null {
	const tag = new RegExp(`<[a-z0-9-]+\\b[^>]*${marker}[^>]*>`).exec(html)?.[0] ?? '';
	return new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
}

describe('BrnPopover server rendering for hydration', () => {
	it('points the trigger at the popup with ids that the next render, like the browser, repeats [ng-22]', async () => {
		const first = await render();
		const controls = attributeOf(first, 'id="trigger"', 'aria-controls');
		expect(controls).not.toBeNull();
		expect(attributeOf(first, 'data-testid="popup"', 'id')).toBe(controls);
		expect(attributeOf(first, 'data-testid="popup"', 'aria-labelledby')).toMatch(/^brn-popover-title-/);
		expect(attributeOf(first, 'data-testid="closed-trigger"', 'id')).toMatch(/^brn-popover-trigger-/);

		const second = await render();
		for (const marker of ['id="trigger"', 'data-testid="popup"', 'data-testid="closed-trigger"']) {
			for (const name of ['id', 'aria-controls', 'aria-labelledby']) {
				expect(attributeOf(second, marker, name)).toBe(attributeOf(first, marker, name));
			}
		}
	});

	it('renders the defaultOpen popup after the app at the end of the body, with the hydration state [ng-23]', async () => {
		const html = await render();
		expect(html).toMatch(
			/<\/brn-test-hydration-app><brn-popover-positioner [^>]*data-brn-popover-positioner[^>]*><div [^>]*data-testid="popup"/,
		);
		expect(html).toMatch(/<brn-test-hydration-app[^>]*\bngh="/);
		expect(html).toContain('<script id="ng-state" type="application/json">');
		expect(html).not.toContain('Not rendered');
	});
});
