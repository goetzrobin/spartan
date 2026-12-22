import { rule as avoidComponentStyles, RULE_NAME as avoidComponentStylesName } from './rules/avoid-component-styles';
import {
	rule as preferRxjsOperatorCompat,
	RULE_NAME as preferRxjsOperatorCompatName,
} from './rules/prefer-rxjs-operator-compat';

import {
	rule as componentTemplateLast,
	RULE_NAME as componentTemplateLastName,
} from './rules/component-directive-key-order';
import {
	rule as nextEffectNeedsReason,
	RULE_NAME as nextEffectNeedsReasonName,
} from './rules/next-effect-needs-reason';
import { rule as overlayBrandedUnits, RULE_NAME as overlayBrandedUnitsName } from './rules/overlay-branded-units';
import { rule as overlayCoreOwned, RULE_NAME as overlayCoreOwnedName } from './rules/overlay-core-owned';
import {
	rule as overlayExplicitStateTypes,
	RULE_NAME as overlayExplicitStateTypesName,
} from './rules/overlay-explicit-state-types';
import {
	rule as overlayNoClosureState,
	RULE_NAME as overlayNoClosureStateName,
} from './rules/overlay-no-closure-state';
import { rule as overlayNoDefaultCase, RULE_NAME as overlayNoDefaultCaseName } from './rules/overlay-no-default-case';
import { rule as overlayNoEffect, RULE_NAME as overlayNoEffectName } from './rules/overlay-no-effect';
import {
	rule as overlayNoLinkedSignal,
	RULE_NAME as overlayNoLinkedSignalName,
} from './rules/overlay-no-linked-signal';
import { rule as overlayNoModuleState, RULE_NAME as overlayNoModuleStateName } from './rules/overlay-no-module-state';
import {
	rule as overlayNoMutableFields,
	RULE_NAME as overlayNoMutableFieldsName,
} from './rules/overlay-no-mutable-fields';
import { rule as overlayNoOutputVeto, RULE_NAME as overlayNoOutputVetoName } from './rules/overlay-no-output-veto';
import { rule as overlayNoRawTimers, RULE_NAME as overlayNoRawTimersName } from './rules/overlay-no-raw-timers';
import {
	rule as overlayNoSignalFields,
	RULE_NAME as overlayNoSignalFieldsName,
} from './rules/overlay-no-signal-fields';
import { rule as overlayPureModel, RULE_NAME as overlayPureModelName } from './rules/overlay-pure-model';
import { rule as overlaySharedHelpers, RULE_NAME as overlaySharedHelpersName } from './rules/overlay-shared-helpers';
import {
	rule as overlaySharedVocabulary,
	RULE_NAME as overlaySharedVocabularyName,
} from './rules/overlay-shared-vocabulary';
import { rule as overlayTrueEvents, RULE_NAME as overlayTrueEventsName } from './rules/overlay-true-events';
import {
	rule as popoverNoPositionOptions,
	RULE_NAME as popoverNoPositionOptionsName,
} from './rules/popover-no-position-options';
import { rule as storyFormat, RULE_NAME as storyFormatName } from './rules/story-format';

/**
 * Import your custom workspace rules at the top of this file.
 *
 * For example:
 *
 * import { RULE_NAME as myCustomRuleName, rule as myCustomRule } from './rules/my-custom-rule';
 *
 * In order to quickly get started with writing rules you can use the
 * following generator command and provide your desired rule name:
 *
 * ```sh
 * npx nx g @nx/eslint:workspace-rule {{ NEW_RULE_NAME }}
 * ```
 */

module.exports = {
	/**
	 * Apply the imported custom rules here.
	 *
	 * For example (using the example import above):
	 *
	 * rules: {
	 *  [myCustomRuleName]: myCustomRule
	 * }
	 */
	rules: {
		[preferRxjsOperatorCompatName]: preferRxjsOperatorCompat,
		[componentTemplateLastName]: componentTemplateLast,
		[avoidComponentStylesName]: avoidComponentStyles,
		[storyFormatName]: storyFormat,
		[popoverNoPositionOptionsName]: popoverNoPositionOptions,
		[overlayExplicitStateTypesName]: overlayExplicitStateTypes,
		[overlayNoClosureStateName]: overlayNoClosureState,
		[overlayNoDefaultCaseName]: overlayNoDefaultCase,
		[overlayNoModuleStateName]: overlayNoModuleState,
		[overlayNoMutableFieldsName]: overlayNoMutableFields,
		[overlayNoOutputVetoName]: overlayNoOutputVeto,
		[overlayNoRawTimersName]: overlayNoRawTimers,
		[overlayPureModelName]: overlayPureModel,
		[overlaySharedVocabularyName]: overlaySharedVocabulary,
		[overlayTrueEventsName]: overlayTrueEvents,
		[overlayBrandedUnitsName]: overlayBrandedUnits,
		[overlayNoEffectName]: overlayNoEffect,
		[nextEffectNeedsReasonName]: nextEffectNeedsReason,
		[overlayNoLinkedSignalName]: overlayNoLinkedSignal,
		[overlayNoSignalFieldsName]: overlayNoSignalFields,
		[overlayCoreOwnedName]: overlayCoreOwned,
		[overlaySharedHelpersName]: overlaySharedHelpers,
	},
};
