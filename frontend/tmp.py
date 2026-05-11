import re,sys
from pathlib import Path
text=Path('"'"'node_modules/vite/dist/node/chunks/node.js'"'"').read_text(encoding='"'"'utf-8'"'"')
m=re.search(r'exec\("'"'net use'"'""'"'""'"'"', text)
sys.stdout.write(text[m.start():m.start()+260])
