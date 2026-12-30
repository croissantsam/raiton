# selectors — raikou.selectors

Selector parser, matcher, and specificity (Selectors Level 4),
consuming DOM trees and CSS rule preludes (§3.2).

Status: Implemented (subset). Parser covers type/universal with
namespace prefixes, class/id/attribute selectors, combinators,
structural pseudo-classes incl. `:nth-*` with `of S`, logical
pseudo-classes `:not`/`:is`/`:where`/`:has`, `:lang`/`:dir`,
:link-family, basic form-state pseudo-classes, and pseudo-elements
(parsed; element matching false). Dynamic-state pseudo-classes
parse as valid but match false (no browsing context yet). Scoped query
Slice 48 adds `focus_within.blood`: `:focus-within` matches the focused
element and its flat-tree ancestors (following assigned slots and shadow
hosts, stopping at unassigned light children). Slice 72 adds
`pseudo_state.blood`: `:modal` matches a dialog marked modal in DOM state,
`:popover-open` matches open popover state, and `:open` keeps its existing
check; slice 101 makes `:defined` use DOM custom-defined state for custom
element names; other dynamic pseudo-classes still match false.
`match.blood` drops under the 1000-line limit.

Slice 47 fixes selector-list parsing when a compound after whitespace starts
with a non-token component such as an attribute SimpleBlock, and makes
`:root` match any element whose parent is a document node (including
detached XML documents).

The matching helpers (`query.blood`: `query_selector_all_scoped`,
`query_selector_scoped`, plus the document-level `query_selector_all`/
`query_selector`) serve the JS `querySelector`/`querySelectorAll`
bindings (M4d slice 4). M4d slice 18 preserves identifier case in the AST;
matching is case-sensitive on local names in XML documents and ASCII
case-insensitive in HTML documents, supports `*|` namespace attribute
matching, and `has_specified_namespace` lets the bridge reject named
namespace prefixes in `querySelector` with SyntaxError.

M4d slice 32 adds `:disabled`/`:enabled` inheritance from ancestor disabled
fieldsets (first `<legend>` subtree excluded), disabled `<optgroup>`
parents for options, and moves the form-state helpers to `pseudo_form.blood`.

M4d slice 75 adds `pseudo_match.blood` with `matches_pseudo` and
`match_specificity_pseudo`. These functions match selectors whose subject
compound ends in a requested pseudo-element such as `::first-letter`,
`::before` or `::after`; the base compounds still use normal matching.

Contract: [CONTRACT.md](CONTRACT.md). Tests: inline in
`selector_s47_tests.blood` (slice 47 parser scoping and XML `:root` tests),
`selectors.blood` (parsing, An+B microsyntax, namespaces) and
`match.blood` (query counts, structural/logical pseudos,
specificity spec examples), `pseudo_form.blood` (`:disabled` fieldset
rules), `query.blood` (scoped queries and `:scope`), plus seeded property test.
Pseudo-element matching is tested from `style_pseudo_tests.blood`.

M4d slice 90: `selector_anb.blood` holds the An+B microsyntax helpers and
`selectors_tests.blood` holds parser tests plus `sel_ok`/`nth_of` test
helpers (moved out of `selectors.blood` to keep it under 1000 lines).
Pseudo-element names are validated; `:target` and `:link`/`:any-link`
matching live in `pseudo_state.blood`; `|` selectors match only
no-namespace elements; `has_specified_namespace` scans nested selector
arguments except forgiving `:is`/`:where`/`:has`. Limits: selector-heavy
WPT files take about 20s.

M4d slice 128 (2026-12-29): `:fullscreen` matching lives in `pseudo_state.blood` and uses per-document fullscreen state from `engine/dom/top_layer.blood`.

Slice 132: `serialize.blood` provides selector/An+B canonical serialization for CSSOM `selectorText`; `selector_anb.blood` accepts `-n- <signless>`; `css/selectors` WPT baseline added (4374 PASS floor).

Slice 134 adds `:focus` and `:focus-visible` matching in `match.blood`/`focus_within.blood` (focused element from the document arena plus simplified document focus-visible flag and texty/contenteditable control fallback).

Slice 135 completes the focus/form-state selector cluster: `focus_match.blood` holds `:hover`/`:active`/`:focus`/`:focus-visible`/`:focus-within` matching with top-layer stop in `focus_within.blood`; `selectors.blood` accepts `-webkit-` vendor pseudo-elements and rejects pseudo-elements after pseudo-elements, `serialize.blood` escapes pseudo-element idents; `form_state_match.blood` plus `form_state_default.blood` implement enabled/disabled/checked/required/optional/read-only/read-write/placeholder-shown/default/valid/invalid/user-valid/user-invalid/in-range/out-of-range; `pseudo_form.blood` delegates validity to the shared helper. Tests: `slice135_tests.blood`.

Slice 136: `class_match.blood` adds quirks-aware class/class-prefix/id matching; `has_match.blood` holds relational `:has()` matching (shadow-tree `:host:has`, split to keep `match.blood` under 1000 lines); `heading_match.blood` adds `:heading()` and nested `:has()` validation/blocking; `selector_args.blood` holds pseudo argument/placement helpers; `.foo-*` class-prefix parsing/specificity/serialization; `:has-slotted`, `:host(args)`, `:host-context()`, `::slotted`, `:state()`; option/fieldset `:disabled` inheritance. Tests: `slice136_tests.blood`.

Slice 137: CSSOM nested selectors/`CSS.supports` strictness, `@scope` and nested `&` replacement in `style_rules.blood`; `attr_match.blood` split from `match.blood` with namespace/HTML case-insensitive attribute matching; forgiving `:is`/`:where`/`:has` raw serialization and nested `:has()` stripping; `:dir()` auto/bidi inheritance algorithm, `:lang()` subtag length limit, `:heading()` local-name parsing and An+B INT clamp.
Slice 138: selector top-layer/active/hover timing in `match.blood`/`pseudo_match.blood`; `@namespace` URI resolution and namespace URI case semantics (`selectors.blood`, `attr_match.blood`); featureless host matching for shadow-scoped rules (`match.blood`); `::part()` matching/invalidation hook (`pseudo_match.blood`); strict forgiving/`::slotted` edge fixes (`selector_args.blood`); `:stalled`/`:buffering` state matching (`pseudo_state.blood`); nth namespace and is/who specificity shadow edges.

Slice 139: closed the remaining selector suite: `has_match.blood` fast descendant/adjacent-sibling `:has()` walks, `selector_args.blood` `comps_have_bad_token` rejecting unmatched closing delimiters in forgiving `:is()`/`:where()` arguments, and the DOM/bridge performance fixes (lazy live collections, O(1) append/remove bookkeeping, window named-id cache) removed the `has-complexity` and `target-pseudo-in-has` timeouts. `css/selectors` 6146 PASS / 0 FAIL / 0 TIMEOUT.
