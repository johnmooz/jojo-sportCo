import re,os,json,shutil
B='/home/claude/'
TX='Le fichier IPA s’installe depuis un ordinateur.'
def etapes(f,g,cl):
    b=(lambda t:f'<b>{t}</b>') if g else (lambda t:f'« {t} »')
    return (f'<ol><li>Sur ton PC ou ton Mac, télécharge <a href="{f}" download>{f}</a> et installe <a href="https://sideloadly.io/">Sideloadly</a>, gratuit.</li>'
    f'<li>Branche l’iPhone en USB et touche {b("Se fier")} sur son écran.</li><li>Dépose le fichier IPA dans Sideloadly, indique ton identifiant Apple, puis clique sur {b("Start")}.</li>'
    f'<li>Sur l’iPhone, ouvre Réglages, Confidentialité et sécurité, {b("Mode développeur")} : active-le et redémarre.</li>'
    f'<li>Dans Réglages, Général, {b("VPN et gestion de l’appareil")}, touche ton identifiant et fais confiance à l’application.</li></ol>'
    f'<p class="{cl}">Avec un identifiant Apple gratuit, Apple limite l’application à 7 jours : relance ensuite Sideloadly avec le même fichier. Trois applications de ce type au maximum par iPhone. L’icône ajoutée depuis Safari n’a aucune limite. Il faut iOS 16.4 ou plus récent.</p>')
G={}
def page(r,f):
    p=B+r+'/index.html';G[r]=[p,open(p).read(),f]
def rep(r,a,b):
    s=G[r][1];assert s.count(a)==1,(r,s.count(a),a);G[r][1]=s.replace(a,b)
def taille(f,r):
    m=os.path.getsize(B+r+'/'+f)/1e6;return f'{m:.0f}'
import sys
def go(T):
    r='johnmooz/fps';f='Breche.ipa';page(r,f)
    rep(r,'<a class="b" href="jeu/installer.html">Installer sur iPhone</a>',f'<a class="b" href="jeu/installer.html">Installer sur iPhone</a><a class="b s" href="{f}" download>Télécharger l’IPA ({T(f,r)}&nbsp;Mo)</a>')
    s=G[r][1];i=s.index('<details id="d-ios">');j=s.index('</div></details>',i);G[r][1]=s[:j]+'<p style="margin-top:14px"><b>Avec le fichier IPA</b>, depuis un ordinateur :</p>'+etapes(f,0,'n')+s[j:]
    r='jojo-raquette-';f='Jojo_Raquette.ipa';page(r,f)
    rep(r,'<a class="b" href="jeu/installer.html">Installer sur iPhone</a>',f'<div class="d"><a class="b" href="jeu/installer.html">Installer sur iPhone</a><a class="b s" href="{f}" download>Télécharger l’IPA ({T(f,r)} Mo)</a></div>')
    s=G[r][1];i=s.index('<details id="d-ios">');j=s.index('</div></details>',i);G[r][1]=s[:j]+'<p><b>Avec le fichier IPA</b>, depuis un ordinateur :</p>'+etapes(f,0,'n')+s[j:]
    r='lille-ville-ouverte';f='Lille_Ville_Ouverte_iPhone.ipa';page(r,f)
    rep(r,'<a class="bo" href="jeu/installer.html">Installer sur iPhone</a>',f'<a class="bo" href="jeu/installer.html">Installer sur iPhone</a><a class="bo ipa" href="{f}" download>Télécharger l’IPA ({T(f,r)} Mo)</a><p class="ip"><a href="#ipa">Comment installer l’IPA</a></p>')
    r='jojo-s-kart';f='Jojos_Kart_iPhone.ipa';page(r,f)
    rep(r,'<a class="bo" href="jeu/installer.html">Installer sur iPhone</a>',f'<a class="bo" href="jeu/installer.html">Installer sur iPhone</a><a class="bo sec ipa" href="{f}" download>Télécharger l’IPA ({T(f,r)} Mo)</a><p class="s"><a href="#ipa">Comment installer l’IPA</a></p>')
    rep(r,'<h2 id="casque">','<h2 id="ipa">Installer l’IPA sur iPhone ou iPad</h2>\n'+etapes(f,1,'s')+'\n<h2 id="casque">')
    r='jojo-s-party';f='Jojos_Party_iPhone.ipa';page(r,f)
    rep(r,'<a class="bo b2" href="jeu/installer.html">Installer sur l’iPhone</a>',f'<a class="bo b2" href="jeu/installer.html">Installer sur l’iPhone</a><a class="bo b2 ipa" href="{f}" download>Télécharger l’IPA ({T(f,r)} Mo)</a><a class="ip" href="#ipa">Comment installer l’IPA</a>')
    rep(r,'<h2>Installer sur le casque Quest</h2>','<h2 id="ipa">Installer l’IPA sur iPhone ou iPad</h2>'+etapes(f,1,'s')+'<h2>Installer sur le casque Quest</h2>')
    r='jojo-sportco';f='Jojo_Sport_Co.ipa';page(r,f)
    rep(r,'<a class="bo" href="#iphone">Installer sur iPhone</a>',f'<a class="bo" href="#iphone">Installer sur iPhone</a><a class="bo ipa" href="{f}" download>Télécharger l’IPA ({T(f,r)} Mo)</a>')
    rep(r,' Apple n’accepte pas les fichiers APK.</p>','</p>\n<p><b>Avec le fichier IPA</b>, depuis un ordinateur :</p>\n'+etapes(f,1,'n'))
    # Lille : l'aide va avant la section du casque
    r='lille-ville-ouverte';s=G[r][1];k=[m.start() for m in re.finditer(r'<h2',s) if m.start()<s.index('<b>Lille_Ville_Ouverte_Quest.apk</b>')][-1]
    G[r][1]=s[:k]+'<h2 id="ipa">Installer l’IPA sur iPhone ou iPad</h2>\n'+etapes('Lille_Ville_Ouverte_iPhone.ipa',1,'s')+'\n'+s[k:]
    for r,(p,s,f) in G.items():
        if 'ipa"' in s and '</style>' in s: s=s.replace('</style>','.ipa{margin-top:10px}.ip{margin:10px 0 0;flex:0!important}</style>',1)
        open(p,'w').write(s)
