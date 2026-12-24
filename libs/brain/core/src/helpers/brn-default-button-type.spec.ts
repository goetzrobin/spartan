import {
	ChangeDetectionStrategy,
	Component,
	createComponent,
	Directive,
	EnvironmentInjector,
	signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnDefaultButtonType } from './brn-default-button-type';

@Directive({ selector: '[brnTestPart]' })
class Part {
	constructor() {
		brnDefaultButtonType();
	}
}

@Component({
	selector: 'brn-test-types',
	imports: [Part],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnTestPart data-testid="none">x</button>
		<button brnTestPart data-testid="static" type="submit">x</button>
		<button brnTestPart data-testid="property" [type]="type()">x</button>
		<button brnTestPart data-testid="attribute" [attr.type]="type()">x</button>
		<a brnTestPart data-testid="link" href="#">x</a>
		<div brnTestPart data-testid="element">x</div>
	`,
})
class Types {
	public readonly type = signal<'reset' | 'submit'>('submit');
}

@Component({
	selector: 'brn-test-created',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: 'x',
})
class Created {}

describe('brnDefaultButtonType', () => {
	const typeOf = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.getAttribute('type');

	it('sets the type button on a button that has none, and leaves every type of the user alone', async () => {
		const fixture = TestBed.createComponent(Types);
		await fixture.whenStable();

		expect(typeOf('none')).toBe('button');
		expect(typeOf('static')).toBe('submit');
		expect(typeOf('property')).toBe('submit');
		expect(typeOf('attribute')).toBe('submit');

		fixture.componentInstance.type.set('reset');
		await fixture.whenStable();
		expect(typeOf('property')).toBe('reset');
		expect(typeOf('attribute')).toBe('reset');
	});

	it('sets no type on another element', async () => {
		await TestBed.createComponent(Types).whenStable();

		expect(typeOf('link')).toBeNull();
		expect(typeOf('element')).toBeNull();
	});

	it('sets it on a button that code makes the element of a component', () => {
		const element = document.createElement('button');
		const created = createComponent(Created, {
			environmentInjector: TestBed.inject(EnvironmentInjector),
			hostElement: element,
			directives: [Part],
		});

		expect(element.getAttribute('type')).toBe('button');
		created.destroy();
	});
});
