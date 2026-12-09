#!/usr/bin/env python3
"""Regenerate the small, Bootstrap-licensed CSS subset used by MGV.

Requires tinycss2 at build time. The published pages only need the Reboot,
grid, accordion, collapse, and utility declarations below. Keep the vendored
full Bootstrap source for attribution and in case more components are added.
"""
import re
from pathlib import Path
import tinycss2

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / 'vendor/bootstrap/bootstrap.min.css').read_text()
start = source.index('.row{')
reboot = source[:start]
classes = {
    'row', 'col', 'col-md-6', 'col-lg-3', 'col-lg-4', 'col-lg-5',
    'col-lg-6', 'col-lg-7', 'g-3', 'g-4', 'g-5',
    'd-flex', 'align-items-start', 'align-items-center', 'align-items-end',
    'justify-content-between', 'mb-0', 'mb-3', 'mb-4', 'mt-2', 'mt-3',
    'mt-4', 'mt-5', 'px-0', 'w-100', 'gap-2', 'gap-3',
    'visually-hidden', 'collapse', 'collapsing', 'collapsed',
}
selectors = [re.compile(r'(?<![\w-])\.' + re.escape(c) + r'(?![\w-])') for c in classes]

def keep(prelude):
    text = tinycss2.serialize(prelude)
    return '.accordion' in text or any(p.search(text) for p in selectors)

def subset(css):
    result = []
    for rule in tinycss2.parse_rule_list(css, skip_whitespace=True, skip_comments=True):
        if rule.type == 'qualified-rule' and keep(rule.prelude):
            result.append(tinycss2.serialize([rule]))
        elif rule.type == 'at-rule' and rule.content is not None:
            inside = subset(rule.content)
            if inside:
                result.append('@' + rule.at_keyword + tinycss2.serialize(rule.prelude) + '{' + inside + '}')
    return ''.join(result)

css = reboot + '\n/* MGV: the required Bootstrap grid, accordion, and utility rules only. */\n' \
    + subset(source[start:]) + '\n'
out = ROOT / 'vendor/bootstrap/bootstrap-used.css'
out.write_text(css)
print(f'{out}: {out.stat().st_size} bytes (source: {len(source)} bytes)')
