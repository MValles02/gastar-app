// Styling that bypasses the tokens in app.css: a raw colour (#hex, rgb(), oklch()…), a Tailwind
// arbitrary value (`p-[3px]`) or a default-palette colour (`bg-red-500`). Every string is
// checked, so class lists built in script count too; the shadcn parts in components/ui may use
// arbitrary values.
const COLOR =
	/(?<![\w&#/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;
const ARBITRARY = /^!?-?[a-z][a-z0-9-]*-\[[^\]\s]+\](?:\/\S+)?!?$/;
const PALETTE =
	/-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}|black|white)(?:\/\S+)?!?$/;
const UI = /src[\\/]lib[\\/]components[\\/]ui[\\/]/;
const IMPORT_PARENTS = new Set([
	'ImportDeclaration',
	'ExportAllDeclaration',
	'ExportNamedDeclaration',
	'ImportExpression'
]);

/** A class token without its variants: `[&>svg]:mt-px` → `mt-px`. */
function utility(token) {
	let depth = 0;
	let start = 0;
	for (let i = 0; i < token.length; i++) {
		const c = token[i];
		if (c === '[' || c === '(') depth++;
		else if (c === ']' || c === ')') depth--;
		else if (c === ':' && depth === 0) start = i + 1;
	}
	return token.slice(start);
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
	meta: {
		type: 'problem',
		schema: [],
		messages: {
			color: 'Raw colour: use a token from app.css.',
			arbitrary: 'Arbitrary Tailwind value "{{token}}": use a token from app.css.',
			palette: 'Default-palette colour "{{token}}": use a semantic colour token.'
		}
	},
	create(context) {
		const classesFree = UI.test(context.filename);

		function check(node, value) {
			if (COLOR.test(value)) context.report({ node, messageId: 'color' });
			if (classesFree || /^(?:\/|[a-z]+:\/\/)/.test(value)) return;
			for (const token of value.split(/\s+/)) {
				const u = utility(token);
				if (ARBITRARY.test(u)) context.report({ node, messageId: 'arbitrary', data: { token } });
				else if (PALETTE.test(u)) context.report({ node, messageId: 'palette', data: { token } });
			}
		}

		return {
			Literal(node) {
				if (typeof node.value !== 'string' || IMPORT_PARENTS.has(node.parent?.type)) return;
				check(node, node.value);
			},
			TemplateElement(node) {
				check(node, node.value.cooked ?? node.value.raw);
			},
			SvelteLiteral(node) {
				check(node, node.value);
			},
			SvelteText(node) {
				if (node.parent.type !== 'SvelteStyleElement') return;
				check(node, node.value.replace(/\/\*[\s\S]*?\*\//g, ''));
			}
		};
	}
};
