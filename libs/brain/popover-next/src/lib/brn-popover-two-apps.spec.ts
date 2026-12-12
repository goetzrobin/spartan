import {
	type ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	Directive,
	inject,
	viewChildren,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { itemsOf } from '@spartan-ng/brain/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

@Directive({ selector: '[brnTestStaysOnFocusOut]' })
class StaysOnFocusOut {
	constructor() {
		inject(BrnPopover).behavior.use({ closeOnFocusOut: () => false, initialFocus: () => false });
	}
}

@Component({
	selector: 'brn-test-app-a',
	imports: [BrnPopoverImports, StaysOnFocusOut],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnTestStaysOnFocusOut #popover="brnPopover">
			<button brnPopoverTrigger id="a-trigger">A</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="a-popup">
				A
				<div brnPopover brnTestStaysOnFocusOut #popover="brnPopover">
					<button brnPopoverTrigger id="a-inner-trigger">A inner</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="a-inner-popup">A inner</div>
				</div>
			</div>
		</div>
	`,
})
class AppA {
	public readonly popovers = viewChildren<BrnPopover>('popover');
}

@Component({
	selector: 'brn-test-app-b',
	imports: [BrnPopoverImports, StaysOnFocusOut],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnTestStaysOnFocusOut #popover="brnPopover">
			<button brnPopoverTrigger id="b-trigger">B</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="b-popup">B</div>
		</div>
	`,
})
class AppB {
	public readonly popovers = viewChildren<BrnPopover>('popover');
}

const popup = (id: string) => document.querySelector(`[data-testid="${id}"]`);

async function frames(apps: readonly ApplicationRef[]): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		await Promise.all(apps.map((app) => app.whenStable()));
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function escapeFrom(id: string): void {
	const target = popup(id) as HTMLElement;
	target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

describe.each(brnChangeDetectionModes)('BrnPopover in two applications on one page (%s)', (_mode, providers) => {
	let apps: ApplicationRef[] = [];

	beforeEach(async () => {
		document.body.append(document.createElement('brn-test-app-a'), document.createElement('brn-test-app-b'));
		apps = [await bootstrapApplication(AppA, { providers }), await bootstrapApplication(AppB, { providers })];
		await frames(apps);
	});

	afterEach(() => {
		for (const app of apps) app.destroy();
		for (const host of document.querySelectorAll('brn-test-app-a, brn-test-app-b')) host.remove();
	});

	it('gives each application its own overlay tree, and one Escape closes the top popover of each, as Base UI does [ng-25]', async () => {
		const [a, b] = itemsOf(apps, 2, 'apps');
		expect(a.injector.get(BrnOverlayTree)).not.toBe(b.injector.get(BrnOverlayTree));
		const popoversOf = (app: ApplicationRef) =>
			(app.components[0]?.instance as AppA | AppB).popovers().map((popover) => popover.api);

		popoversOf(a)[0]?.open();
		await frames(apps);
		popoversOf(a)[1]?.open();
		popoversOf(b)[0]?.open();
		await frames(apps);
		expect([...popoversOf(a), ...popoversOf(b)].map((api) => api.isOpen())).toEqual([true, true, true]);
		expect([popup('a-popup'), popup('a-inner-popup'), popup('b-popup')]).not.toContain(null);

		escapeFrom('a-inner-popup');
		await frames(apps);
		expect(popup('a-inner-popup')).toBeNull();
		expect(popup('a-popup')).not.toBeNull();
		expect(popup('b-popup')).toBeNull();

		escapeFrom('a-popup');
		await frames(apps);
		expect(popup('a-popup')).toBeNull();
	});
});
