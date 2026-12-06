import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

interface Row {
	readonly name: string;
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<button brnPopoverTrigger [handle]="editor" [payload]="ada" id="ada">Ada</button>
		}
		<div brnPopover [handle]="editor">
			<div brnPopoverContent *brnPopoverPortal="let ctx; handle: editor" class="slow-exit" data-testid="content">
				<span data-testid="name">{{ ctx.payload.name }}</span>
				<button data-testid="delete" (click)="shown.set(false)">Delete</button>
			</div>
		</div>
	`,
})
class DeletableRowHost {
	public readonly editor = createBrnPopoverHandle<Row>();
	public readonly ada: Row = { name: 'Ada' };
	public readonly shown = signal(true);
}

const css = `
	.slow-exit[data-ending-style] { animation: brn-closing-payload 10s linear forwards !important; }
	@keyframes brn-closing-payload { from { opacity: 1; } to { opacity: 0.01; } }
`;

const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
const name = () => document.querySelector('[data-testid="name"]')?.textContent?.trim() ?? null;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function click(fixture: ComponentFixture<unknown>, element: Element | null): Promise<void> {
	element?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover payload while closing (%s)', (_mode, providers) => {
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function opened(): Promise<ComponentFixture<DeletableRowHost>> {
		const fixture = TestBed.createComponent(DeletableRowHost);
		await settle(fixture);
		await click(fixture, document.getElementById('ada'));
		expect(name()).toBe('Ada');
		return fixture;
	}

	it('keeps the payload while the exit animation runs', async () => {
		const fixture = await opened();
		fixture.componentInstance.editor.close();
		await settle(fixture);
		expect(content()?.hasAttribute('data-ending-style')).toBe(true);
		expect(name()).toBe('Ada');
		expect(fixture.componentInstance.editor.payload()).toBe(fixture.componentInstance.ada);
	});

	it('keeps the payload when the content removes its own trigger, then closes as usual', async () => {
		const fixture = await opened();
		const { editor, ada } = fixture.componentInstance;
		await click(fixture, document.querySelector('[data-testid="delete"]'));
		expect(document.getElementById('ada')).toBeNull();
		expect(editor.isOpen()).toBe(true);
		expect(name()).toBe('Ada');
		expect(editor.payload()).toBe(ada);
		editor.close();
		await settle(fixture);
		expect(name()).toBe('Ada');
		content()
			?.getAnimations()
			.forEach((animation) => {
				animation.finish();
			});
		await settle(fixture);
		expect(content()).toBeNull();
	});
});
