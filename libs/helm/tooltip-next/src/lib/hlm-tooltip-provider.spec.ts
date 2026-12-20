import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnTooltipTrigger, provideBrnTooltipConfig } from '@spartan-ng/brain/tooltip-next';
import { HlmTooltipImports, provideHlmTooltipConfig } from '../index';

@Directive({ selector: '[hlmTestHelm]', providers: [provideHlmTooltipConfig({ delay: 300 })] })
class HelmConfig {}

@Directive({ selector: '[hlmTestBrain]', providers: [provideBrnTooltipConfig({ delay: 310, closeDelay: 40 })] })
class BrainConfig {}

@Component({
	imports: [HlmTooltipImports, HelmConfig, BrainConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px; display: flex; gap: 32px">
			<span hlmTooltip><button hlmTooltipTrigger data-testid="outside">Outside</button></span>
			<div hlmTooltipProvider>
				<span hlmTooltip>
					<button hlmTooltipTrigger data-testid="file-default">File default</button>
					<span hlmTooltipContent *hlmTooltipPortal data-testid="file-default-content">Content</span>
				</span>
			</div>
			<div hlmTooltipProvider [delay]="250" [closeDelay]="70">
				<span hlmTooltip><button hlmTooltipTrigger data-testid="provider">Provider</button></span>
				<span hlmTooltip><button hlmTooltipTrigger [delay]="50" data-testid="input">Input</button></span>
			</div>
			<div hlmTestBrain>
				<div hlmTooltipProvider>
					<span hlmTooltip><button hlmTooltipTrigger data-testid="brain">Brain</button></span>
				</div>
				<div hlmTestHelm>
					<div hlmTooltipProvider>
						<span hlmTooltip><button hlmTooltipTrigger data-testid="helm">Helm</button></span>
					</div>
					<div hlmTooltipProvider [delay]="250">
						<span hlmTooltip><button hlmTooltipTrigger data-testid="over-config">Over config</button></span>
					</div>
				</div>
			</div>
			<div hlmTooltipProvider [delay]="260">
				<div hlmTestHelm>
					<span hlmTooltip><button hlmTooltipTrigger data-testid="over-nested-helm">Nested helm</button></span>
				</div>
				<div hlmTestBrain>
					<span hlmTooltip><button hlmTooltipTrigger data-testid="over-nested-brain">Nested brain</button></span>
				</div>
			</div>
		</div>
	`,
})
class Host {}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe('HlmTooltipProvider', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	const settings = (id: string) =>
		fixture.debugElement.query(By.css(`[data-testid="${id}"]`)).injector.get(BrnTooltipTrigger).settings;

	it('orders the trigger input, the provider, the helm config, the brain config and the defaults', () => {
		expect(settings('outside').delay()).toBe(600);
		expect(settings('file-default').delay()).toBe(0);
		expect(settings('provider').delay()).toBe(250);
		expect(settings('provider').closeDelay()).toBe(70);
		expect(settings('input').delay()).toBe(50);
		expect(settings('input').closeDelay()).toBe(70);
		expect(settings('brain').delay()).toBe(310);
		expect(settings('brain').closeDelay()).toBe(40);
		expect(settings('helm').delay()).toBe(300);
		expect(settings('over-config').delay()).toBe(250);
	});

	it('keeps the provider over a config nested inside it', () => {
		expect(settings('over-nested-helm').delay()).toBe(260);
		expect(settings('over-nested-brain').delay()).toBe(260);
		expect(settings('over-nested-brain').closeDelay()).toBe(40);
	});

	it('opens a tooltip under a provider without a delay at once, as shadcn does', async () => {
		const trigger = fixture.debugElement.query(By.css('[data-testid="file-default"]')).nativeElement as HTMLElement;
		trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		trigger.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
		await settle(fixture);
		expect(document.querySelector('[data-testid="file-default-content"]')).not.toBeNull();
	});
});
