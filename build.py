"""Builds index.html from src/. Edit src/, never index.html."""
from pathlib import Path
root = Path(__file__).resolve().parent

def read(n):
    return (root / 'src' / n).read_text(encoding='utf-8')

# Order matters: later files use names from earlier ones.
JS = ['core.js', 'judge_common.js', 'cases/names.js', 'cases/desk1_stories.js', 'cases/desk1_cases.js', 'cases/desk2_stories.js', 'cases/desk2_cases.js', 'cases/desk3_stories.js', 'cases/desk3_cases.js', 'cases/desk4_stories.js', 'cases/desk4_cases.js', 'desk1.js', 'desk2.js', 'desk3.js', 'desk4.js',
      'handbook_content.js', 'handbook.js', 'home.js']
script = '"use strict";\n' + '\n'.join(read(n) for n in JS)
out = (read('head.html') + read('body.html') + read('panels.css.html') + read('footer.html')
       + '<script>\n' + script + '\n</script>\n</body>\n</html>\n')
DASHES = chr(0x2014) + chr(0x2013)
assert not any(c in out for c in DASHES), 'no em or en dashes allowed'
(root / 'index.html').write_text(out, encoding='utf-8', newline='\n')
print('index.html', len(out), 'characters')
