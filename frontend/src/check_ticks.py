from pathlib import Path
text=Path('"'"'App.jsx'"'"').read_text(encoding='"'"'utf-8'"'"')
opened=False
for i,ch in enumerate(text):
    if ch=='"'"'`'"'"':
        opened = not opened
print('"'"'opened state'"'"', opened)
