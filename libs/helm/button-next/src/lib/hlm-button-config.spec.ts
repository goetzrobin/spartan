import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmButton, provideHlmButtonConfig } from '../index';

@Directive({ selector: '[hlmTestOuter]', providers: [provideHlmButtonConfig({ variant: 'outline', size: 'sm' })] })
class OuterConfig {}

@Directive({ selector: '[hlmTestInner]', providers: [provideHlmButtonConfig({ variant: 'ghost', size: undefined })] })
class InnerConfig {}

@Component({
	imports: [HlmButton, OuterConfig, InnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button hlmBtn data-testid="default">Default</button>
		<div hlmTestOuter>
			<button hlmBtn [variant]="unset()" [size]="unset()" data-testid="outer">Outer</button>
			<button hlmBtn variant="link" size="lg" data-testid="input">Input</button>
			<button hlmBtn [variant]="null" data-testid="null">No variant</button>
			<div hlmTestInner><button hlmBtn data-testid="inner">Inner</button></div>
		</div>
	`,
})
class ConfigHost {
	public readonly unset = signal<undefined>(undefined);
}

describe('provideHlmButtonConfig', () => {
	it.each([
		{ id: 'default', variants: ['variant-default', 'size-default'], rule: 'the defaults without a config' },
		{ id: 'outer', variants: ['variant-outline', 'size-sm'], rule: 'the config, also for a binding without a value' },
		{ id: 'inner', variants: ['variant-ghost', 'size-sm'], rule: 'the outer value of each key that is not set' },
		{ id: 'input', variants: ['variant-link', 'size-lg'], rule: 'the inputs over the config' },
		{ id: 'null', variants: ['size-sm'], rule: 'no variant class for null' },
	])('gives $rule', ({ id, variants }) => {
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		const classes = Array.from(document.querySelector(`[data-testid="${id}"]`)?.classList ?? []);
		expect(classes.filter((name) => /^spartan-button-(variant|size)-/.test(name)).sort()).toEqual(
			variants.map((name) => `spartan-button-${name}`).sort(),
		);
		fixture.destroy();
	});
});
