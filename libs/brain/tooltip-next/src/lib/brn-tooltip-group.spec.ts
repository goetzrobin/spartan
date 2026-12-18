import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	EnvironmentInjector,
	createEnvironmentInjector,
	signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
	BRN_TOOLTIP_DEFAULTS,
	BrnTooltip,
	type BrnTooltipConfig,
	BrnTooltipImports,
	provideBrnTooltipConfig,
} from '../index';
import { BrnTooltipGroup, injectBrnTooltipConfig, provideBrnTooltipGroup } from './brn-tooltip.token';

@Directive({ selector: '[brnTestGroup]', providers: [provideBrnTooltipConfig({ timeout: 300 })] })
class Group {}

@Directive({ selector: '[brnTestInner]', exportAs: 'inner', providers: [provideBrnTooltipConfig({ delay: 5 })] })
class Inner {
	public readonly config = injectBrnTooltipConfig();
}

@Component({
	imports: [BrnTooltipImports, Group, Inner],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px; display: flex; gap: 32px">
			<span [brnTestGroup]>
				<span brnTooltip (openChangeDetails)="first.push(($event.open ? 'open ' : 'close ') + $event.reason)">
					<button brnTooltipTrigger [delay]="delay()" [closeDelay]="closeDelay()" data-testid="one">One</button>
					<span brnTooltipPopup *brnTooltipPortal class="fading" data-testid="one-content">First</span>
				</span>
				<span brnTooltip>
					<button brnTooltipTrigger [delay]="delay()" data-testid="two">Two</button>
					<span brnTooltipPopup *brnTooltipPortal data-testid="two-content">Second</span>
				</span>
				<span brnTestInner #inner="inner">{{ record(inner.config) }}</span>
			</span>
			<span [brnTestGroup]>
				<span brnTooltip>
					<button brnTooltipTrigger [delay]="delay()" data-testid="three">Three</button>
					<span brnTooltipPopup *brnTooltipPortal data-testid="three-content">Third</span>
				</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly delay = signal(0);
	public readonly closeDelay = signal(0);
	public readonly first: string[] = [];
	public inner: BrnTooltipConfig | null = null;

	public record(config: BrnTooltipConfig): string {
		this.inner = config;
		return '';
	}
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px; display: flex; gap: 32px">
			<span brnTooltip [disableHoverablePopup]="hoverOff()">
				<button brnTooltipTrigger [delay]="delay()" data-testid="one">One</button>
				<span brnTooltipPopup *brnTooltipPortal data-testid="one-content">First</span>
			</span>
			<span brnTooltip>
				<button brnTooltipTrigger [delay]="delay()" data-testid="two">Two</button>
				<span brnTooltipPopup *brnTooltipPortal data-testid="two-content">Second</span>
			</span>
			<span brnTooltip>
				<button brnTooltipTrigger data-testid="plain">Plain</button>
				<span brnTooltipPopup *brnTooltipPortal data-testid="plain-content">Plain</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class ConfiguredHost {
	public readonly delay = signal<number | undefined>(undefined);
	public readonly hoverOff = signal<boolean | undefined>(undefined);
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

function leave(id: string): void {
	pointer('pointerleave', get(id), get('after'));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

const isOpen = (id: string) => find(id)?.hasAttribute('data-open') === true;

describe('BrnTooltip groups', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;
	const style = document.createElement('style');

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		style.remove();
		fixture.destroy();
	});

	it('closes a tooltip that is still open when another one in its group opens [tt-50]', async () => {
		host.closeDelay.set(10_000);
		await settle(fixture);
		pointer('pointerenter', get('one'));
		await settle(fixture, 20);
		leave('one');
		await settle(fixture, 20);
		expect(isOpen('one-content')).toBe(true);

		pointer('pointerenter', get('two'));
		await settle(fixture, 20);
		expect(find('one-content')).toBeNull();
		expect(isOpen('two-content')).toBe(true);
		expect(host.first).toEqual(['open trigger-hover', 'close sibling-open']);
	});

	it('removes a tooltip in its exit animation at once when another one in its group opens [tt-18]', async () => {
		style.textContent = `
			.fading { transition: opacity 2000ms !important; }
			.fading[data-ending-style] { opacity: 0; }
		`;
		document.head.append(style);
		pointer('pointerenter', get('one'));
		await settle(fixture, 20);
		leave('one');
		await settle(fixture, 50);
		expect(get('one-content').hasAttribute('data-ending-style')).toBe(true);

		pointer('pointerenter', get('two'));
		await settle(fixture);
		expect(find('one-content')).toBeNull();
		expect(isOpen('two-content')).toBe(true);
	});

	it('opens a neighbour at once and marks it data-instant delay while the first is still open [tt-17, ngtt-48, old-tip-14]', async () => {
		host.delay.set(150);
		await settle(fixture);
		pointer('pointerenter', get('one'));
		await settle(fixture, 200);
		expect(isOpen('one-content')).toBe(true);
		expect(get('one-content').hasAttribute('data-instant')).toBe(false);

		pointer('pointerenter', get('two'));
		await settle(fixture);
		expect(get('two-content').getAttribute('data-instant')).toBe('delay');
		expect(find('one-content')).toBeNull();
	});

	it('keeps a delayed open that started cold off data-instant when a sibling closes during the delay', async () => {
		host.delay.set(150);
		await settle(fixture);
		const [first] = fixture.debugElement
			.queryAll(By.directive(BrnTooltip))
			.map((element) => element.injector.get(BrnTooltip));
		pointer('pointerenter', get('two'));
		await settle(fixture, 20);
		first?.api.open();
		await settle(fixture);
		first?.api.close();
		await settle(fixture, 200);
		expect(isOpen('two-content')).toBe(true);
		expect(get('two-content').hasAttribute('data-instant')).toBe(false);
	});

	it('opens at once when a pressed tooltip is hovered again inside the timeout, and waits for its delay after it', async () => {
		host.delay.set(150);
		await settle(fixture);
		pointer('pointerenter', get('one'));
		await settle(fixture, 200);
		expect(isOpen('one-content')).toBe(true);

		pointer('pointerdown', get('one'));
		leave('one');
		pointer('pointerenter', get('one'));
		await settle(fixture);
		expect(isOpen('one-content')).toBe(true);
		expect(get('one-content').getAttribute('data-instant')).toBe('delay');

		pointer('pointerdown', get('one'));
		leave('one');
		await settle(fixture, 400);
		pointer('pointerenter', get('one'));
		await settle(fixture, 60);
		expect(isOpen('one-content')).toBe(false);
		await settle(fixture, 150);
		expect(isOpen('one-content')).toBe(true);
		expect(host.first).toEqual([
			'open trigger-hover',
			'close trigger-press',
			'open trigger-hover',
			'close trigger-press',
			'open trigger-hover',
		]);
	});

	it('does not warm up the tooltips of another group', async () => {
		host.delay.set(150);
		await settle(fixture);
		pointer('pointerenter', get('one'));
		await settle(fixture, 200);
		leave('one');
		pointer('pointerenter', get('three'));
		await settle(fixture, 50);
		expect(find('three-content')).toBeNull();
		await settle(fixture, 150);
		expect(isOpen('three-content')).toBe(true);
	});

	it('keeps the timeout of the outer configuration in an inner one that sets only a delay', () => {
		expect(host.inner).toEqual({
			delay: 5,
			closeDelay: 0,
			timeout: 300,
			disableHoverablePopup: false,
			useTextContent: false,
		});
	});
});

describe('BrnTooltip configuration', () => {
	async function create(config: Partial<BrnTooltipConfig>): Promise<ComponentFixture<ConfiguredHost>> {
		TestBed.configureTestingModule({ providers: [provideBrnTooltipConfig(config)] });
		const fixture = TestBed.createComponent(ConfiguredHost);
		await settle(fixture);
		return fixture;
	}

	it('treats a negative or non-finite timeout as no warm window', () => {
		for (const timeout of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
			TestBed.resetTestingModule();
			TestBed.configureTestingModule({ providers: [provideBrnTooltipConfig({ timeout }), BrnTooltipGroup] });
			const group = TestBed.inject(BrnTooltipGroup);
			const member = { closeForSibling: () => undefined };
			expect(group.warm()).toBe(false);
			group.send({ type: 'member-opened', member, by: 'hover' });
			group.send({ type: 'member-closed', member });
			expect(group.warm()).toBe(false);
		}
	});

	it.each([
		{ layer: { set: {}, defaults: {} }, config: {}, warm: true, rule: 'takes 400ms without any timeout' },
		{ layer: { set: {}, defaults: { timeout: 0 } }, config: {}, warm: false, rule: 'takes the default of the layer' },
		{
			layer: { set: {}, defaults: { timeout: 0 } },
			config: { timeout: 900 },
			warm: true,
			rule: 'puts the brain config over the default of the layer',
		},
		{
			layer: { set: { timeout: 0 }, defaults: {} },
			config: { timeout: 900 },
			warm: false,
			rule: 'puts the set key of the layer over the brain config',
		},
	])('group timeout: $rule, also below a nearer brain provider', ({ layer, config, warm }) => {
		TestBed.configureTestingModule({
			providers: [provideBrnTooltipConfig(config), provideBrnTooltipGroup(() => layer)],
		});
		const nearer = createEnvironmentInjector(
			[provideBrnTooltipConfig({ delay: 5 })],
			TestBed.inject(EnvironmentInjector),
		);
		const member = { closeForSibling: () => undefined };
		for (const group of [TestBed.inject(BrnTooltipGroup), nearer.get(BrnTooltipGroup)]) {
			group.send({ type: 'member-opened', member, by: 'hover' });
			group.send({ type: 'member-closed', member });
			expect(group.warm()).toBe(warm);
		}
		nearer.destroy();
	});

	it('lets the tooltip be hovered by default, and gives a configuration without a timeout 400ms [ngtt-81, ngtt-82]', () => {
		expect(TestBed.runInInjectionContext(injectBrnTooltipConfig)).toEqual(BRN_TOOLTIP_DEFAULTS);
		expect(BRN_TOOLTIP_DEFAULTS.disableHoverablePopup).toBe(false);
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({ providers: [provideBrnTooltipConfig({ disableHoverablePopup: true })] });
		expect(TestBed.runInInjectionContext(injectBrnTooltipConfig)).toEqual({
			delay: 600,
			closeDelay: 0,
			timeout: 400,
			disableHoverablePopup: true,
			useTextContent: false,
		});
	});

	it('takes disableHoverablePopup from the configuration unless the tooltip sets it [ngtt-32]', async () => {
		const fixture = await create({ delay: 0, timeout: 0, disableHoverablePopup: true });
		pointer('pointerenter', get('plain'));
		await settle(fixture, 20);
		expect(getComputedStyle(get('plain-content')).pointerEvents).toBe('none');
		leave('plain');

		fixture.componentInstance.hoverOff.set(false);
		fixture.componentInstance.delay.set(0);
		await settle(fixture, 20);
		pointer('pointerenter', get('one'));
		await settle(fixture, 20);
		expect(getComputedStyle(get('one-content')).pointerEvents).toBe('auto');
		pointer('pointerleave', get('one'), get('one-content'));
		pointer('pointerenter', get('one-content'));
		await settle(fixture, 30);
		expect(isOpen('one-content')).toBe(true);
		fixture.destroy();
	});

	it('waits for the configured delay when the trigger sets none [tt-92]', async () => {
		const fixture = await create({ delay: 200, timeout: 0 });
		pointer('pointerenter', get('plain'));
		await settle(fixture, 80);
		expect(find('plain-content')).toBeNull();
		await settle(fixture, 200);
		expect(isOpen('plain-content')).toBe(true);
		fixture.destroy();
	});

	it('opens at once with a configured delay of 0 [tt-93]', async () => {
		const fixture = await create({ delay: 0, timeout: 0 });
		pointer('pointerenter', get('plain'));
		expect(isOpen('plain-content')).toBe(true);
		fixture.destroy();
	});

	it('uses the delay of the trigger over the configured one [tt-94]', async () => {
		const fixture = await create({ delay: 10, timeout: 0 });
		fixture.componentInstance.delay.set(200);
		await settle(fixture);
		pointer('pointerenter', get('one'));
		await settle(fixture, 80);
		expect(find('one-content')).toBeNull();
		await settle(fixture, 200);
		expect(isOpen('one-content')).toBe(true);
		fixture.destroy();
	});

	it('waits for the configured close delay before it closes [tt-95]', async () => {
		const fixture = await create({ delay: 0, closeDelay: 200, timeout: 0 });
		pointer('pointerenter', get('plain'));
		await settle(fixture, 20);
		leave('plain');
		await settle(fixture, 80);
		expect(isOpen('plain-content')).toBe(true);
		await settle(fixture, 200);
		expect(find('plain-content')).toBeNull();
		fixture.destroy();
	});

	it('waits for the delay of the trigger first, opens a neighbour at once, and waits again after the timeout [tt-98]', async () => {
		const fixture = await create({ delay: 0, timeout: 200 });
		fixture.componentInstance.delay.set(150);
		await settle(fixture);
		pointer('pointerenter', get('one'));
		await settle(fixture, 60);
		expect(find('one-content')).toBeNull();
		await settle(fixture, 150);
		expect(isOpen('one-content')).toBe(true);

		leave('one');
		pointer('pointerenter', get('two'));
		await settle(fixture);
		expect(isOpen('two-content')).toBe(true);

		leave('two');
		await settle(fixture, 300);
		pointer('pointerenter', get('one'));
		await settle(fixture, 60);
		expect(find('one-content')).toBeNull();
		fixture.destroy();
	});
});
