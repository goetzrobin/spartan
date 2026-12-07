import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnTooltipImports, createBrnTooltipHandle, provideBrnTooltipConfig } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [provideBrnTooltipConfig({ delay: 100 })],
	template: `
		<button data-testid="after">After</button>
		<div
			brnTooltipTrigger
			[handle]="row"
			payload="Row"
			data-testid="outer"
			style="display: inline-block; margin: 150px; padding: 40px; border: 1px solid"
		>
			<span data-testid="area">Row</span>
			<span brnTooltip>
				<button brnTooltipTrigger delay="0" data-testid="inner">Inner</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="inner-content">Inner tooltip</span>
			</span>
		</div>
		<span brnTooltip [handle]="row">
			<span brnTooltipContent *brnTooltipPortal="let tip; handle: row" data-testid="outer-content">
				{{ tip.payload }} tooltip
			</span>
		</span>
	`,
})
class DetachedHost {
	public readonly row = createBrnTooltipHandle<string>();
}

@Component({
	selector: 'brn-test-shadow-nest',
	imports: [BrnTooltipImports],
	encapsulation: ViewEncapsulation.ShadowDom,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnTooltip>
			<span
				brnTooltipTrigger
				[delay]="outerDelay()"
				data-testid="outer"
				style="display: inline-block; padding: 40px; border: 1px solid"
			>
				Outer
				<span brnTooltip>
					<div brnTooltipTrigger [delay]="innerDelay()" data-testid="inner" style="display: inline-block">Inner</div>
					<span brnTooltipContent *brnTooltipPortal data-testid="inner-content">Inner tooltip</span>
				</span>
			</span>
			<span brnTooltipContent *brnTooltipPortal data-testid="outer-content">Outer tooltip</span>
		</span>
	`,
})
class ShadowNest {
	public readonly outerDelay = signal(60);
	public readonly innerDelay = signal(0);
}

@Component({
	imports: [ShadowNest],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px"><brn-test-shadow-nest /></div>
	`,
})
class ShadowHost {}

function find(id: string, root: Document | ShadowRoot = document): HTMLElement | null {
	return root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string, root: Document | ShadowRoot = document): HTMLElement {
	const element = find(id, root);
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

function pointer(type: string, target: EventTarget, bubbles = false): PointerEvent {
	const event = new PointerEvent(type, { pointerType: 'mouse', bubbles, composed: true });
	target.dispatchEvent(event);
	return event;
}

function enter(...targets: Element[]): void {
	for (const target of targets) pointer('pointerenter', target);
}

const isOpen = (id: string) => find(id)?.hasAttribute('data-open') === true;

describe('BrnTooltip with a trigger inside a trigger that uses a handle', () => {
	it('opens only the inner tooltip on the inner trigger, and the outer one with its payload on its area [tt-60]', async () => {
		const fixture = TestBed.createComponent(DetachedHost);
		await settle(fixture);
		enter(get('outer'));
		pointer('pointerover', get('inner'), true);
		enter(get('inner'));
		pointer('pointermove', get('inner'), true);
		await settle(fixture, 150);
		expect(isOpen('inner-content')).toBe(true);
		expect(find('outer-content')).toBeNull();

		get('inner').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: get('area') }));
		pointer('pointerover', get('area'), true);
		pointer('pointermove', get('area'), true);
		await settle(fixture, 150);
		expect(get('outer-content').textContent.trim()).toBe('Row tooltip');
		fixture.destroy();
	});
});

describe('BrnTooltip with nested triggers in a shadow root', () => {
	let fixture: ComponentFixture<ShadowHost>;
	let root: ShadowRoot;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ShadowHost);
		await settle(fixture);
		const host = fixture.nativeElement.querySelector('brn-test-shadow-nest') as HTMLElement;
		if (host.shadowRoot === null) throw new Error('no shadow root');
		root = host.shadowRoot;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the outer tooltip closed when the pointer is on a target in the shadow root of the inner trigger [tt-72]', async () => {
		const inner = get('inner', root);
		const innerRoot = inner.attachShadow({ mode: 'open' });
		const target = document.createElement('span');
		target.textContent = 'Inner shadow target';
		innerRoot.appendChild(target);
		enter(get('outer', root));
		pointer('pointermove', get('outer', root), true);
		enter(inner);
		pointer('pointerover', target, true);
		pointer('pointermove', inner, true);
		await settle(fixture, 120);
		expect(find('outer-content')).toBeNull();
		expect(isOpen('inner-content')).toBe(true);
	});

	it('keeps the outer tooltip closed for a pointerover whose composed path is empty [tt-73]', async () => {
		enter(get('outer', root));
		pointer('pointermove', get('outer', root), true);
		const over = new PointerEvent('pointerover', { pointerType: 'mouse', bubbles: true, composed: true });
		Object.defineProperty(over, 'composedPath', { value: () => [] });
		get('inner', root).dispatchEvent(over);
		await settle(fixture, 120);
		expect(find('outer-content')).toBeNull();
	});

	it('does not let pointer moves over the inner trigger open the outer tooltip [tt-78]', async () => {
		fixture.debugElement.query(By.directive(ShadowNest)).injector.get(ShadowNest).innerDelay.set(600);
		await settle(fixture);
		enter(get('outer', root));
		pointer('pointermove', get('outer', root), true);
		pointer('pointerover', get('inner', root), true);
		enter(get('inner', root));
		pointer('pointermove', get('inner', root), true);
		pointer('pointermove', get('inner', root), true);
		await settle(fixture, 120);
		expect(find('outer-content')).toBeNull();
		expect(find('inner-content')).toBeNull();
	});
});
