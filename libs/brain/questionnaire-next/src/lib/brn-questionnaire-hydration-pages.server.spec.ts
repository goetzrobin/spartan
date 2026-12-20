import { provideZonelessChangeDetection, reflectComponentType, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import {
	BrnQuestionnaireAlignedApp,
	BrnQuestionnaireDuplicatesApp,
	BrnQuestionnaireDynamicApp,
	BrnQuestionnaireMetadataApp,
	BrnQuestionnaireOmittedApp,
	BrnQuestionnaireOrderApp,
	BrnQuestionnaireWarningApp,
} from './__tests__/brn-questionnaire-hydration-apps';
import { BrnQuestionnaireDefaultApp, BrnQuestionnaireMissingApp } from './__tests__/brn-questionnaire-server-apps';

const PAGES: readonly (readonly [string, Type<unknown>])[] = [
	['default', BrnQuestionnaireDefaultApp],
	['missing', BrnQuestionnaireMissingApp],
	['order', BrnQuestionnaireOrderApp],
	['metadata', BrnQuestionnaireMetadataApp],
	['duplicates', BrnQuestionnaireDuplicatesApp],
	['dynamic', BrnQuestionnaireDynamicApp],
	['aligned', BrnQuestionnaireAlignedApp],
	['warning', BrnQuestionnaireWarningApp],
	['omitted', BrnQuestionnaireOmittedApp],
];

async function render(app: Type<unknown>): Promise<string> {
	const selector = reflectComponentType(app)?.selector ?? '';
	return renderApplication(
		(context) =>
			bootstrapApplication(
				app,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection(), provideClientHydration()] },
				context,
			),
		{ document: `<html><head></head><body><${selector}></${selector}></body></html>`, url: '/' },
	);
}

function withStableTemplateIds(body: string): string {
	const ids = new Map<string, string>();
	return body.replace(/"t\d+"/g, (id) => ids.get(id) ?? ids.set(id, `"t${ids.size}"`).get(id) ?? id);
}

describe('BrnQuestionnaire hydration pages', () => {
	for (const [name, app] of PAGES) {
		it(`keeps the ${name} page the hydration spec hydrates up to date`, async () => {
			const html = await render(app);
			const body = (/<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
			await expect(withStableTemplateIds(body)).toMatchFileSnapshot(
				`./__tests__/brn-questionnaire-${name}-hydration.html`,
			);
		});
	}
});
