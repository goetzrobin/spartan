import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';

@Component({ imports: [BrnSelectImports], changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class OutsideHost {}

describe('a part of the select outside its root', () => {
	it.each([
		{ part: 'brnSelectTrigger', template: '<button brnSelectTrigger></button>' },
		{ part: 'brnSelectValue', template: '<brn-select-value />' },
		{ part: 'brnSelectLabel', template: '<span brnSelectLabel></span>' },
		{ part: 'brnSelectList', template: '<div brnSelectList></div>' },
		{ part: 'brnSelectItem', template: '<div brnSelectItem></div>' },
		{ part: 'brnSelectScrollUpArrow', template: '<div brnSelectScrollUpArrow></div>' },
		{ part: 'brnSelectScrollDownArrow', template: '<div brnSelectScrollDownArrow></div>' },
	])('throws a descriptive error when rendered outside <Select.Root> [sel-369]: $part', ({ part, template }) => {
		TestBed.overrideComponent(OutsideHost, { set: { template } });
		expect(() => TestBed.createComponent(OutsideHost)).toThrow(
			`BrnSelect: ${part} must be placed inside an element with brnSelect. ` +
				'It reads its state from that element. ' +
				`Fix: wrap ${part} in an element with \`brnSelect\`.`,
		);
	});
});
