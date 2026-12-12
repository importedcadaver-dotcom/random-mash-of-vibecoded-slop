"""Render Button_Dossier.md as a readable and responsive private Site reference."""
from html import escape
from pathlib import Path
import re
base=Path(__file__).resolve().parents[1]
lines=(base/'Button_Dossier.md').read_text().splitlines()
def inline(s):
    s=escape(s,quote=False)
    return re.sub('(?<!\\*)\\*([^*]+)\\*(?!\\*)',r'<em>\1</em>',re.sub(r'\*\*(.*?)\*\*',r'<strong>\1</strong>',s))
out=[];i=0
while i<len(lines):
    l=lines[i].strip()
    if not l: i+=1;continue
    if l.startswith('|'):
        header=[x.strip() for x in l.strip('|').split('|')];i+=2
        t='<div class="table-wrap" tabindex="0" aria-label="Scroll table if needed"><table><thead><tr>'+''.join('<th scope="col">'+inline(x)+'</th>' for x in header)+'</tr></thead><tbody>'
        while i<len(lines) and lines[i].lstrip().startswith('|'):
            t+='<tr>'+''.join('<td>'+inline(x.strip())+'</td>' for x in lines[i].strip().strip('|').split('|'))+'</tr>';i+=1
        out.append(t+'</tbody></table></div>');continue
    if l.startswith('#'):
        h=len(l)-len(l.lstrip('#'));out.append(f'<h{h}>'+inline(l[h:].strip())+f'</h{h}>')
    elif l.startswith('- ') or re.match(r'^\d+\. ',l):
        ol=l[0].isdigit();list_tag='ol' if ol else 'ul'
        out.append('<'+list_tag+'>')
        pattern=r'^\d+\. ' if ol else r'^- '
        while i<len(lines) and re.match(pattern,lines[i]):
            out.append('<li>'+inline(re.sub(pattern,'',lines[i]))+'</li>');i+=1
        out.append('</'+list_tag+'>');continue
    elif l.startswith('> '):out.append('<blockquote>'+inline(l[2:])+'</blockquote>')
    else:out.append('<p>'+inline(l)+'</p>')
    i+=1
head='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Button · Bear Cub Dossier</title>
<link rel="stylesheet" href="./dossier.css">
<body><header class="dos-hero"><div><a href="./">Back to the cabinet</a> <span>HONEYWORKS ARCADE / CHARACTER FILE</span></div><img src="./assets/button-idle.webp" alt="Button, seated"></header><main>'''
(base/'dist'/'button-dossier.html').write_text(head+'\n'.join(out)+'</main></body></html>')
