import { provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import {
	BrnQuestionnaireControlledApp,
	BrnQuestionnaireDefaultApp,
	BrnQuestionnaireDefaultCheckedApp,
	BrnQuestionnaireDetailApp,
	BrnQuestionnaireDisabledDefaultApp,
	BrnQuestionnaireInputApp,
	BrnQuestionnaireMiddleApp,
	BrnQuestionnaireMissingApp,
	BrnQuestionnaireNumericApp,
} from './__tests__/brn-questionnaire-server-apps';

function selectorOf(app: Type<unknown>): string {
	return app.name.replace(/^Brn/, 'brn').replace(/([A-Z])/g, (letter) => `-${letter.toLowerCase()}`);
}

async function render(app: Type<unknown>): Promise<string> {
	const selector = selectorOf(app);
	return renderApplication(
		(context) =>
			bootstrapApplication(app, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
		{ document: `<html><head></head><body><${selector}></${selector}></body></html>`, url: '/' },
	);
}

function page(html: string) {
	const tag = (testId: string): string => {
		const found = new RegExp(`<[a-z0-9]+[^>]*data-testid="${testId}"[^>]*>`).exec(html)?.[0];
		if (found === undefined) throw new Error(`Missing test element: ${testId}`);
		return found;
	};
	const attribute = (testId: string, name: string): string | null =>
		new RegExp(` ${name}="([^"]*)"`).exec(tag(testId))?.[1] ?? null;
	const has = (testId: string, name: string): boolean => attribute(testId, name) !== null;
	const text = (testId: string): string =>
		new RegExp(`data-testid="${testId}"[^>]*>([^<]*)<`).exec(html)?.[1]?.trim() ?? '';
	return { attribute, has, text, hidden: (testId: string) => has(testId, 'hidden') };
}

describe('BrnQuestionnaire on the server', () => {
	it('renders collection progress, active item, actions, and shortcuts [qst-77]', async () => {
		const { attribute, has, hidden, text } = page(await render(BrnQuestionnaireDefaultApp));

		expect(attribute('root', 'data-current')).toBe('1');
		expect(attribute('root', 'data-total')).toBe('2');
		expect(has('root', 'data-first')).toBe(true);
		expect(text('progress')).toBe('Question 1 of 2');
		expect(attribute('progress', 'aria-valuenow')).toBe('1');
		expect(attribute('progress', 'aria-valuemax')).toBe('2');
		expect(has('scope', 'data-active')).toBe(true);
		expect(hidden('scope')).toBe(false);
		expect(hidden('disabled')).toBe(true);
		expect(hidden('detail')).toBe(true);
		expect(hidden('previous')).toBe(true);
		expect(hidden('skip')).toBe(true);
		expect(hidden('next')).toBe(false);
		expect(attribute('next', 'data-status')).toBe('unanswered');
		expect(hidden('submit')).toBe(true);
		expect(attribute('choice-delegation', 'data-shortcut')).toBe('A');
		expect(attribute('input-delegation', 'aria-keyshortcuts')).toBe('A');
		expect(has('choice-automatic', 'data-shortcut')).toBe(false);
		expect(hidden('shortcut-automatic')).toBe(true);
		expect(attribute('choice-questions', 'data-shortcut')).toBe('B');
	});

	it('renders a requested optional item and its applicable actions [qst-78]', async () => {
		const { attribute, has, hidden, text } = page(await render(BrnQuestionnaireDetailApp));

		expect(attribute('root', 'data-current')).toBe('2');
		expect(has('root', 'data-last')).toBe(true);
		expect(text('progress')).toBe('Question 2 of 2');
		expect(hidden('scope')).toBe(true);
		expect(has('detail', 'data-active')).toBe(true);
		expect(hidden('previous')).toBe(false);
		expect(hidden('skip')).toBe(false);
		expect(hidden('next')).toBe(true);
		expect(hidden('submit')).toBe(false);
	});

	it('renders a controlled item from the collection [qst-79]', async () => {
		const { has, hidden, text } = page(await render(BrnQuestionnaireControlledApp));

		expect(text('progress')).toBe('Question 2 of 2');
		expect(hidden('scope')).toBe(true);
		expect(has('detail', 'data-active')).toBe(true);
	});

	it('falls back from an invalid default item missing during render [qst-80]', async () => {
		const { has, hidden, text } = page(await render(BrnQuestionnaireMissingApp));

		expect(text('progress')).toBe('Question 1 of 2');
		expect(has('scope', 'data-active')).toBe(true);
		expect(hidden('detail')).toBe(true);
	});

	it('falls back from an invalid default item disabled during render [qst-81]', async () => {
		const { has, hidden, text } = page(await render(BrnQuestionnaireDisabledDefaultApp));

		expect(text('progress')).toBe('Question 1 of 2');
		expect(has('scope', 'data-active')).toBe(true);
		expect(hidden('detail')).toBe(true);
	});

	it('renders numeric shortcuts and leaves overflow choices unassigned [qst-82]', async () => {
		const { attribute, has } = page(await render(BrnQuestionnaireNumericApp));

		expect(attribute('choice-choice-1', 'data-shortcut')).toBe('1');
		expect(attribute('choice-choice-9', 'data-shortcut')).toBe('9');
		expect(has('choice-choice-10', 'data-shortcut')).toBe(false);
	});

	it('renders an input-only item without fixed-choice definitions [qst-83]', async () => {
		const { attribute, has, hidden, text } = page(await render(BrnQuestionnaireInputApp));

		expect(text('progress')).toBe('Question 1 of 1');
		expect(has('input', 'data-active')).toBe(true);
		expect(attribute('input-control', 'type')).toBe('text');
		expect(hidden('submit')).toBe(false);
	});

	it('renders both navigation directions for a middle item [qst-84]', async () => {
		const { hidden, text } = page(await render(BrnQuestionnaireMiddleApp));

		expect(text('progress')).toBe('Question 2 of 3');
		expect(hidden('previous')).toBe(false);
		expect(hidden('next')).toBe(false);
		expect(hidden('submit')).toBe(true);
	});

	it('renders a defaultChecked choice checked on the server, where shadcn renders it unchecked [qst-85]', async () => {
		const { has } = page(await render(BrnQuestionnaireDefaultCheckedApp));

		expect(has('input-default', 'checked')).toBe(true);
		expect(has('choice-default', 'data-checked')).toBe(true);
	});
});
