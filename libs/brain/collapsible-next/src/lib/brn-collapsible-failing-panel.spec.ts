import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { BrnCollapsibleImports } from '../index';
import { settle } from './brn-collapsible-testing.test';

const content = { broken: false, created: 0 };

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Content {
	constructor() {
		if (content.broken) throw new Error('content failed');
		content.created += 1;
	}
}

@Component({
	imports: [BrnCollapsibleImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible (openChange)="changed($event)">
			<button brnCollapsibleTrigger>Trigger</button>
			<div *brnCollapsiblePresence brnCollapsiblePanel data-testid="panel"><brn-test-content /></div>
		</div>
	`,
})
class Host {
	public readonly changes: { readonly open: boolean; readonly panel: boolean }[] = [];

	public changed(open: boolean): void {
		this.changes.push({ open, panel: screen.queryByTestId('panel') !== null });
	}
}

describe('a collapsible that creates its panel', () => {
	const errors: string[] = [];
	const failed = (event: ErrorEvent): void => {
		event.preventDefault();
		event.stopImmediatePropagation();
		errors.push(event.message);
	};

	beforeEach(() => {
		errors.length = 0;
		content.broken = false;
		content.created = 0;
		window.addEventListener('error', failed, { capture: true });
	});

	afterEach(() => {
		window.removeEventListener('error', failed, { capture: true });
	});

	async function mount() {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		return { fixture, host: fixture.componentInstance, trigger: screen.getByRole('button') };
	}

	it('emits the change first and creates the panel after it, in the same click', async () => {
		const { host, trigger } = await mount();
		trigger.click();
		expect(host.changes).toEqual([{ open: true, panel: false }]);
		expect(screen.queryByTestId('panel')).not.toBeNull();
		expect(content.created).toBe(1);
	});

	it('announces each change when the panel throws while it is created', async () => {
		const { fixture, host, trigger } = await mount();
		content.broken = true;
		trigger.click();
		await settle(fixture, 6);
		expect(new Set(errors)).toEqual(new Set([expect.stringContaining('content failed')]));
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(host.changes.map(({ open }) => open)).toEqual([true]);

		trigger.click();
		await settle(fixture, 6);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(host.changes.map(({ open }) => open)).toEqual([true, false]);
	});

	it('tries to create the panel again on the next open', async () => {
		const { fixture, trigger } = await mount();
		content.broken = true;
		trigger.click();
		await settle(fixture, 6);
		trigger.click();
		await settle(fixture, 6);

		content.broken = false;
		trigger.click();
		await settle(fixture, 6);
		expect(content.created).toBe(1);
		expect(screen.queryByTestId('panel')).not.toBeNull();
	});
});
