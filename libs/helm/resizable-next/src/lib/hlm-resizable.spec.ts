import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmResizableImports } from '../index';

@Component({
	imports: [HlmResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-resizable-group
			[orientation]="orientation()"
			[keyboardResizeBy]="10"
			style="width: 1000px; height: 400px"
			(layoutChange)="changes.push($event)"
			(layoutChanged)="completed.push($event)"
		>
			<hlm-resizable-panel id="left" defaultSize="30%" (resized)="resized.push($event.size.asPercentage)" />
			<hlm-resizable-handle withHandle />
			<hlm-resizable-panel id="right" />
		</hlm-resizable-group>
	`,
})
class Host {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly changes: (readonly number[])[] = [];
	public readonly completed: (readonly number[])[] = [];
	public readonly resized: number[] = [];
}

@Component({
	imports: [HlmResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-resizable-group [resizeTargetMinimumSize]="target()" style="width: 1000px; height: 400px">
			<hlm-resizable-panel id="first" />
			<hlm-resizable-handle />
			<hlm-resizable-panel id="second" />
		</hlm-resizable-group>
	`,
})
class Target {
	public readonly target = signal({ coarse: 20, fine: 10 });
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

function one(selector: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

describe('HlmResizable', () => {
	it('renders the shadcn slots and classes around the brain directives [rrp-api-1, rrp-api-19]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const group = one('[data-slot="resizable-panel-group"]');
		const handle = one('[data-slot="resizable-handle"]');
		expect(group.className).toContain('flex h-full w-full');
		expect(group.getAttribute('data-orientation')).toBe('horizontal');
		expect(handle.className).toContain('aria-[orientation=horizontal]:h-px');
		expect(handle.className).toContain('relative flex w-px items-center justify-center');
		expect(handle.getAttribute('aria-orientation')).toBe('vertical');
		expect(handle.getAttribute('role')).toBe('separator');
		expect(handle.querySelector('ng-icon')).not.toBeNull();

		fixture.componentInstance.orientation.set('vertical');
		await settle(fixture);
		expect(handle.getAttribute('aria-orientation')).toBe('horizontal');
		expect(getComputedStyle(group).flexDirection).toBe('column');
	});

	it('passes the inputs and outputs of the brain group and panel through [rrp-api-6, rrp-api-7, rrp-api-16]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const host = fixture.componentInstance;
		expect(host.changes).toEqual([[30, 70]]);
		expect(host.resized).toEqual([30]);

		one('[data-slot="resizable-handle"]').dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
		);
		await settle(fixture);
		expect(host.changes.at(-1)).toEqual([40, 60]);
		expect(host.completed.at(-1)).toEqual([40, 60]);
		expect(host.resized.at(-1)).toBe(40);
		expect(one('#left').getAttribute('data-panel-size')).toBe('40');
	});

	it('passes resizeTargetMinimumSize through to the brain group [rrp-api-8]', async () => {
		const fixture = TestBed.createComponent(Target);
		await settle(fixture);
		const handle = one('[data-slot="resizable-handle"]');
		const rect = handle.getBoundingClientRect();
		const near = (): void => {
			one('#second').dispatchEvent(
				new PointerEvent('pointermove', {
					bubbles: true,
					clientX: rect.left + rect.width / 2 + 20,
					clientY: rect.top + rect.height / 2,
				}),
			);
		};
		near();
		await settle(fixture);
		expect(handle.getAttribute('data-separator')).toBe('inactive');

		fixture.componentInstance.target.set({ coarse: 60, fine: 60 });
		await settle(fixture);
		near();
		await settle(fixture);
		expect(handle.getAttribute('data-separator')).toBe('hover');
	});
});
