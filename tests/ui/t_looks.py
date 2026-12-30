# Small, dark, large text: nothing cut or out of the screen.
from lib import app
OUT = "() => [...document.querySelectorAll('#phone button, #phone h2, #phone p')].filter(e => e.offsetParent && !e.closest('[inert],#cv,#sg,.sym,#files,.chips')).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 2); }).map(e => e.outerHTML.slice(0, 90))"
def tour(a, n):
    bad = []; see = lambda k: (a.ms(150), a.shot(f'{n}{k}'), bad.extend(a.ev(OUT)))
    a.run(); a.ms(300); see(1); a.tap('[data-t=code]'); see(2); a.tap('#folders'); a.ms(300); see('t'); a.ev("goBack()"); a.ms(250); a.ev("document.querySelector('#src').focus()"); see(3); a.ev("goBack()"); a.tap('[data-t=waves]'); see(4); a.tap('[data-t=build]'); see(5); a.tap('[data-act=menu]'); a.ms(350); see(6); a.ev("goBack()"); a.tap('#proj'); a.ms(350); see(7); a.ev("goBack()"); a.tap('[data-t=bench]'); a.tap('#add'); a.ms(350); see(8); a.tap('[data-act=addpart][data-v=seg7]'); a.ms(300); see(9)
    assert not bad, bad
with app(360, 600, dark=True) as a: a.ready(); tour(a, 'd')
with app(320, 560, reduced=True) as a: a.ready(); tour(a, 's')
# the terms of all the app holds, read in it
with app() as a:
    a.ready(); a.tap('[data-act=menu]'); a.ms(400); a.tap('[data-act=about]'); a.ms(400); a.shot('about'); a.tap('[data-act=licences]'); a.wait("document.querySelector('#sheet pre')?.textContent.length > 100000"); a.shot('licences')
    t = a.ev("document.querySelector('#sheet pre').textContent"); missing = [w for w in ('Pedro Maló', 'Apache License', 'symfpu', 'Eigen 3.4.0', 'Pepijn de Vos', 'SIL OPEN FONT LICENSE', 'AFFERO GENERAL PUBLIC LICENSE', '0BSD') if w not in t]; assert not missing, missing
    assert a.ev("(e => e.scrollWidth <= e.clientWidth + 1)(document.querySelector('#sheet'))"); a.ev('goBack()')
print('looks ok')
