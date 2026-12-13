import {
	type AfterViewChecked,
	ChangeDetectionStrategy,
	Component,
	computed,
	Directive,
	ElementRef,
	inject,
	input,
	signal,
} from '@angular/core';
import { itemsOf } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { type BrnTabsChangeDetails, BrnTabsImports } from '../index';
import { get, mount, selected, settle, tabs } from './brn-tabs-testing.test';

type Orientation = 'horizontal' | 'vertical';

interface PanelRender {
	readonly value: unknown;
	readonly tabActivationDirection: string | null;
}

const renders: PanelRender[] = [];

@Directive({ selector: '[brnTestPanelRender]' })
class PanelRenderProbe implements AfterViewChecked {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly value = input.required<unknown>({ alias: 'brnTestPanelRender' });

	ngAfterViewChecked(): void {
		renders.push({
			value: this.value(),
			tabActivationDirection: this._element.getAttribute('data-activation-direction'),
		});
	}
}

function firstRenderOf(value: unknown): PanelRender | undefined {
	return renders.find((render) => render.value === value);
}

@Component({
	imports: [BrnTabsImports, PanelRenderProbe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs data-testid="root" [orientation]="orientation()">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0" [style.display]="display()">Tab 1</button>
				<button brnTabsTrigger [value]="1" [style.display]="display()">Tab 2</button>
			</div>
			<div *brnTabsPresence="0" brnTabsContent [brnTestPanelRender]="0"></div>
			<div *brnTabsPresence="1" brnTabsContent [brnTestPanelRender]="1"></div>
		</div>
	`,
})
class Uncontrolled {
	public readonly orientation = signal<Orientation>('horizontal');
	public readonly display = computed(() => (this.orientation() === 'vertical' ? 'block' : null));
}

@Component({
	imports: [BrnTabsImports, PanelRenderProbe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnTabs
			[value]="value()"
			data-testid="root"
			[orientation]="orientation()"
			(valueChangeDetails)="cancels() && $event.cancel(); details.push($event)"
		>
			<div brnTabsList>
				<button brnTabsTrigger [value]="0" [style.display]="display()">Tab 1</button>
				<button brnTabsTrigger [value]="1" [style.display]="display()">Tab 2</button>
			</div>
			<div *brnTabsPresence="0" brnTabsContent [brnTestPanelRender]="0"></div>
			<div *brnTabsPresence="1" brnTabsContent [brnTestPanelRender]="1"></div>
		</div>
	`,
})
class Controlled {
	public readonly value = signal<number | null>(0);
	public readonly orientation = signal<Orientation>('horizontal');
	public readonly display = computed(() => (this.orientation() === 'vertical' ? 'block' : null));
	public readonly cancels = signal(false);
	public readonly details: BrnTabsChangeDetails[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs data-testid="root" [defaultValue]="0">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0" [disabled]="disableFirst()">Tab 0</button>
				<button brnTabsTrigger [value]="1">Tab 1</button>
			</div>
			<div *brnTabsPresence="0" brnTabsContent>Panel 0</div>
			<div *brnTabsPresence="1" brnTabsContent>Panel 1</div>
		</div>
	`,
})
class DisabledFallback {
	public readonly disableFirst = signal(false);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="value()" data-testid="root">
			<div brnTabsList>
				<button brnTabsTrigger [value]="0">Tab 1</button>
				<button brnTabsTrigger [value]="1">Tab 2</button>
				<span brnTabsIndicator data-testid="indicator"></span>
			</div>
		</div>
	`,
})
class Cleared {
	public readonly value = signal<number | null>(0);
}

@Component({
	imports: [BrnTabsImports, PanelRenderProbe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<button type="button" data-testid="add" (click)="addAndSelect()">Add and Select</button>
			<div brnTabs [value]="value()" data-testid="root">
				<div brnTabsList>
					@for (tab of tabs(); track tab) {
						<button brnTabsTrigger [value]="tab">{{ tab }}</button>
					}
				</div>
				@for (tab of tabs(); track tab) {
					<div *brnTabsPresence="tab" brnTabsContent [brnTestPanelRender]="tab"></div>
				}
			</div>
		</div>
	`,
})
class Dynamic {
	public readonly tabs = signal<readonly (number | string)[]>([0, 1]);
	public readonly value = signal<number | string>(0);
	public readonly added = signal<number | string>(2);

	public addAndSelect(): void {
		this.tabs.update((tabs) => [...tabs, this.added()]);
		this.value.set(this.added());
	}
}

function asked(host: Controlled): unknown[] {
	return Array.from(new Set(host.details.map((details) => details.value)));
}

describe('Base UI <Tabs.Root /> activation direction', () => {
	beforeEach(() => {
		renders.length = 0;
	});

	it('should set the `data-activation-direction` attribute on the tabs root with orientation=horizontal [tab-120]', async () => {
		const fixture = await mount(Uncontrolled);
		renders.length = 0;

		const root = get('root');
		const [tab1, tab2] = itemsOf(tabs(), 2, 'tabs()');

		expect(root).toHaveAttribute('data-activation-direction', 'none');
		await userEvent.click(tab2);
		await settle(fixture);

		expect(firstRenderOf(1)).toEqual({ value: 1, tabActivationDirection: 'right' });
		expect(root).toHaveAttribute('data-activation-direction', 'right');

		renders.length = 0;
		await userEvent.click(tab1);
		await settle(fixture);

		expect(firstRenderOf(0)).toEqual({ value: 0, tabActivationDirection: 'left' });
		expect(root).toHaveAttribute('data-activation-direction', 'left');
	});

	it('should set the `data-activation-direction` attribute on the tabs root with orientation=vertical [tab-121]', async () => {
		const fixture = await mount(Uncontrolled, (host) => host.orientation.set('vertical'));
		renders.length = 0;

		const root = get('root');
		const [tab1, tab2] = itemsOf(tabs(), 2, 'tabs()');
		expect(tab2.getBoundingClientRect().top).toBeGreaterThan(tab1.getBoundingClientRect().top);

		expect(root).toHaveAttribute('data-activation-direction', 'none');
		await userEvent.click(tab2);
		await settle(fixture);

		expect(firstRenderOf(1)).toEqual({ value: 1, tabActivationDirection: 'down' });
		expect(root).toHaveAttribute('data-activation-direction', 'down');

		renders.length = 0;
		await userEvent.click(tab1);
		await settle(fixture);

		expect(firstRenderOf(0)).toEqual({ value: 0, tabActivationDirection: 'up' });
		expect(root).toHaveAttribute('data-activation-direction', 'up');
	});

	it('should update `data-activation-direction` on programmatic value changes with orientation=horizontal [tab-122]', async () => {
		const fixture = await mount(Controlled);
		renders.length = 0;

		const root = get('root');
		const all = tabs();
		expect(root).toHaveAttribute('data-activation-direction', 'none');
		expect(all[0]).toHaveAttribute('data-activation-direction', 'none');

		fixture.componentInstance.value.set(1);
		await settle(fixture);

		expect(firstRenderOf(1)).toEqual({ value: 1, tabActivationDirection: 'right' });
		expect(root).toHaveAttribute('data-activation-direction', 'right');
		expect(all[1]).toHaveAttribute('data-activation-direction', 'right');

		renders.length = 0;
		fixture.componentInstance.value.set(0);
		await settle(fixture);

		expect(firstRenderOf(0)).toEqual({ value: 0, tabActivationDirection: 'left' });
		expect(root).toHaveAttribute('data-activation-direction', 'left');
		expect(all[0]).toHaveAttribute('data-activation-direction', 'left');
	});

	it('should update `data-activation-direction` on programmatic value changes with orientation=vertical [tab-123]', async () => {
		const fixture = await mount(Controlled, (host) => host.orientation.set('vertical'));
		renders.length = 0;

		const root = get('root');
		const all = tabs();
		expect(root).toHaveAttribute('data-activation-direction', 'none');
		expect(all[0]).toHaveAttribute('data-activation-direction', 'none');

		fixture.componentInstance.value.set(1);
		await settle(fixture);

		expect(firstRenderOf(1)).toEqual({ value: 1, tabActivationDirection: 'down' });
		expect(root).toHaveAttribute('data-activation-direction', 'down');
		expect(all[1]).toHaveAttribute('data-activation-direction', 'down');

		renders.length = 0;
		fixture.componentInstance.value.set(0);
		await settle(fixture);

		expect(firstRenderOf(0)).toEqual({ value: 0, tabActivationDirection: 'up' });
		expect(root).toHaveAttribute('data-activation-direction', 'up');
		expect(all[0]).toHaveAttribute('data-activation-direction', 'up');
	});

	it('keeps activation direction none after automatic disabled fallback [tab-124]', async () => {
		const fixture = await mount(DisabledFallback);
		expect(selected()).toEqual(['true', 'false']);

		fixture.componentInstance.disableFirst.set(true);
		await settle(fixture);

		expect(tabs()[1]).toHaveAttribute('aria-selected', 'true');
		expect(get('root')).toHaveAttribute('data-activation-direction', 'none');
	});

	it('resets `data-activation-direction` when the selection is cleared and restored [tab-125]', async () => {
		const fixture = await mount(Cleared);
		const root = get('root');

		fixture.componentInstance.value.set(1);
		await settle(fixture);
		expect(root).toHaveAttribute('data-activation-direction', 'right');
		expect(get('indicator')).not.toHaveAttribute('hidden');

		fixture.componentInstance.value.set(null);
		await settle(fixture);
		expect(root).toHaveAttribute('data-activation-direction', 'none');
		expect(get('indicator')).toHaveAttribute('hidden');
		expect(get('indicator').getBoundingClientRect().width).toBe(0);

		fixture.componentInstance.value.set(0);
		await settle(fixture);
		expect(root).toHaveAttribute('data-activation-direction', 'none');
		expect(get('indicator')).not.toHaveAttribute('hidden');
	});

	it('should update `data-activation-direction` on programmatic change after a canceled click [tab-126]', async () => {
		const fixture = await mount(Controlled, (host) => host.cancels.set(true));
		const root = get('root');
		const [, tab2] = itemsOf(tabs(), 2, 'tabs()');

		await userEvent.click(tab2);
		await settle(fixture);
		expect(asked(fixture.componentInstance)).toEqual([1]);
		expect(root).toHaveAttribute('data-activation-direction', 'none');

		fixture.componentInstance.value.set(1);
		await settle(fixture);

		expect(root).toHaveAttribute('data-activation-direction', 'right');
	});

	it('should update `data-activation-direction` on programmatic change after a controlled parent ignores click [tab-127]', async () => {
		const fixture = await mount(Controlled);
		const root = get('root');
		const [, tab2] = itemsOf(tabs(), 2, 'tabs()');

		await userEvent.click(tab2);
		await settle(fixture);
		expect(asked(fixture.componentInstance)).toEqual([1]);
		expect(selected()).toEqual(['true', 'false']);

		fixture.componentInstance.value.set(1);
		await settle(fixture);

		expect(root).toHaveAttribute('data-activation-direction', 'right');
	});

	it('should compute correct direction when adding and selecting a new tab in one controlled update [tab-128]', async () => {
		const fixture = await mount(Dynamic);
		renders.length = 0;

		const root = get('root');
		expect(root).toHaveAttribute('data-activation-direction', 'none');

		await userEvent.click(get('add'));
		await settle(fixture);

		expect(selected()).toEqual(['false', 'false', 'true']);
		expect(firstRenderOf(2)).toEqual({ value: 2, tabActivationDirection: 'right' });
		expect(root).toHaveAttribute('data-activation-direction', 'right');
	});

	it('should compute correct direction on final render when adding and selecting a new tab in one controlled update with out of order string values [tab-129]', async () => {
		const fixture = await mount(Dynamic, (host) => {
			host.tabs.set(['Overview', 'Projects']);
			host.value.set('Overview');
			host.added.set('Account');
		});
		renders.length = 0;

		const root = get('root');
		expect(root).toHaveAttribute('data-activation-direction', 'none');

		await userEvent.click(get('add'));
		await settle(fixture);

		expect(selected()).toEqual(['false', 'false', 'true']);
		expect(renders.at(-1)).toEqual({ value: 'Account', tabActivationDirection: 'right' });
		expect(root).toHaveAttribute('data-activation-direction', 'right');
	});
});
