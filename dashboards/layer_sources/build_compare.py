"""Add the Step 6 Compare section to a protein quant page.

Usage: python3 build_compare.py <your_page.html> <output.html>
Only adds a <style> and a <script>; the page's own code is left as it is.
"""
import os, sys

here = os.path.dirname(os.path.abspath(__file__))
src, dst = sys.argv[1], sys.argv[2]
page = open(src, encoding="utf8").read()
css = open(os.path.join(here, "compare.css"), encoding="utf8").read()
js = open(os.path.join(here, "compare.js"), encoding="utf8").read()
assert page.count("</head>") == 1, "expected one </head>"
assert "cmpJs" not in page, "this page already has the Compare section"
page = page.replace("</head>", '<style id="cmpCss">\n' + css + "</style>\n</head>", 1)
i = page.rfind("</body>")
assert i > 0, "no </body> found"
page = page[:i] + '<script id="cmpJs">\n' + js + "</script>\n" + page[i:]
open(dst, "w", encoding="utf8").write(page)
print("built", dst, len(page), "bytes")
