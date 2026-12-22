import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmSelectImports } from '../index';

@Component({
	imports: [HlmSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 120px; min-height: 600px" [style.padding-top]="top()">
			<hlm-select defaultValue="banana">
				<button hlmSelectTrigger class="w-48" data-testid="trigger">
					<hlm-select-value data-testid="value" />
				</button>
				<hlm-select-content *hlmSelectPortal data-testid="content">
					<hlm-select-item value="apple">Apple</hlm-select-item>
					<hlm-select-item value="banana">Banana</hlm-select-item>
				</hlm-select-content>
			</hlm-select>
		</div>
	`,
})
class AlignTriggerHost {
	public readonly top = signal('200px');
}

@Component({
	imports: [HlmSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 120px; min-height: 600px; padding-top: 200px">
			<hlm-select itemsMounted="always" defaultValue="banana">
				<button hlmSelectTrigger class="w-48" data-testid="trigger">
					<hlm-select-value data-testid="value" />
				</button>
				<hlm-select-content *hlmSelectPortal data-testid="content">
					<hlm-select-item value="apple">Apple</hlm-select-item>
					<hlm-select-item value="banana">Banana</hlm-select-item>
				</hlm-select-content>
			</hlm-select>
		</div>
	`,
})
class KeptAlignTriggerHost {}

@Component({
	imports: [HlmSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 120px; min-height: 600px; padding-top: 200px">
			<hlm-select defaultValue="banana">
				<button hlmSelectTrigger data-testid="trigger" style="padding-left: 60px">
					<hlm-select-value #selected="hlmSelectValue" data-testid="value">
						Fruit: {{ selected.value() }}
					</hlm-select-value>
				</button>
				<hlm-select-content *hlmSelectPortal data-testid="content">
					<hlm-select-item value="apple">Apple</hlm-select-item>
					<hlm-select-item value="banana" data-testid="banana">Banana</hlm-select-item>
				</hlm-select-content>
			</hlm-select>
		</div>
	`,
})
class OwnTextHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await expect
		.poll(async () => {
			await settle(fixture);
			check();
			return true;
		})
		.toBe(true);
}

function press(pointerType: 'mouse' | 'touch'): void {
	const trigger = get('trigger');
	trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true, button: 0 }));
	trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
}

async function render(top: string): Promise<ComponentFixture<AlignTriggerHost>> {
	const fixture = TestBed.createComponent(AlignTriggerHost);
	fixture.componentInstance.top.set(top);
	await settle(fixture);
	return fixture;
}

describe('HlmSelectContent data-align-trigger', () => {
	it('lines the selected item up with text written straight into hlm-select-value', async () => {
		const fixture = TestBed.createComponent(OwnTextHost);
		await settle(fixture);
		expect(get('value').textContent?.trim()).toBe('Fruit: banana');

		press('mouse');
		await until(fixture, () => {
			expect(get('content')).toHaveAttribute('data-align-trigger', 'true');
			const text = get('banana').querySelector('[brnSelectItemText]');
			expect(text?.getBoundingClientRect().left).toBeCloseTo(get('value').getBoundingClientRect().left, 0);
		});
		fixture.destroy();
	});

	it('is true for a popup that opens aligned over its trigger', async () => {
		const fixture = await render('200px');
		press('mouse');
		await until(fixture, () => {
			expect(get('content').parentElement).toHaveAttribute('data-side', 'none');
		});
		expect(get('content')).toHaveAttribute('data-align-trigger', 'true');
		fixture.destroy();
	});

	it('is false for a popup opened by touch, which is anchored below the trigger', async () => {
		const fixture = await render('200px');
		press('touch');
		await until(fixture, () => {
			expect(get('content').parentElement).toHaveAttribute('data-side', 'bottom');
		});
		expect(get('content')).toHaveAttribute('data-align-trigger', 'false');
		fixture.destroy();
	});

	it('is false once the aligned frame is refused, for a trigger too close to the top edge', async () => {
		const fixture = await render('4px');
		press('mouse');
		await until(fixture, () => {
			expect(get('content').parentElement).toHaveAttribute('data-side', 'bottom');
		});
		expect(get('content')).toHaveAttribute('data-align-trigger', 'false');
		fixture.destroy();
	});

	it('is false for a popup kept mounted while closed, before its first open and after it closed', async () => {
		const fixture = TestBed.createComponent(KeptAlignTriggerHost);
		await settle(fixture);
		expect(get('content')).toHaveAttribute('data-align-trigger', 'false');

		press('mouse');
		await until(fixture, () => {
			expect(get('content').parentElement).toHaveAttribute('data-side', 'none');
		});
		expect(get('content')).toHaveAttribute('data-align-trigger', 'true');

		get('content').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await until(fixture, () => {
			expect(get('trigger')).toHaveAttribute('aria-expanded', 'false');
			expect(get('content')).toHaveAttribute('data-align-trigger', 'false');
		});
		expect(get('content').isConnected).toBe(true);
		fixture.destroy();
	});
});
