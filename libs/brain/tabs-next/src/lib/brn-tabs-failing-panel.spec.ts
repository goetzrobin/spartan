import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnTabsImports } from '../index';
import { find, get, mount, settle } from './brn-tabs-testing.test';

const broken = { now: false };

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Content {
	constructor() {
		if (broken.now) throw new Error('content failed');
	}
}

@Component({
	imports: [BrnTabsImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a" (valueChange)="changed($event)" (tabActivated)="activated.push($event)">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="b" data-testid="tab-b">B</button>
				<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
			</div>
			<div *brnTabsPresence="'b'" brnTabsPanel><brn-test-content /></div>
			<div *brnTabsPresence="'a'" brnTabsPanel data-testid="panel-a">Panel A</div>
		</div>
	`,
})
class Host {
	public readonly changes: unknown[] = [];
	public readonly mounted: boolean[] = [];

	public changed(value: unknown): void {
		this.changes.push(value);
		this.mounted.push(find('panel-a') !== null);
	}
	public readonly activated: unknown[] = [];
}

it('emits the change first and creates the panel after it, in the same click', async () => {
	const fixture = await mount(Host);
	get('tab-b').click();
	await settle(fixture);
	await settle(fixture);
	expect(find('panel-a')).toBeNull();

	get('tab-a').click();
	expect(fixture.componentInstance.changes).toEqual(['b', 'a']);
	expect(fixture.componentInstance.mounted).toEqual([true, false]);
	expect(find('panel-a')).not.toBeNull();
});

@Component({
	imports: [BrnTabsImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
				<button brnTabsTrigger value="b" data-testid="tab-b">B</button>
			</div>
			<div brnTabsPanel value="a">Panel A</div>
			<div brnTabsPanel value="b">
				<ng-template brnTabsPanelLazy><brn-test-content /></ng-template>
			</div>
		</div>
	`,
})
class Lazy {}

describe.each([{ throws: false }, { throws: true }])(
	'tabs whose panel throws while it is created: $throws',
	({ throws }) => {
		const errors: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};

		beforeEach(() => {
			errors.length = 0;
			window.addEventListener('error', failed, { capture: true });
		});

		afterEach(() => {
			window.removeEventListener('error', failed, { capture: true });
		});

		const seen = (broken: boolean) => (broken ? new Set([expect.stringContaining('content failed')]) : new Set());

		afterEach(() => {
			broken.now = false;
		});

		async function pressed() {
			const fixture = await mount(Host);
			expect(find('panel-a')).not.toBeNull();
			broken.now = throws;
			get('tab-b').click();
			await settle(fixture);
			await settle(fixture);
			expect(new Set(errors)).toEqual(seen(throws));
			expect(get('tab-b')).toHaveAttribute('aria-selected', 'true');
			return fixture;
		}

		it('announces the change', async () => {
			const { componentInstance: host } = await pressed();
			expect(host.changes).toEqual(['b']);
			expect(host.activated).toEqual(['b']);
		});

		it('removes the panel of the tab that was left', async () => {
			await pressed();
			expect(find('panel-a')).toBeNull();
		});

		it('has its panel after another tab was selected and it is selected again', async () => {
			const fixture = await pressed();
			expect(document.querySelectorAll('brn-test-content')).toHaveLength(throws ? 0 : 1);
			broken.now = false;
			for (const tab of ['tab-a', 'tab-b']) {
				get(tab).click();
				await settle(fixture);
				await settle(fixture);
			}
			expect(document.querySelectorAll('brn-test-content')).toHaveLength(1);
		});

		it('goes back to the first tab', async () => {
			const fixture = await pressed();
			get('tab-a').click();
			await settle(fixture);
			await settle(fixture);
			expect(fixture.componentInstance.changes.at(-1)).toBe('a');
			expect(find('panel-a')).not.toBeNull();
			expect(get('panel-a')).not.toHaveAttribute('hidden');
		});

		it('creates lazy content one time only, also when that failed', async () => {
			const fixture = await mount(Lazy);
			broken.now = throws;
			for (const tab of ['tab-b', 'tab-a', 'tab-b']) {
				get(tab).click();
				await settle(fixture);
				await settle(fixture);
				broken.now = false;
			}
			expect(new Set(errors)).toEqual(seen(throws));
			expect(document.querySelectorAll('brn-test-content')).toHaveLength(throws ? 0 : 1);
		});
	},
);
