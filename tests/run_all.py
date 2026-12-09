"""Runs the syntax check and every test. Usage: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/run_all.py"""
import subprocess, sys, glob, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', '/opt/pw-browsers')
subprocess.run([sys.executable, os.path.join(root, 'build.py')], check=True)
for f in sorted(glob.glob(root + '/src/*.js') + glob.glob(root + '/src/cases/*.js')):
    subprocess.run(['node', '--check', f], check=True)
print('node --check ok')
failed = []
for t in ('text', 'consistency', 'ui', 'handbook', 'draft', 'analyst', 'conceal', 'desk2', 'desk3', 'desk4', 'golden', 'golden_more'):
    print('==', t, flush=True)
    if subprocess.run([sys.executable, os.path.join(root, 'tests', t + '.py')], cwd=root).returncode: failed.append(t)
print('FAILED: ' + ', '.join(failed) if failed else 'ALL TESTS PASSED'); sys.exit(1 if failed else 0)
