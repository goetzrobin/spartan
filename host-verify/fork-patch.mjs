// Design g: puts the fork's `provideClassMerge` into the installed @angular/core 21.2.26 while Vite loads it.
// node_modules is not changed. Throws when an anchor is missing, which is what an Angular upgrade would hit.
import { transformSync } from 'esbuild';
import { readFileSync } from 'node:fs';
const here = new URL('./fork/', import.meta.url);
const ts = (f) => transformSync(readFileSync(new URL(f, here), 'utf8'), { loader: 'ts', target: 'es2022' }).code;
const strip = (c) =>
	c
		.replace(/^import [\s\S]*?;\n/gm, '')
		.replace(/^export \{[\s\S]*?\};?\n/gm, '')
		.replace(/^export /gm, '');
function replaceOnce(code, from, to) {
	if (code.split(from).length !== 2) throw new Error(`fork-patch: expected one match of: ${from}`);
	return code.replace(from, () => to);
}
export function patchChunk(code) {
	const R = (a, b) => (code = replaceOnce(code, a, b));
	R(
		'    setupStaticAttributes(lView[RENDERER], native, tNode);',
		'    setupStaticAttributes(lView[RENDERER], native, tNode, lView, wasLastNodeCreated());',
	);
	R(
		'      setupStaticAttributes(hostRenderer, hostElement, hostTNode);',
		'      setupStaticAttributes(hostRenderer, hostElement, hostTNode, rootLView, false);',
	);
	R(
		'function setupStaticAttributes(renderer, element, tNode) {',
		'function setupStaticAttributes(renderer, element, tNode, lView, isNewElement) {\n  const classMerger = lView[ENVIRONMENT].classMerger;',
	);
	R(
		'  if (classes !== null) {\n    writeDirectClass(',
		'  if (classMerger !== null) {\n    classMerger.writeStaticClasses(lView, tNode, element, isNewElement);\n  } else if (classes !== null) {\n    writeDirectClass(',
	);
	R(
		'    ngReflect,\n    tracingService\n  };',
		'    ngReflect,\n    classMerger: rootLViewInjector.get(CLASS_MERGE, null),\n    tracingService\n  };',
	);
	R(
		'  return (isLView(nodeAtIndex) ? nodeAtIndex : lView)[RENDERER];',
		'  const r = (isLView(nodeAtIndex) ? nodeAtIndex : lView)[RENDERER];\n  const classMerger = lView[ENVIRONMENT].classMerger;\n  return classMerger !== null ? classMerger.wrapRenderer(r) : r;',
	);
	R(
		'    } else {\n      updateStylingMap(tView, tNode, lView, lView[RENDERER], lView[bindingIndex + 1]',
		'    } else if (isClassBased && lView[ENVIRONMENT].classMerger !== null) {\n      if (tNode.type & 3) lView[ENVIRONMENT].classMerger.writeClasses(tView, tNode, lView, getNativeByIndex(getSelectedIndex(), lView));\n    } else {\n      updateStylingMap(tView, tNode, lView, lView[RENDERER], lView[bindingIndex + 1]',
	);
	R(
		'  const tData = tView.data;\n  const tRange = tData[bindingIndex + 1];\n  const higherPriorityValue',
		'  const tData = tView.data;\n  if (isClassBased && lView[ENVIRONMENT].classMerger !== null) {\n    lView[ENVIRONMENT].classMerger.writeClasses(tView, tNode, lView, getNativeByIndex(getSelectedIndex(), lView));\n    return;\n  }\n  const tRange = tData[bindingIndex + 1];\n  const higherPriorityValue',
	);
	const merger = strip(ts('packages_core_src_render3_styling_class_merge.ts'))
		.replace(/AttributeMarker\.ImplicitAttributes/g, '-1')
		.replace(/AttributeMarker\.Classes/g, '1')
		.replace(/RuntimeErrorCode\.INVALID_CLASS_MERGE_RESULT/g, '-999');
	const provide = strip(ts('packages_core_src_class_merge.ts'));
	R(
		'\nexport { AFTER_RENDER_PHASES,',
		`\n${merger}\n${provide}\nexport { provideClassMerge };\nexport { AFTER_RENDER_PHASES,`,
	);
	return code;
}
export const forkPlugin = () => ({
	name: 'fork-class-merge',
	enforce: 'pre',
	transform(code, id) {
		if (/@angular\/core\/fesm2022\/_debug_node-chunk\.mjs/.test(id)) return { code: patchChunk(code), map: null };
		if (/@angular\/core\/fesm2022\/core\.mjs/.test(id))
			return { code: `${code}\nexport { provideClassMerge } from './_debug_node-chunk.mjs';`, map: null };
		return null;
	},
});
