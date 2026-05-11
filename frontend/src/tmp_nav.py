from pathlib import Path
text=Path('"'"'App.jsx'"'"').read_text(encoding='"'"'utf-8'"'"')
start=text.index('{navTab === "dashboard"')
end=text.index('{navTab === "bills"', start)
print(text[start:end])
