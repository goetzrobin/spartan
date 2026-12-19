import { ChangeDetectionStrategy, Component, Directive, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenubarTrigger, provideBrnMenubarConfig } from '@spartan-ng/brain/menubar-next';
import { HlmMenubarImports, provideHlmMenubarConfig } from '../index';

@Directive({ selector: '[hlmTestBrainCooldown]', providers: [provideBrnMenubarConfig({ cooldown: 100 })] })
class BrainCooldown {}

@Directive({ selector: '[hlmTestHelmCooldown]', providers: [provideHlmMenubarConfig({ cooldown: 200 })] })
class HelmCooldown {}

@Component({
	imports: [HlmMenubarImports, BrainCooldown, HelmCooldown],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-menubar>
			<div hlmMenubarMenu><button hlmMenubarTrigger #plain>Plain</button></div>
			<div hlmTestBrainCooldown>
				<div hlmMenubarMenu><button hlmMenubarTrigger #brain>Brain</button></div>
				<div hlmTestHelmCooldown>
					<div hlmMenubarMenu><button hlmMenubarTrigger #helm>Helm</button></div>
					<div hlmMenubarMenu><button hlmMenubarTrigger #withInput [cooldown]="input()">Input</button></div>
				</div>
			</div>
		</hlm-menubar>
	`,
})
class CooldownHost {
	public readonly input = signal<number | false>(40);
	public readonly plain = viewChild.required('plain', { read: BrnMenubarTrigger });
	public readonly brain = viewChild.required('brain', { read: BrnMenubarTrigger });
	public readonly helm = viewChild.required('helm', { read: BrnMenubarTrigger });
	public readonly inputTrigger = viewChild.required('withInput', { read: BrnMenubarTrigger });
}

describe('HlmMenubarTrigger cooldown', () => {
	it('takes the input, then the helm config, then the brain config, then off', async () => {
		const fixture = TestBed.createComponent(CooldownHost);
		fixture.detectChanges();
		await fixture.whenStable();
		const host = fixture.componentInstance;
		const read = () => [host.plain(), host.brain(), host.helm(), host.inputTrigger()].map((t) => t.cooldownMs());
		expect(read()).toEqual([0, 100, 200, 40]);
		host.input.set(false);
		fixture.detectChanges();
		expect(read()).toEqual([0, 100, 200, 0]);
		fixture.destroy();
	});
});
