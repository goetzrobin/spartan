import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, createBrnPopoverHandle } from '../index';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			brnPopoverTrigger
			[handle]="handle"
			payload="one"
			id="one"
			style="position: fixed; top: 10px; left: 10px; width: 80px"
		>
			One
		</button>
		<button
			brnPopoverTrigger
			[handle]="handle"
			payload="two"
			id="two"
			style="position: fixed; top: 10px; left: 300px; width: 80px"
		>
			Two
		</button>
		<div brnPopover [handle]="handle">
			<div brnPopoverContent *brnPopoverPortal="let ctx; handle: handle" data-testid="content">
				<div brnPopoverViewport data-testid="viewport">
					<span data-testid="text">Content {{ ctx.payload }}</span>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly handle = createBrnPopoverHandle<string>();
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger>Open</button>
			<div brnPopoverViewport></div>
		</div>
	`,
})
class Outside {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnPopover [open]="true" align="start" sideCollision="none" alignCollision="none">
				<button
					brnPopoverTrigger
					id="trigger"
					style="position: fixed; top: 20px; left: 300px; width: 200px; height: 30px"
				>
					Open
				</button>
				<div brnPopoverContent *brnPopoverPortal style="width: 100px; height: 50px" data-testid="content">Content</div>
			</div>
		</div>
	`,
})
class Directed {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
}

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const currentText = () => document.querySelector('[data-current] [data-testid="text"]')?.textContent;
const previous = () => document.querySelector<HTMLElement>('[data-previous]');

function press(id: string): void {
	const element = document.getElementById(id) as HTMLElement;
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

async function until(fixture: ComponentFixture<unknown>, check: () => boolean): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			expect(check()).toBe(true);
		},
		{ timeout: 3000, interval: 10 },
	);
}

const MORPH_STYLE = `
	[data-transitioning] [data-previous] { animation: brn-test-out 0.3s linear forwards !important; }
	@keyframes brn-test-out { to { opacity: 0; } }
`;

describe('BrnPopoverViewport', () => {
	const style = document.createElement('style');

	beforeEach(() => {
		style.textContent = MORPH_STYLE;
		document.head.append(style);
	});

	afterEach(() => {
		style.remove();
		document.body.innerHTML = '';
	});

	it('keeps the previous content in an inert container while the popup moves to another trigger', async () => {
		const fixture = TestBed.createComponent(Host);
		await fixture.whenStable();
		press('one');
		await until(fixture, () => currentText() === 'Content one');
		expect(previous()).toBeNull();
		expect(byTestId('viewport')?.hasAttribute('data-transitioning')).toBe(false);

		press('two');
		await until(fixture, () => previous() !== null && currentText() === 'Content two');
		expect(previous()?.textContent?.trim()).toBe('Content one');
		expect(previous()?.hasAttribute('inert')).toBe(true);
		expect(byTestId('viewport')?.getAttribute('data-activation-direction')).toBe('right ');

		await until(fixture, () => previous() === null);
		expect(byTestId('viewport')?.hasAttribute('data-transitioning')).toBe(false);
		fixture.destroy();
	});

	it('throws when it is not inside the popup content', () => {
		expect(() => {
			TestBed.createComponent(Outside).detectChanges();
		}).toThrow('BrnPopover: brnPopoverViewport must be placed inside an element with brnPopoverContent.');
	});

	it('places an open popup again when the text direction changes', async () => {
		const fixture = TestBed.createComponent(Directed);
		const edge = (side: 'left' | 'right') =>
			Math.round(byTestId('content')?.getBoundingClientRect()[side] ?? -1) ===
			Math.round(document.getElementById('trigger')?.getBoundingClientRect()[side] ?? -2);
		await until(fixture, () => edge('left'));
		fixture.componentInstance.dir.set('rtl');
		await until(fixture, () => edge('right'));
		fixture.destroy();
	});
});
