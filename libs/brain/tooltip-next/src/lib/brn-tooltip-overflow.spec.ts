import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnTooltipImports, BrnTooltipTrigger } from '../index';

const LONG = 'This is a very long text that will definitely overflow the button width';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnTooltip>
			<button
				brnTooltipTrigger
				delay="0"
				[showOnOverflow]="showOnOverflow()"
				data-testid="trigger"
				[style.width.px]="width()"
				style="height: 40px; overflow: hidden; white-space: nowrap"
			>
				{{ text() }}
			</button>
			<span brnTooltipContent *brnTooltipPortal data-testid="content">Tooltip content</span>
		</span>
	`,
})
class Host {
	public readonly showOnOverflow = signal(true);
	public readonly width = signal(200);
	public readonly text = signal('Short text');
	public readonly trigger = viewChild.required(BrnTooltipTrigger);
}

const COUNT = 200;

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (item of items; track item) {
			<span brnTooltip>
				<button
					brnTooltipTrigger
					showOnOverflow
					type="button"
					style="display: inline-block; width: 80px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap"
				>
					A label long enough that it cannot fit inside the button it is rendered in
				</button>
				<span brnTooltipContent *brnTooltipPortal>Tooltip content</span>
			</span>
		}
	`,
})
class ManyHost {
	public readonly items = Array.from({ length: COUNT }, (_, index) => index);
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

describe('BrnTooltip showOnOverflow', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function overflow(): Promise<void> {
		host.width.set(50);
		host.text.set(LONG);
		await settle(fixture);
	}

	it('stays closed on hover while the text fits [ngtt-39]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
	});

	it('opens on hover while the text overflows [ngtt-40]', async () => {
		await overflow();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(find('content')).not.toBeNull();
	});

	it('stays closed on keyboard focus while the text fits [ngtt-41]', async () => {
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(get('trigger'));
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
	});

	it('opens on keyboard focus while the text overflows [ngtt-42]', async () => {
		await overflow();
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(get('trigger'));
		await settle(fixture, 30);
		expect(find('content')).not.toBeNull();
	});

	it('stays closed when code calls show() on the trigger while the text fits [ngtt-43]', async () => {
		host.trigger().show();
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
	});

	it('opens when code calls show() on the trigger while the text overflows [ngtt-44]', async () => {
		await overflow();
		host.trigger().show();
		await settle(fixture, 30);
		expect(find('content')).not.toBeNull();
	});

	it('measures again at every attempt, though the box keeps its size [ngtt-45]', async () => {
		host.width.set(150);
		host.text.set('Short');
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
		pointer('pointerleave', get('trigger'), document.body);
		host.text.set(LONG);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(find('content')).not.toBeNull();
	});

	it('reports the measurement of the last attempt in hasOverflow [ngtt-46]', async () => {
		await overflow();
		expect(host.trigger().hasOverflow()).toBe(false);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(host.trigger().hasOverflow()).toBe(true);
	});

	it('reports no overflow once showOnOverflow is turned off after a measurement [ngtt-47]', async () => {
		await overflow();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(host.trigger().hasOverflow()).toBe(true);
		host.showOnOverflow.set(false);
		await settle(fixture);
		expect(host.trigger().hasOverflow()).toBe(false);
	});

	it('never measures, and reports no overflow, while showOnOverflow is off [ngtt-47]', async () => {
		host.showOnOverflow.set(false);
		await overflow();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(find('content')).not.toBeNull();
		expect(host.trigger().hasOverflow()).toBe(false);
	});
});

describe('BrnTooltip showOnOverflow on many triggers', () => {
	function countLayoutReads(run: () => void): number {
		let reads = 0;
		const prototype = HTMLElement.prototype;
		const names = ['offsetWidth', 'offsetHeight', 'clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight'];
		const elementNames = ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight'];
		const saved = [
			...names.map((name) => [prototype, name] as const),
			...elementNames.map((name) => [Element.prototype, name] as const),
		]
			.map(([owner, name]) => ({ owner, name, descriptor: Object.getOwnPropertyDescriptor(owner, name) }))
			.filter((entry) => entry.descriptor !== undefined);
		const boundingRect = Element.prototype.getBoundingClientRect;
		const computedStyle = window.getComputedStyle;
		for (const { owner, name, descriptor } of saved) {
			Object.defineProperty(owner, name, {
				configurable: true,
				get() {
					reads++;
					return descriptor?.get?.call(this);
				},
			});
		}
		Element.prototype.getBoundingClientRect = function (this: Element) {
			reads++;
			return boundingRect.call(this);
		};
		window.getComputedStyle = (element, pseudo) => {
			reads++;
			return computedStyle(element, pseudo);
		};
		try {
			run();
		} finally {
			for (const { owner, name, descriptor } of saved) {
				if (descriptor !== undefined) Object.defineProperty(owner, name, descriptor);
			}
			Element.prototype.getBoundingClientRect = boundingRect;
			window.getComputedStyle = computedStyle;
		}
		return reads;
	}

	function countObservers(run: () => void): { resize: number; mutation: number } {
		const counted = { resize: 0, mutation: 0 };
		const Resize = window.ResizeObserver;
		const Mutation = window.MutationObserver;
		window.ResizeObserver = new Proxy(Resize, {
			construct(target, args: ConstructorParameters<typeof Resize>) {
				counted.resize++;
				return Reflect.construct(target, args);
			},
		});
		window.MutationObserver = new Proxy(Mutation, {
			construct(target, args: ConstructorParameters<typeof Mutation>) {
				counted.mutation++;
				return Reflect.construct(target, args);
			},
		});
		try {
			run();
		} finally {
			window.ResizeObserver = Resize;
			window.MutationObserver = Mutation;
		}
		return counted;
	}

	it('reads no layout while it renders two hundred triggers [ngtt-93]', () => {
		const fixture = TestBed.createComponent(ManyHost);
		const reads = countLayoutReads(() => fixture.detectChanges());
		expect(document.querySelectorAll('[brnTooltipTrigger]')).toHaveLength(COUNT);
		expect(reads).toBe(0);
		fixture.destroy();
	});

	it('creates no ResizeObserver or MutationObserver while it renders two hundred triggers [ngtt-94]', () => {
		const fixture = TestBed.createComponent(ManyHost);
		const counted = countObservers(() => fixture.detectChanges());
		expect(document.querySelectorAll('[brnTooltipTrigger]')).toHaveLength(COUNT);
		expect(counted).toEqual({ resize: 0, mutation: 0 });
		fixture.destroy();
	});
});
