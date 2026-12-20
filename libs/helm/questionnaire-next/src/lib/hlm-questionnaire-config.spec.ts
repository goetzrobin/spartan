import type { Provider } from '@angular/core';
import { provideBrnQuestionnaireConfig } from '@spartan-ng/brain/questionnaire-next';
import { render } from '@testing-library/angular';
import { HlmQuestionnaireImports, provideHlmQuestionnaireConfig } from '../index';

const item = (name: string) => `
	<fieldset hlmQuestionnaireItem data-testid="${name}" name="${name}" required>
		<legend hlmQuestionnaireTitle>${name}</legend>
		<div hlmQuestionnaireChoices>
			<label hlmQuestionnaireChoice value="${name}-answer">Answer</label>
		</div>
	</fieldset>
`;

async function renderWith(root: string, providers: Provider[]): Promise<string[]> {
	const changes: string[] = [];
	const view = await render(
		`<form hlmQuestionnaire ${root} (itemChange)="changed($event)">${item('first')}${item('second')}</form>`,
		{
			imports: [...HlmQuestionnaireImports],
			providers,
			componentProperties: { changed: (name: string) => changes.push(name) },
		},
	);
	view.detectChanges();
	await view.fixture.whenStable();
	return changes;
}

describe('HlmQuestionnaire config', () => {
	it('does not report the first item on the first render by default [qst-21]', async () => {
		expect(await renderWith('', [])).toEqual([]);
	});

	it('lets the helm config win over the brain config [ng-qst-2]', async () => {
		const changes = await renderWith('', [
			provideBrnQuestionnaireConfig({ initialNavigation: false }),
			provideHlmQuestionnaireConfig({ initialNavigation: true }),
		]);

		expect(changes).toEqual(['first']);
		expect(document.activeElement?.getAttribute('data-testid')).toBe('first');
	});

	it('lets the input win over the helm config [ng-qst-2]', async () => {
		expect(
			await renderWith('[initialNavigation]="false"', [provideHlmQuestionnaireConfig({ initialNavigation: true })]),
		).toEqual([]);
	});

	it('takes the brain config when the helm config does not set it [ng-qst-2]', async () => {
		expect(
			await renderWith('', [
				provideHlmQuestionnaireConfig({}),
				provideBrnQuestionnaireConfig({ initialNavigation: true }),
			]),
		).toEqual(['first']);
	});
});
