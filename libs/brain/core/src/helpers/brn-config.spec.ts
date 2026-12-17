import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnConfig, brnLayeredConfig } from './brn-config';

interface TestConfig {
	readonly offset: number;
	readonly align: string;
	readonly delay: number;
}

const brain = brnLayeredConfig<TestConfig>('TestBrainConfig', { offset: 0, align: 'center', delay: 600 });
const helm = brnConfig<Partial<TestConfig>>('TestHelmConfig', { offset: 4 });

@Directive({ selector: '[brnTestRead]', exportAs: 'brnTestRead' })
class Read {
	public readonly config = brain.inject();
	public readonly text = `${this.config.offset} ${this.config.align} ${this.config.delay}`;
}

@Directive({
	selector: '[brnTestBase]',
	providers: [brain.provideLayer(() => ({ set: {}, defaults: { offset: 2, align: 'start' } }))],
	hostDirectives: [Read],
})
class Base {}

@Directive({
	selector: '[brnTestHelm]',
	providers: [brain.provideLayer(() => helm.injectLayer())],
	hostDirectives: [Base],
})
class Helm {}

@Directive({ selector: '[brnTestBrainOuter]', providers: [brain.provide({ offset: 10, align: 'end' })] })
class BrainOuter {}

@Directive({ selector: '[brnTestBrainInner]', providers: [brain.provide({ offset: 11, align: undefined })] })
class BrainInner {}

@Directive({ selector: '[brnTestHelmOuter]', providers: [helm.provide({ offset: 20, delay: 5 })] })
class HelmOuter {}

@Directive({ selector: '[brnTestHelmInner]', providers: [helm.provide({ offset: 21 })] })
class HelmInner {}

@Component({
	imports: [Read, Base, Helm, BrainOuter, BrainInner, HelmOuter, HelmInner],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p id="plain" brnTestRead></p>
		<p id="base" brnTestBase></p>
		<p id="helm" brnTestHelm><b id="nested" brnTestRead></b></p>
		<div brnTestBrainOuter>
			<p id="brain" brnTestHelm></p>
			<div brnTestBrainInner><p id="brain-inner" brnTestHelm></p></div>
			<div brnTestHelmOuter>
				<p id="over-brain" brnTestHelm></p>
				<div brnTestBrainInner><p id="by-layer" brnTestHelm></p></div>
				<div brnTestHelmInner><p id="helm-inner" brnTestHelm></p></div>
			</div>
		</div>
	`,
})
class Host {}

function textOf(id: string, providers: ReturnType<typeof brain.provide>[] = []): string {
	TestBed.configureTestingModule({ providers });
	const fixture = TestBed.createComponent(Host);
	const found = fixture.debugElement.query((node) => node.nativeElement.id === id);
	return found.injector.get(Read).text;
}

describe('brnConfig', () => {
	it.each([
		{ id: 'plain', text: '0 center 600', rule: 'takes the defaults' },
		{ id: 'base', text: '2 start 600', rule: 'puts the defaults of a layer over the defaults' },
		{
			id: 'helm',
			text: '4 start 600',
			rule: 'puts the defaults of an outer layer over those of the directive it hosts',
		},
		{ id: 'nested', text: '0 center 600', rule: 'does not pass a layer on to a nested element' },
		{ id: 'brain', text: '10 end 600', rule: 'puts a provided key over every default' },
		{ id: 'brain-inner', text: '11 end 600', rule: 'inherits each key that a nested provider does not set' },
		{ id: 'over-brain', text: '20 end 5', rule: 'puts the set keys of a layer over a provided key' },
		{ id: 'by-layer', text: '20 end 5', rule: 'orders by layer, also when the other provider is nearer' },
		{ id: 'helm-inner', text: '21 end 5', rule: 'inherits each key of the layer' },
	])('$rule', ({ id, text }) => {
		expect(textOf(id)).toBe(text);
	});

	it('inherits from the application to a component, per key', () => {
		expect(textOf('plain', [brain.provide({ delay: 1 })])).toBe('0 center 1');
	});

	it('inherits from the application below a nested provider, per key', () => {
		expect(textOf('brain-inner', [brain.provide({ delay: 1, offset: 9 })])).toBe('11 end 1');
	});
});
