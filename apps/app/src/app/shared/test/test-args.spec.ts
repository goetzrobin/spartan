import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { applyTestArgs, booleanArg, nullable, numberArg, oneOf, optional, textArg } from './test-args';

class Page {
	public label = 'Save';
	public disabled = false;
	public count = 1;
	public side: 'left' | 'right' = 'left';
	public icon: string | null | undefined = 'check';
}

function pageWith(args: string | null): Page {
	TestBed.resetTestingModule();
	TestBed.configureTestingModule({
		providers: [
			{ provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(args ? { args } : {}) } } },
		],
	});
	return TestBed.runInInjectionContext(() => {
		const page = new Page();
		applyTestArgs<Page>(page, {
			label: textArg,
			disabled: booleanArg,
			count: numberArg,
			side: oneOf('left', 'right'),
			icon: optional(nullable(textArg)),
		});
		return page;
	});
}

describe('applyTestArgs', () => {
	it('keeps the defaults when the URL sets nothing', () => {
		expect(pageWith(null)).toEqual(new Page());
	});

	it('reads each arg as the type of its field', () => {
		const page = pageWith('label:Go;disabled:true;count:3;side:right;icon:!null');
		expect(page.label).toBe('Go');
		expect(page.disabled).toBe(true);
		expect(page.count).toBe(3);
		expect(page.side).toBe('right');
		expect(page.icon).toBeNull();
		expect(pageWith('icon:!undefined').icon).toBeUndefined();
	});

	it('throws on a value that does not fit the field', () => {
		expect(() => pageWith('disabled:yes')).toThrow('The test arg "disabled" takes true or false, not "yes".');
		expect(() => pageWith('count:many')).toThrow('takes a number');
		expect(() => pageWith('side:top')).toThrow('takes one of left, right');
	});

	it('throws on an arg the page does not take', () => {
		expect(() => pageWith('size:lg')).toThrow('Test page does not take the arg "size".');
	});
});
