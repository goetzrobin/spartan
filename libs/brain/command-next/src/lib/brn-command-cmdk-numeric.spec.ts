import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCommandImports } from '../index';
import { settle, shown, type } from './brn-command-testing.test';

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand>
			<input brnCommandInput placeholder="Search…" />
			<div brnCommandList>
				<div brnCommandEmpty>No results.</div>
				<div brnCommandItem value="removed">To be removed</div>
				<div brnCommandItem value="foo.bar112.value">Not to be removed</div>
			</div>
		</div>
	`,
})
class NumericHost {}

describe('command: behavior for numeric values', () => {
	it('filters on a numeric query [cmdk-34]', async () => {
		const fixture = TestBed.createComponent(NumericHost);
		await settle(fixture);
		await type(fixture, '112');
		expect(shown('[brnCommandItem][data-value="removed"]')).toHaveLength(0);
		expect(shown('[brnCommandItem][data-value="foo.bar112.value"]')).toHaveLength(1);
	});

	it('filters on a non-numeric query inside a dotted value [cmdk-35]', async () => {
		const fixture = TestBed.createComponent(NumericHost);
		await settle(fixture);
		await type(fixture, 'bar');
		expect(shown('[brnCommandItem][data-value="removed"]')).toHaveLength(0);
		expect(shown('[brnCommandItem][data-value="foo.bar112.value"]')).toHaveLength(1);
	});
});
