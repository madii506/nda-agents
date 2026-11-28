# builds the four pages of nda from one head and one nav
import os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.environ.get('NDA_SITE', '').rstrip('/')
V = os.environ.get('V', '1')


def eb(n, text):
    return f'<div class="eb"><span class="num">{n}</span><span class="ebt">{text}</span></div>'


def kk(t):
    return f'<span class="kk">{t}</span>'


ICON = {
    'bal': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/></svg>',
    'pay': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h13M13 7l5 5-5 5"/></svg>',
    'coin': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M12 7.5v9M9.5 9.5h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4"/></svg>',
    'clock': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
}
X_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>'

HEAD = '''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#eceef2">
<link rel="icon" href="/assets/img/fav.svg" type="image/svg+xml"><link rel="icon" href="/assets/img/fav-32.png" sizes="32x32"><link rel="apple-touch-icon" href="/assets/img/touch-180.png">
<meta property="og:type" content="website"><meta property="og:title" content="nda: non-disclosure agents"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{site}/assets/img/og.jpg"><meta property="og:url" content="{site}{path}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{site}/assets/img/og.jpg">
<link rel="preload" href="/assets/fonts/mono-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/n.css?v={v}">
</head>
<body data-page="{page}">
<div class="prog"></div>
<header class="top">
  <a class="mark" href="/" aria-label="nda home"><span class="ag"></span>nda</a>
  <nav class="nav">{links}</nav>
  <div class="right"><a class="xbtn hide" id="xbtn" href="#" target="_blank" rel="noopener" aria-label="nda on X">{x}</a><a class="cbtn" href="/console">hire your agent <span class="ar">→</span></a><button class="wbtn" id="wbtn" type="button"><span class="d"></span><span class="t">connect</span></button><button class="menu" type="button" aria-label="menu">≡</button></div>
</header>
<div class="sheet"><button class="x" type="button" aria-label="close">✕</button>{sheet}</div>
'''
LINKS = [('/#how', 'how it works', ''), ('/#nda', 'the agreement', ''), ('/#shell', 'shell', 'n3'), ('/#ops', 'opsec', 'n3'), ('/#ring', 'live ring', ''), ('/#kit', 'kit', 'n2'), ('/docs', 'docs', '')]
SHEET = [('/', 'home'), ('/#contents', 'contents'), ('/#how', 'how it works'), ('/#nda', 'the agreement'), ('/#hood', 'under the hood'), ('/#shell', 'the shell'), ('/#ops', 'opsec'), ('/#rules', 'rules'), ('/#sign', 'sign it'), ('/#ring', 'live ring'), ('/#ask', 'lookup'), ('/#kit', 'the kit'), ('/#terms', 'glossary'), ('/#faq', 'faq'), ('/docs', 'docs'), ('/console', 'hire your agent')]


def page(name, path, title, desc, body, script):
    pre = '<script src="/assets/js/pre.js?v=' + V + '"></script>\n' if name == 'home' else ''
    links = ''.join(f'<a href="{h}"{f" class=\"{c}\"" if c else ""}>{t}</a>' for h, t, c in LINKS)
    sheet = ''.join(f'<a href="{h}">{t}</a>' for h, t in SHEET)
    out = HEAD.format(title=title, desc=desc, site=SITE, path=path, v=V, page=name, links=links, sheet=sheet, x=X_SVG).replace('</head>', pre + '</head>') + body
    out += f'\n<script type="module" src="/assets/js/{script}.js?v={V}"></script>\n</body></html>\n'
    open(os.path.join(ROOT, f'{name if name != "home" else "index"}.html'), 'w').write(out)


DESC = "non-disclosure agents. onchain privacy, run by your own agent: it keeps your balance, your amounts and your coins sealed on Solana Privacy Rings, and signs everything itself."

# the agent's signature: one stroke, drawn when the agreement scrolls in
SIG_AGENT = '<svg viewBox="0 0 220 64" aria-hidden="true"><path style="--len:520" d="M6 44 C 14 18, 30 8, 28 30 C 26 50, 38 54, 48 34 C 56 18, 64 16, 66 34 C 68 50, 80 50, 88 30 C 94 16, 104 14, 104 32 C 104 46, 116 48, 126 30 C 134 18, 146 20, 150 34 C 154 46, 170 46, 182 28 C 190 18, 202 20, 214 26"/></svg>'


# the naive timeline: one in, the same one out, an hour later. a diagram, no numbers.
def tl_naive():
    return ('<svg viewBox="0 0 560 210" role="img" aria-label="one deposit and one equal withdrawal, linked">'
            '<line class="axis" x1="20" y1="105" x2="540" y2="105"/>'
            '<text class="lab" x="20" y="196">in</text><text class="lab" x="520" y="196" text-anchor="end">out</text>'
            '<rect class="inb" x="70" y="35" width="30" height="70" rx="3" style="transition-delay:.1s"/>'
            '<rect class="outb" x="400" y="105" width="30" height="70" rx="3" style="transition-delay:.5s"/>'
            '<path class="lk" d="M85 35 C 85 -10, 415 -10, 415 175" style="transition-delay:1s"/>'
            '<text class="lab" x="85" y="26" text-anchor="middle">all of it</text><text class="lab" x="415" y="192" text-anchor="middle">all of it</text>'
            '</svg>')


def tl_agent():
    # pieces of the same total, at spread-out times. heights sum to the deposit's height.
    pieces = [(150, 13), (238, 21), (312, 9), (396, 17), (478, 10)]
    out = ('<svg viewBox="0 0 560 210" id="opSvg" role="img" aria-label="one deposit, then random pieces out at random times">'
           '<line class="axis" x1="20" y1="105" x2="540" y2="105"/>'
           '<text class="lab" x="20" y="196">in</text><text class="lab" x="520" y="196" text-anchor="end">out, in pieces</text>'
           '<rect class="inb" x="70" y="35" width="30" height="70" rx="3" style="transition-delay:.1s"/>'
           '<text class="lab" x="85" y="26" text-anchor="middle">all of it</text><g id="opOut">')
    for i, (x, h) in enumerate(pieces):
        out += f'<rect class="outb fl" x="{x}" y="105" width="22" height="{h}" rx="3" style="transition-delay:{0.45 + i * 0.12:.2f}s;animation-delay:{(x + 11 - 20) / 520 * 6:.2f}s"/>'
        out += f'<path class="lk fail" d="M85 35 C 85 0, {x + 11} 0, {x + 11} {105 + h}" style="transition-delay:{1.2 + i * 0.1:.2f}s"/>'
    out += '</g><line class="cur" x1="20" y1="12" x2="20" y2="186"/></svg>'
    return out



def node(x, y, w, h, title, sub, cls=''):
    return (f'<g class="nd {cls}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14"/>'
            f'<text x="{x + 20}" y="{y + 36}" class="t">{title}</text><text x="{x + 20}" y="{y + 60}" class="s">{sub}</text></g>')


def wire(d, label, lx, ly, dur, delay=0, cls=''):
    return (f'<path d="{d}" class="wr {cls}"/><text x="{lx}" y="{ly}" class="wl">{label}</text>'
            f'<circle r="4.5" class="pk {cls}"><animateMotion dur="{dur}s" begin="{delay}s" repeatCount="indefinite" path="{d}"/></circle>')


HOOD_W = ('<svg class="hw" viewBox="0 0 1200 470" role="img" aria-label="a private payment, end to end">'
          + wire('M250 235 H330', 'intent', 262, 220, 1.6)
          + wire('M560 235 H640', 'approved', 566, 220, 1.6, .5)
          + wire('M870 215 C 930 215, 930 95, 990 95', '', 900, 140, 2.2, .9, 'en')
          + wire('M990 135 C 900 135, 900 235, 870 235', 'a proof', 892, 205, 2.2, 1.6)
          + wire('M755 290 V360', 'one signed transaction', 770, 334, 1.8, 2.1)
          + wire('M990 380 C 930 380, 930 260, 870 255', 'encrypted notes', 940, 300, 2.4, .3, 'en')
          + node(20, 195, 230, 80, 'your agent', 'its key stays with you', 'me')
          + node(330, 195, 230, 80, 'nda · rules', 'caps, daily, allow list')
          + node(640, 195, 230, 95, 'privacy rings SDK', 'builds, signs, decrypts')
          + node(990, 55, 190, 95, 'prover', 'sees inputs encrypted', 'far')
          + node(990, 330, 190, 95, 'indexer', 'encrypted state', 'far')
          + node(620, 360, 270, 80, 'solana · the ring', 'checks the proof', 'sol')
          + '</svg>')
HOOD_N = ('<svg class="hn" viewBox="0 0 400 860" role="img" aria-label="a private payment, end to end">'
          + wire('M200 110 V170', 'intent', 214, 146, 1.4)
          + wire('M200 260 V320', 'approved', 214, 296, 1.4, .4)
          + wire('M120 410 V480', 'inputs, encrypted', 26, 452, 1.8, .8, 'en')
          + wire('M280 480 V410', 'a proof', 290, 452, 1.8, 1.3)
          + wire('M200 600 V660', 'one signed transaction', 214, 636, 1.5, 1.8)
          + node(60, 30, 280, 80, 'your agent', 'its key stays with you', 'me')
          + node(60, 170, 280, 90, 'nda · rules', 'caps, daily, allow list')
          + node(60, 320, 280, 90, 'privacy rings SDK', 'builds, signs, decrypts')
          + node(30, 480, 160, 120, 'prover', 'attested', 'far')
          + node(210, 480, 160, 120, 'indexer', 'encrypted', 'far')
          + node(60, 660, 280, 90, 'solana · the ring', 'checks the proof', 'sol')
          + '</svg>')

TOC = [('leak', 'the problem', 'your wallet is a public document'), ('how', 'how it works', 'hire, fund, shield, pay, take out'), ('nda', 'the agreement', 'the terms your agent works under'),
       ('hood', 'under the hood', 'one private payment, end to end'), ('shell', 'the shell', 'a real shell, wired to solana'), ('ops', 'opsec', 'why your agent drips money out'),
       ('rules', 'rules', 'caps and lists, checked before any proof'), ('uses', 'who it\'s for', 'traders, teams, creators, agents'), ('sign', 'sign it', 'a card for your signed nda'),
       ('ring', 'the ring, live', 'every ring transaction, as it happens'), ('ask', 'lookup', 'what any wallet gives away'), ('kit', 'the kit', 'an MCP server for the agent you run'),
       ('safe', 'security', 'what it protects, and what it doesn\'t'), ('live', 'what\'s live', 'built, and what comes next'), ('terms', 'glossary', 'every word on this page, defined'), ('faq', 'questions', 'the short answers')]
RAIL = ''.join(f'<a href="#{i}"><i></i><span><b>{n + 1:02d}</b>{t}</span></a>' for n, (i, t, d) in enumerate(TOC))
TOCH = ''.join(f'<li><a href="#{i}"><b>{n + 1:02d}</b><span>{t}</span></a></li>' for n, (i, t, d) in enumerate(TOC))

# ------------------------------------------------------------------ home
MQ_ITEMS = ['your balance', 'every amount', 'what you hold', 'who you paid how much', 'your runway', 'when you move', 'what you earned', 'your whole history']
MQ = ''.join(f'<span>{a} <b></b></span>' for a in MQ_ITEMS)
BIGMQ = ''.join(f'<span>{a}</span><b></b>' for a in ['your balance', 'every amount', 'who you paid', 'under nda']) * 3

HOME = f'''
<main>
<div class="hero-pin" id="heroPin">
<section class="hero" id="top">
  <canvas id="scene" aria-hidden="true"></canvas><div class="poster"></div><div class="fade" aria-hidden="true"></div>
  <div class="copy"><div class="wrap">
    <h1 class="split">non-disclosure agents.</h1>
    <p class="sub rv d1">onchain privacy, run by your own agent.</p>
    <p class="lead rv d1">your agent keeps your balance, your amounts and your coins sealed on Solana Privacy Rings. it signs for itself, and it never tells.</p>
    <div class="cta rv d2"><a class="btn btn-k" href="/console">hire your agent <span class="ar">→</span></a><a class="btn btn-o" href="#nda">read the agreement</a></div>
    <div class="chips rv d3"><span class="chip lv hide" id="hLive"></span><span class="chip"><i></i>built on helius privacy rings</span></div>
  </div></div>
  <div class="scroll">scroll</div>
</section>
</div>

<nav class="rail" id="rail" aria-label="sections">{RAIL}</nav>

<section class="toc2" id="contents">
  <div class="wrap">
    <div class="tch">{eb('nda', 'contents')}</div>
    <ol class="tcl stag">{TOCH}</ol>
  </div>
</section>

<section class="band b-paper" id="leak">
  <div class="wrap">
    <div class="head"><div>{eb('01', 'the problem')}<h2 class="split">your wallet is a public document.</h2></div></div>
    <div class="prob" id="prob">
      <div class="sheet2 pub rv"><div class="t"><span>what solana prints</span><b>public record</b></div>
        <div class="ln"><span>from</span><b>your wallet</b></div><div class="ln"><span>to</span><b>who you paid</b></div><div class="ln"><span>coin</span><b>which coin</b></div><div class="ln"><span>amount</span><b>the exact amount</b></div><div class="ln"><span>your balance after</span><b>all of it</b></div><div class="ln"><span>your history</span><b>every payment, forever</b></div>
        <div class="scan"></div><div class="stamp">PUBLIC</div></div>
      <div class="sheet2 sealed rv d1"><div class="t"><span>what your agent prints</span><b>under nda</b></div>
        <div class="ln"><span>from</span><b>your agent's wallet</b></div><div class="ln"><span>to</span><b>who it paid</b></div><div class="ln"><span>coin</span><b class="x">which coin</b></div><div class="ln"><span>amount</span><b class="x">the exact amount</b></div><div class="ln"><span>its balance after</span><b class="x">all of it</b></div><div class="ln"><span>its history inside</span><b class="x">every payment</b></div>
        <div class="stamp">NDA</div></div>
    </div>
    <div class="leaks stag">
      <div><span class="ic">{ICON['bal']}</span><b>your balance</b></div>
      <div><span class="ic">{ICON['pay']}</span><b>every amount</b></div>
      <div><span class="ic">{ICON['coin']}</span><b>what you hold</b></div>
      <div><span class="ic">{ICON['clock']}</span><b>your habits</b></div>
    </div>
  </div>
</section>

<section class="band" id="how">
  <div class="wrap">
    <div class="head"><div>{eb('02', 'how it works')}<h2 class="split">five moves. the chain sees less with each one.</h2></div></div>
    <div class="how">
      <div class="stick">
        <div class="howag"><div class="float"><div class="ag" id="howAg"></div></div><div class="agshadow"></div></div>
        <div class="chain" id="chainCard"><div class="ch"><span>what the chain sees</span><span id="chainT">move 1</span></div><div id="chainRows"></div></div>
      </div>
      <div class="hsteps" id="hsteps">
        <div class="hstep" data-mood="hi" data-rows='[["anything on chain","nothing yet","off"]]'><span class="hn2">01</span><h3>hire it.</h3><p>a key made for it, in your browser. no sign-up.</p><code>new agent</code></div>
        <div class="hstep" data-mood="ok" data-rows='[["its wallet","visible","pub"],["its private address","published","pub"],["a balance","none shown","hid"]]'><span class="hn2">02</span><h3>fund it, register it.</h3><p>a little SOL for fees, then one public transaction.</p><code>nda_register</code></div>
        <div class="hstep" data-mood="think" data-rows='[["its wallet","visible","pub"],["the amount going in","visible","pub"],["its balance after","sealed","hid"]]'><span class="hn2">03</span><h3>shield.</h3><p>SOL goes into the ring. after that, it's ciphertext.</p><code>nda_shield</code></div>
        <div class="hstep" data-mood="ok" data-rows='[["both wallets","visible","pub"],["which coin","sealed","hid"],["how much","sealed","hid"]]'><span class="hn2">04</span><h3>pay privately.</h3><p>a proof instead of an amount. the chain sees two wallets.</p><code>nda_pay</code></div>
        <div class="hstep" data-mood="hi" data-rows='[["where it goes","visible","pub"],["each piece","visible","pub"],["what stays inside","sealed","hid"]]'><span class="hn2">05</span><h3>take it out, in pieces.</h3><p>random pieces at random times, so nothing lines up.</p><code>nda_withdraw</code></div>
      </div>
    </div>
  </div>
</section>

<section class="band b-mist" id="nda">
  <div class="wrap">
    <div class="head"><div>{eb('03', 'the agreement')}<h2 class="split">your agent signs an nda before it touches a lamport.</h2></div></div>
    <div class="nda">
      <div class="side"><div class="float"><div class="ag" id="ndaAg"></div></div><div class="agshadow"></div></div>
      <article class="paper rv" id="paper">
        <div class="doct"><h3>non-disclosure agreement</h3><span>you × your agent</span></div>
        <div class="clause redact"><span class="n">§1</span><div><h4>the parties</h4><p><b>you</b> and <b>your agent</b>. nobody else: not nda, not helius, not the chain.</p></div></div>
        <div class="clause redact"><span class="n">§2</span><div><h4>confidential information <span class="tagp hid">sealed</span></h4><p>only your agent's keys can read these.</p>
          <ul><li><em>your private balance</em>{kk('the number')}</li><li><em>which coin it moves</em>{kk('the coin')}</li><li><em>how much it pays</em>{kk('the amount')}</li><li><em>what it holds inside</em>{kk('everything')}</li><li><em>its history inside the ring</em>{kk('every payment')}</li></ul></div></div>
        <div class="clause"><span class="n">§3</span><div><h4>not covered <span class="tagp pub">public</span></h4><p>the ring hides <b>what</b> and <b>how much</b>, not <b>who</b>.</p>
          <ul><li><em>your agent's wallet</em><span class="tagp pub">visible</span></li><li><em>the wallets it pays</em><span class="tagp pub">visible</span></li><li><em>money going into the ring, and how much</em><span class="tagp pub">visible</span></li><li><em>money coming out, and how much</em><span class="tagp pub">visible</span></li><li><em>that a payment happened</em><span class="tagp pub">visible</span></li></ul></div></div>
        <div class="clause"><span class="n">§4</span><div><h4>the agent's duties</h4><p>it signs for itself, checks <b>your rules</b> before every proof, and <b>drips</b> withdrawals out in random pieces.</p></div></div>
        <div class="clause"><span class="n">§5</span><div><h4>disclosure</h4><p>only to its own keys, and to whoever you give a viewing key. nothing to nda: no accounts, no servers with keys.</p></div></div>
        <div class="clause"><span class="n">§6</span><div><h4>term</h4><p>until you forget the agent. privacy rings are in beta: start small.</p></div></div>
        <div class="sigs2 rv" id="sigs2"><div><div class="sl">{SIG_AGENT}</div><small>your agent</small></div><div><a class="sl" href="#sign"><span>sign here →</span></a><small>you</small></div></div>
        <div class="stampx" aria-hidden="true">EXECUTED</div>
      </article>
    </div>
  </div>
</section>

<section class="band" id="hood">
  <div class="wrap">
    <div class="head"><div>{eb('04', 'under the hood')}<h2 class="split">what happens when your agent pays.</h2></div></div>
    <div class="hood rv">{HOOD_W}{HOOD_N}</div>
    <div class="hoodk stag">
      <div><b>1 · the intent</b><p>rules are checked first.</p></div>
      <div><b>2 · the proof</b><p>encrypted inputs, an attested prover.</p></div>
      <div><b>3 · one transaction</b><p>signed by your agent. no amount in it.</p></div>
      <div><b>4 · the read</b><p>only its keys turn notes into numbers.</p></div>
    </div>
  </div>
</section>

<section class="band b-paper" id="shell">
  <div class="wrap">
    <div class="head"><div>{eb('05', 'the shell')}<h2 class="split redact">ask your agent anything. except <span class="kk">the numbers</span>.</h2></div></div>
    <div class="shellw">
      <div class="rv"><div class="term" id="term"><div class="bar"><i></i><i></i><i></i><span>nda ~ shell</span></div><div class="out" id="tOut" aria-live="polite"></div><form id="tForm" autocomplete="off"><label for="tIn">nda ~ $</label><input id="tIn" spellcheck="false" autocapitalize="off" enterkeyhint="send" aria-label="type a command"></form></div>
        <div class="hints" id="tHints"><button type="button" data-cmd="help">help</button><button type="button" data-cmd="ring">ring</button><button type="button" data-cmd="private">private</button><button type="button" data-cmd="public">public</button><button type="button" data-cmd="slot">slot</button><button type="button" data-cmd="clauses">clauses</button><button type="button" data-cmd="check 0.08">check 0.08</button><button type="button" data-cmd="lookup ">lookup &lt;wallet&gt;</button></div></div>
      <div class="knows stag">
        <div class="kcard dark"><h4><span class="ag" id="shAg"></span>what your agent knows</h4><div class="kr"><span>your private balance</span><b>its keys read it</b></div><div class="kr"><span>what it paid, and to whom</span><b>its keys read it</b></div><div class="kr"><span>your rules</span><b>kept in your tab</b></div><div class="kr"><span>its own key</span><b>never leaves</b></div></div>
        <div class="kcard"><h4>what nda knows</h4><div class="kr"><span>your keys</span><b>nothing</b></div><div class="kr"><span>your balance</span><b>nothing</b></div><div class="kr"><span>your amounts</span><b>nothing</b></div><div class="kr"><span>your email</span><b>there are no accounts</b></div><div class="kr"><span>your wallet</span><b>only to fund the agent</b></div></div>
      </div>
    </div>
  </div>
</section>

<section class="band b-cloud" id="ops">
  <div class="wrap">
    <div class="head"><div>{eb('06', 'opsec')}<h2 class="split">the edges are public. your agent blurs them.</h2></div></div>
    <div class="ops">
      <div class="opc rv" id="opA"><h3>by hand <span class="tagp pub">linkable</span></h3>{tl_naive()}<div class="verdict2 bad">in and out match. anyone can link them.</div></div>
      <div class="opc rv d1" id="opB"><h3>your agent <span class="tagp ok">blurred</span></h3>{tl_agent()}<div class="verdict2 good" id="opV">no single exit matches the entry.</div></div>
    </div>
    <div class="dplan rv" id="drip">
      <div class="dl"><h3>plan a drip</h3></div>
      <div class="dr">
        <div class="dctl"><label class="inp"><input id="dAmt" inputmode="decimal" placeholder="amount" aria-label="amount in SOL"><em>SOL</em></label>
          <label class="rg"><span>pieces <b id="dNv">5</b></span><input type="range" id="dN" min="2" max="12" value="5"></label>
          <label class="rg"><span>over <b id="dHv">6 h</b></span><input type="range" id="dH" min="1" max="48" value="6"></label>
          <button class="btn btn-k" id="dGo" type="button">plan it</button></div>
        <div class="plan" id="dPlan" aria-live="polite"></div>
      </div>
    </div>
  </div>
</section>

<div class="bigmq" aria-hidden="true"><div class="tr" id="bigmq">{BIGMQ}</div></div>

<section class="band b-paper" id="rules">
  <div class="wrap">
    <div class="head"><div>{eb('07', 'rules')}<h2 class="split">a key can spend everything. a rule says no first.</h2></div></div>
    <div class="rules">
      <div class="panel rv"><h3>your agent's rules</h3>
        <div class="field"><label for="rMax">most per payment</label><div class="inp"><input id="rMax" inputmode="decimal" value="0.05"><em>SOL</em></div></div>
        <div class="field"><label for="rDay">most per day</label><div class="inp"><input id="rDay" inputmode="decimal" value="0.20"><em>SOL</em></div></div>
        <div class="sw"><span>only pay wallets on its list</span><button id="rAllow" type="button" aria-pressed="true" aria-label="only pay wallets on its list"></button></div>
        <p class="rsum" id="rSum"></p>
      </div>
      <div class="tryit rv d1">
        <h3>try a payment against them</h3>
        <div class="trow"><div class="inp"><input id="tAmt" inputmode="decimal" placeholder="amount" aria-label="amount in SOL"><em>SOL</em></div>
          <div class="seg" id="tTo" role="group" aria-label="who it pays"><button type="button" class="on" data-to="list">a wallet on its list</button><button type="button" data-to="new">a new wallet</button></div>
          <button class="btn btn-k" id="tGo" type="button">check</button></div>
        <div class="verdict" id="verdict" aria-live="polite"></div>
        <div class="meter"><div class="bar2"><i id="rBar"></i></div><div class="lbl"><span>approved so far today</span><span id="rSpent">0 / 0.2 SOL</span></div></div>
        <div class="tlog" id="tlog"></div>
      </div>
    </div>
  </div>
</section>

<section class="band" id="uses">
  <div class="wrap">
    <div class="head"><div>{eb('08', 'who it\'s for')}<h2 class="split">anyone whose numbers are their business.</h2></div></div>
    <div class="uses stag">
      <div><span class="ui"><div class="ag"></div></span><h3>traders</h3><p>move size without showing it.</p></div>
      <div><span class="ui"><div class="ag"></div></span><h3>teams and DAOs</h3><p>payroll that isn't public.</p></div>
      <div><span class="ui"><div class="ag"></div></span><h3>creators</h3><p>income nobody can tally.</p></div>
      <div><span class="ui"><div class="ag"></div></span><h3>AI agents</h3><p>a budget other agents can't read.</p></div>
    </div>
  </div>
</section>

<section class="band b-mist" id="sign">
  <div class="wrap">
    <div class="head"><div>{eb('09', 'sign it')}<h2 class="split">sign the nda. post the receipt.</h2></div></div>
    <div class="sign">
      <div class="pad rv"><canvas id="sgPad" width="1000" height="400" aria-label="draw your signature here"></canvas><span class="ph" id="sgPh">sign here</span>
        <div class="row"><label class="inp"><input id="sgName" maxlength="22" placeholder="your name or handle" spellcheck="false" aria-label="your name or handle"></label><button class="btn btn-o btn-s" id="sgClear" type="button">clear</button></div>
        <div class="row"><button class="btn btn-k btn-s" id="sgDl" type="button">download the card</button><a class="btn btn-o btn-s" id="sgX" href="#" target="_blank" rel="noopener">post on X</a></div></div>
      <div class="cardv rv d1"><canvas id="sgCard" width="1200" height="675" aria-label="your signed nda card"></canvas></div>
    </div>
  </div>
</section>

<section class="band b-paper" id="ring">
  <div class="wrap">
    <div class="head"><div>{eb('10', 'the ring, live')}<h2 class="split">read straight from solana.</h2></div></div>
    <div class="live stag"><div><small>last hour</small><b id="lH">—</b><em>ring transactions</em></div><div><small>last 24 hours</small><b id="lD">—</b><em id="lDs">ring transactions</em></div><div><small>busiest hour today</small><b id="dsB">—</b><em id="dsBw">ring transactions</em></div><div><small>an average hour</small><b id="dsA">—</b><em id="dsR">ring transactions</em></div></div>
    <div class="ringviz">
      <div class="clock rv"><canvas id="clk" width="640" height="640" aria-label="every ring transaction in the last hour, by minute"></canvas><div class="clk-c"><b id="clkN">—</b><span>in the last hour</span></div></div>
      <div class="chart rv d1"><div class="hd"><span>ring transactions, hour by hour</span><span>24h → now</span></div><div class="bars" id="ch"></div></div>
    </div>
    <div class="sigwrap"><div class="sighd"><span>latest ring transactions</span><span>open one</span></div><div class="sigs" id="sigs"></div></div>
    <div class="insp hide" id="insp"></div>
    <p class="prog-l"><a id="progL" href="#" target="_blank" rel="noopener">every number here is read from the privacy rings program on solana ↗</a></p>
  </div>
</section>

<section class="band b-cloud" id="ask">
  <div class="wrap">
    <div class="head"><div>{eb('11', 'lookup')}<h2 class="split">paste a wallet. see what it gives away.</h2></div></div>
    <div class="ask rv"><label class="inp"><input id="aIn" placeholder="a solana wallet address" autocomplete="off" spellcheck="false" aria-label="a solana wallet address"></label><button class="btn btn-k" id="aGo" type="button">look it up</button></div>
    <div class="askmsg" id="aMsg"></div>
    <div id="aOut"></div>
  </div>
</section>

<section class="band b-paper" id="kit">
  <div class="wrap">
    <div class="head"><div>{eb('12', 'the kit')}<h2 class="split">already run an agent? give it an nda.</h2></div></div>
    <div class="kit">
      <div class="code rv"><div class="cbar"><span class="fn" id="kFn">mcp.json</span><div class="tabs" id="kTabs"><button class="on" data-t="mcp" type="button">mcp</button><button data-t="node" type="button">node</button></div></div>
        <pre id="kCode"></pre>
        <div class="foot"><a class="btn btn-w btn-s" href="/nda-kit.zip" download>download the kit <span class="ar">↓</span></a><a class="btn btn-o btn-s" href="/docs">read the docs</a><button class="btn btn-o btn-s" id="kCopy" type="button">copy</button></div></div>
      <div class="tools stag">
        <div class="tool"><b>nda_whoami</b><p>who it is, and its rules.</p></div>
        <div class="tool"><b>nda_balance</b><p>its private balance.</p></div>
        <div class="tool"><b>nda_register</b><p>once, in public.</p></div>
        <div class="tool"><b>nda_shield</b><p>SOL into the ring.</p></div>
        <div class="tool"><b>nda_pay</b><p>a private payment.</p></div>
        <div class="tool"><b>nda_withdraw</b><p>out, to any wallet.</p></div>
        <div class="tool"><b>nda_plan_withdrawal</b><p>a drip, planned.</p></div>
      </div>
    </div>
  </div>
</section>

<section class="band" id="safe">
  <div class="wrap">
    <div class="head"><div>{eb('13', 'security')}<h2 class="split">what it protects. what it doesn't.</h2></div></div>
    <div class="safe">
      <div class="sv rv"><h3><span class="tagp hid">protects</span></h3>
        <div class="sr"><span>your balance</span><b>sealed in the ring</b></div><div class="sr"><span>every amount you pay</span><b>a proof, not a number</b></div><div class="sr"><span>which coin moves</span><b>sealed</b></div><div class="sr"><span>your history inside</span><b>only its keys read it</b></div><div class="sr"><span>your keys, from nda</span><b>no server holds them</b></div></div>
      <div class="sv rv d1"><h3><span class="tagp pub">doesn't protect</span></h3>
        <div class="sr"><span>who pays whom</span><b>wallets stay visible</b></div><div class="sr"><span>money in and out</span><b>public, with the amount</b></div><div class="sr"><span>a leaked agent key</span><b>it can spend everything</b></div><div class="sr"><span>a compromised browser</span><b>use the kit instead</b></div><div class="sr"><span>timing, by hand</span><b>that's what the drip is for</b></div></div>
    </div>
  </div>
</section>

<section class="band" id="live">
  <div class="wrap">
    <div class="head"><div>{eb('14', 'what\'s live')}<h2 class="split">built today. next when it's real.</h2></div></div>
    <div class="road stag">
      <div class="rc now"><span class="tagp ok">live</span><h3>the console</h3><p>hire, fund, register, shield, pay, withdraw, drip.</p></div>
      <div class="rc now"><span class="tagp ok">live</span><h3>the kit</h3><p>a node module and an MCP server, seven tools.</p></div>
      <div class="rc now"><span class="tagp ok">live</span><h3>rules and the drip</h3><p>caps, an allow list, withdrawals in pieces.</p></div>
      <div class="rc now"><span class="tagp ok">live</span><h3>the ring reader</h3><p>live counts, any transaction, any wallet.</p></div>
      <div class="rc"><span class="tagp off">next</span><h3>anonymous rings</h3><p>hide who paid whom too, as soon as the ring can.</p></div>
      <div class="rc"><span class="tagp off">next</span><h3>tokens in the console</h3><p>the SDK takes tokens; the console only does SOL today.</p></div>
      <div class="rc"><span class="tagp off">next</span><h3>drips without a tab</h3><p>a keeper you run yourself, so the drip keeps going.</p></div>
      <div class="rc"><span class="tagp off">next</span><h3>a mainnet test log</h3><p>every console move, run end to end, published.</p></div>
    </div>
  </div>
</section>

<section class="band" id="terms">
  <div class="wrap">
    <div class="head"><div>{eb('15', 'glossary')}<h2 class="split">every word on this page, defined.</h2></div></div>
    <dl class="terms stag">
      <div><dt>privacy ring</dt><dd>a shielded pool on solana. balances are encrypted notes.</dd></div>
      <div><dt>your agent</dt><dd>a key made for it. it signs for itself.</dd></div>
      <div><dt>private address</dt><dd>where others pay your agent privately.</dd></div>
      <div><dt>shield</dt><dd>SOL into the ring. the amount in is public.</dd></div>
      <div><dt>private payment</dt><dd>a proof instead of an amount.</dd></div>
      <div><dt>withdraw</dt><dd>SOL out of the ring. the amount out is public.</dd></div>
      <div><dt>drip</dt><dd>a withdrawal in random pieces, at random times.</dd></div>
      <div><dt>rules</dt><dd>caps and an allow list, checked before every proof.</dd></div>
      <div><dt>prover</dt><dd>makes the proofs in an attested enclave.</dd></div>
      <div><dt>indexer</dt><dd>serves the ring's encrypted state.</dd></div>
      <div><dt>viewing key</dt><dd>reads a balance, can't spend it.</dd></div>
      <div><dt>under nda</dt><dd>anything only your agent's keys can read.</dd></div>
    </dl>
  </div>
</section>

<section class="band b-mist" id="faq">
  <div class="wrap">
    <div class="faq"><div>{eb('16', 'questions')}<h2 class="split">the short answers.</h2></div>
      <div class="qa">
        <details><summary>what is nda?</summary><div class="ans"><p>non-disclosure agents. you hire an agent, which is a key made for it, and nda turns that key into a private address on solana privacy rings. the agent holds your private balance, pays for you and takes money out when you say, signing everything itself.</p></div></details>
        <details><summary>what does it hide, exactly?</summary><div class="ans"><p>inside the ring: the balance, which coin moves and how much each payment is. only the agent's keys, or a viewing key you share, turn those back into numbers.</p></div></details>
        <details><summary>what stays public?</summary><div class="ans"><p>the agent's wallet, which wallets it pays, and money going in and out of the ring, with the amount. that's why the agent can drip withdrawals out in random pieces. anonymous rings, which also hide who paid whom, aren't live yet.</p></div></details>
        <details><summary>who holds the keys?</summary><div class="ans"><p>you do. in the console, the agent's key lives in your browser tab; with the kit, on your machine. nda has no server that holds a key and no accounts. the ring's prover gets proof inputs encrypted, and only after it proves it runs in an attested enclave.</p></div></details>
        <details><summary>is it made by helius?</summary><div class="ans"><p>no. it's built on helius's public privacy rings SDK and endpoints. helius doesn't run it.</p></div></details>
        <details><summary>what does it cost?</summary><div class="ans"><p>solana network fees on every transaction, and a little rent the first time an agent registers. nda adds nothing on top.</p></div></details>
        <details><summary>is it safe to use?</summary><div class="ans"><p>privacy rings are in beta. give the agent a key made for it, keep amounts small and set rules. export the key before you fund it much: a forgotten browser tab is a forgotten agent.</p></div></details>
        <details><summary>do I need the console?</summary><div class="ans"><p>no. the console is the quickest way to hire an agent in a browser. the kit does the same on your own machine, as a node module or an MCP server for the agent you already run.</p></div></details>
        <details><summary>what if I close the tab?</summary><div class="ans"><p>the agent's key stays in that browser until you forget it, and its private balance stays in the ring. a drip that's running waits until you open the console again. export the key to move the agent anywhere.</p></div></details>
        <details><summary>which wallets can fund it?</summary><div class="ans"><p>any solana wallet that speaks Wallet Standard: phantom, solflare, backpack and others. your wallet only funds the agent; the agent signs everything after that itself.</p></div></details>
        <details><summary>is there a coin?</summary><div class="ans"><p>if nda ever has a coin, its address appears on this site and in the pinned post at the same moment. anyone posting one before that isn't us.</p></div></details>
      </div></div>
  </div>
</section>

<section class="band b-paper close" id="end">
  <div class="wrap">
    <div class="agrow" id="agrow"><div class="ag"></div><div class="ag"></div><div class="ag big"></div><div class="ag"></div><div class="ag"></div></div>
    <h2 class="split redact">your <span class="kk">numbers</span> are nobody's business.</h2>
    
    <div class="cta rv d2"><a class="btn btn-k" href="/console">hire your agent <span class="ar">→</span></a><a class="btn btn-o" href="/nda-kit.zip" download>download the kit</a></div>
    <div class="once hide" id="once"></div>
  </div>
</section>
</main>
'''
page('home', '/', 'nda', DESC, HOME, 'home')

# ------------------------------------------------------------------ console
CONSOLE = f'''
<main>
<section class="phead"><div class="wrap">
  {eb('nda', 'hire your agent')}
  <h1 class="split">hire an agent. it never tells.</h1>
  <p class="lead rv d1">make an agent here, or bring its key. it gets a private address on solana privacy rings, you fund it, and it works under your rules. its key lives in this tab.</p>
</div></section>
<section><div class="wrap con">
  <div>
    <div class="sys" id="sys"><span id="sRpc" class="wait"><i></i>solana rpc</span><span id="sKey" class="wait"><i></i>helius key</span><span id="sPv" class="wait"><i></i>prover attestation</span><span id="sSdk" class="wait"><i></i>privacy rings SDK</span></div>
    <div class="stepc" id="c1"><span class="n">1</span><div><b>an agent</b><p id="c1p">make a new key for it, or bring one.</p></div><div class="bt"><button class="btn btn-k btn-s" id="bNew" type="button">new agent</button><button class="btn btn-o btn-s" id="bImp" type="button">import</button></div></div>
    <div class="stepc" id="c2"><span class="n">2</span><div><b>its private address</b><p id="c2p">derived from its key, right here.</p></div></div>
    <div class="stepc" id="c3"><span class="n">3</span><div><b>fund it</b><p id="c3p">it pays its own fees. send it a little SOL.</p></div><button class="btn btn-o btn-s" id="bFund" type="button">fund 0.02</button></div>
    <div class="stepc" id="c4"><span class="n">4</span><div><b>register</b><p id="c4p">one public transaction, so others can pay it privately.</p></div><button class="btn btn-o btn-s" id="bReg" type="button">register</button></div>
    <div class="log" id="keyPanel"><h3>its key</h3><p class="lead" style="font-size:14px">it lives in this browser only. export it to run the same agent with the kit or the MCP server.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn btn-o btn-s" id="bExp" type="button">show key</button><button class="btn btn-o btn-s" id="bMcp" type="button">copy MCP config</button><button class="btn btn-o btn-s" id="bForget" type="button">forget agent</button></div><div class="keybox hide" id="keyBox"></div></div>
  </div>
  <div>
    <div class="agentcard"><div class="ag" id="conAgent"></div>
      <div><small>private balance</small><div class="bal" id="pBal"><span class="kb"></span></div><div class="row"><button class="btn btn-o btn-s" id="bSync" type="button">sync</button><button class="btn btn-o btn-s" id="bRead" type="button">read with its key</button></div><p class="msg" id="pMsg">public SOL: <b id="pubSol">—</b></p></div></div>
    <div class="acts"><div class="tabs" id="aTabs"><button class="on" data-a="shield" type="button">shield</button><button data-a="pay" type="button">pay</button><button data-a="withdraw" type="button">withdraw</button><button data-a="rules" type="button">rules</button></div>
      <div class="body">
        <p class="say" id="aSay"></p>
        <div id="formMove">
          <div class="field" id="fToW"><label for="fTo">to</label><div class="inp"><input id="fTo" placeholder="a solana wallet" autocomplete="off" spellcheck="false"></div></div>
          <div class="field"><label for="fAmt">amount</label><div class="inp"><input id="fAmt" inputmode="decimal" placeholder="0.01"><em>SOL</em></div></div>
          <div id="dripW" class="hide"><label class="dripck"><input type="checkbox" id="fDrip"> drip it out in random pieces, while this tab is open</label>
            <div class="dripc hide" id="dripC"><label class="rg"><span>pieces <b id="fNv">5</b></span><input type="range" id="fN" min="2" max="12" value="5"></label><label class="rg"><span>over <b id="fHv">6 h</b></span><input type="range" id="fH" min="1" max="48" value="6"></label></div></div>
          <div class="sum" id="fSum"></div>
          <button class="btn btn-k" id="fGo" type="button" style="width:100%">shield</button>
        </div>
        <div id="formRules" class="hide">
          <div class="field"><label for="cMax">most per payment</label><div class="inp"><input id="cMax" inputmode="decimal" value="0.05"><em>SOL</em></div></div>
          <div class="field"><label for="cDay">most per day</label><div class="inp"><input id="cDay" inputmode="decimal" value="0.2"><em>SOL</em></div></div>
          <div class="field"><label for="cAllow">only these wallets (one per line, empty = anyone)</label><div class="inp" style="height:auto;padding:10px 14px"><textarea id="cAllow" rows="3" style="width:100%;background:none;border:0;outline:0;resize:vertical;font:500 13px/1.5 JB"></textarea></div></div>
          <p class="msg" id="cMsg">checked before anything is proved, like the kit.</p>
        </div>
        <p class="msg" id="fMsg"></p>
        <div class="queue hide" id="queue"></div>
      </div></div>
    <div class="log"><h3>what it did</h3><div id="log"><div class="l"><span>nothing yet</span></div></div></div>
  </div>
</div></section>
</main>
'''
page('console', '/console', 'nda · hire your agent', 'hire an agent with a private wallet on Solana Privacy Rings: its key lives in this tab, it signs everything itself, and it works under your rules.', CONSOLE, 'console')


# ------------------------------------------------------------------ docs
def pre(code):
    return f'<pre><button type="button" data-copy>copy</button><code>{html.escape(code)}</code></pre>'


MCPJ = '''{
  "mcpServers": {
    "nda": {
      "command": "node",
      "args": ["/absolute/path/to/nda-kit/mcp.mjs"],
      "env": {
        "NDA_AGENT_KEY": "the agent's key",
        "HELIUS_API_KEY": "your helius key",
        "NDA_MAX_PER_PAY": "0.05",
        "NDA_DAILY_CAP": "0.5"
      }
    }
  }
}'''
NODE = '''import { createAgent, planDrip } from './nda.mjs';

const agent = await createAgent({
  seed: process.env.NDA_AGENT_KEY,
  heliusApiKey: process.env.HELIUS_API_KEY,
  rules: { maxPerPaySol: '0.05', dailySol: '0.5', allow: [DATA_AGENT] },
});

console.log(agent.address, agent.privateAddress);
await agent.register();                         // public, once
await agent.shield({ sol: '0.2' });             // public in, private from here on
await agent.pay({ to: DATA_AGENT, sol: '0.01' }); // hidden: the coin and the amount
await agent.withdraw({ to: OWNER, sol: '0.05' }); // public out
console.log(await agent.sync());                // [{ mint, amount }], only its keys read it

// out in pieces: random amounts at random times, sent one by one
for (const p of planDrip({ sol: '0.1', pieces: 5, hours: 6 })) {
  await new Promise(r => setTimeout(r, p.atMs - Date.now()));
  await agent.withdraw({ to: OWNER, sol: p.sol });
}'''
DOCS = f'''
<main>
<section class="phead"><div class="wrap">
  {eb('nda', 'docs')}
  <h1 class="split">give your agent an nda.</h1>
  <p class="lead rv d1">the kit is two files: a node module and an MCP server, on helius's privacy rings SDK. everything here runs on your machine.</p>
  <div class="cta" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:26px"><a class="btn btn-k" href="/nda-kit.zip" download>download the kit <span class="ar">↓</span></a><a class="btn btn-o" href="/kit/nda.mjs" target="_blank">read nda.mjs</a><a class="btn btn-o" href="/kit/mcp.mjs" target="_blank">read mcp.mjs</a></div>
</div></section>
<section><div class="wrap docs">
  <nav class="toc" id="toc"><a href="#how">how it works</a><a href="#install">install</a><a href="#keys">keys</a><a href="#mcp">MCP</a><a href="#tools">tools</a><a href="#node">node</a><a href="#rules">rules</a><a href="#drip">drip</a><a href="#seen">what's public</a><a href="#console">the console</a><a href="#limits">limits</a></nav>
  <article class="doc">
    <h2 id="how">how it works</h2>
    <p>solana privacy rings is a shielded pool on solana, by helius. inside it, balances are encrypted notes and transfers carry zero-knowledge proofs instead of amounts. the default ring hides the coin and the amount; wallets stay visible.</p>
    <p>nda takes the agent's own ed25519 key and derives its private keys from it, the same way a wallet app does from a signature, so the same key always lands on the same private address. the agent pays its own fees with that key, and every private payment is checked against your rules before the SDK proves it.</p>
    <h2 id="install">install</h2>
    <p>node 24 or newer. unzip the kit, then:</p>{pre('cd nda-kit\nnpm install')}
    <h2 id="keys">keys</h2>
    <table><tr><th>variable</th><th>what it is</th></tr>
      <tr><td><b>NDA_AGENT_KEY</b></td><td>the agent's key: a 32-byte seed or a 64-byte secret key, as base58, hex or a solana CLI JSON array. make one for the agent; don't reuse your main wallet.</td></tr>
      <tr><td><b>HELIUS_API_KEY</b></td><td>from dashboard.helius.dev. helius serves the solana RPC, and the ring's indexer and prover; the SDK routes both from the keyed RPC URL by itself.</td></tr>
      <tr><td><b>NDA_RPC_URL</b> <b>NDA_INDEXER_URL</b> <b>NDA_PROVER_URL</b></td><td>optional overrides for other endpoints on the same network.</td></tr></table>
    <h2 id="mcp">MCP</h2>
    <p>add this to your MCP host's config (claude desktop, claude code, cursor and others), with the absolute path to <code>mcp.mjs</code>:</p>{pre(MCPJ)}
    <h2 id="tools">tools</h2>
    <table><tr><th>tool</th><th>what it does</th><th>public</th></tr>
      <tr><td><b>nda_whoami</b></td><td>its wallet, its private address, whether it's registered, its public SOL and its rules.</td><td>reads only</td></tr>
      <tr><td><b>nda_balance</b></td><td>syncs with the ring and returns its private balance per mint, in base units.</td><td>reads only</td></tr>
      <tr><td><b>nda_register</b></td><td>publishes its private address once, so others can pay it privately.</td><td>yes</td></tr>
      <tr><td><b>nda_shield</b> <code>sol</code></td><td>moves SOL from its public wallet into its private balance.</td><td>the amount in</td></tr>
      <tr><td><b>nda_pay</b> <code>to</code> <code>sol</code></td><td>a private payment to a registered wallet.</td><td>both wallets</td></tr>
      <tr><td><b>nda_withdraw</b> <code>to</code> <code>sol</code></td><td>private back to any public wallet.</td><td>the amount out</td></tr>
      <tr><td><b>nda_plan_withdrawal</b> <code>sol</code> <code>pieces</code> <code>hours</code></td><td>splits a withdrawal into random pieces at random times. it sends nothing; the agent calls <code>nda_withdraw</code> for each piece at its time.</td><td>nothing</td></tr></table>
    <h2 id="node">node</h2>{pre(NODE)}
    <p><code>shield</code> also takes a token: <code>{{ mint, amount, tokenAccount, token2022 }}</code>, with <code>amount</code> in base units. <code>pay</code>, <code>payMany</code> and <code>withdraw</code> take <code>mint</code> and <code>amount</code> the same way.</p>
    <h2 id="rules">rules</h2>
    <p>every payment and withdrawal is checked twice: up front, before any network call, and again in the SDK's approval hook, which sees the exact intent before anything is proved. a payment that breaks a rule is never signed.</p>
    <table><tr><th>rule</th><th>env</th><th>node</th></tr>
      <tr><td>most per payment</td><td><b>NDA_MAX_PER_PAY</b></td><td><code>maxPerPaySol</code></td></tr>
      <tr><td>most per UTC day</td><td><b>NDA_DAILY_CAP</b></td><td><code>dailySol</code></td></tr>
      <tr><td>only these wallets</td><td><b>NDA_ALLOW</b> (comma-separated)</td><td><code>allow</code></td></tr></table>
    <div class="callout"><p>the daily cap is kept in the process's memory. a restarted server starts the day at zero, so pair it with a per-payment cap.</p></div>
    <h2 id="drip">drip</h2>
    <p>what goes into the ring and what comes out are both public, with the amount. one amount in and the same amount out is easy to line up. a drip splits a withdrawal into 2 to 12 pieces of random size, at random times across a window you choose, so no single exit matches the entry.</p>
    <p>the console runs a drip while its tab is open: it withdraws each piece at its time and logs it. close the tab and the rest waits; pieces already sent stay sent. with the kit, <code>planDrip()</code> or <code>nda_plan_withdrawal</code> gives the plan, and the agent sends the pieces itself.</p>
    <div class="callout"><p>a drip blurs amounts and timing. it doesn't hide the wallet the pieces go to: withdraw to a wallet that isn't tied to the one you shielded from.</p></div>
    <h2 id="seen">what's public</h2>
    <table><tr><th></th><th>public</th><th>under nda</th></tr>
      <tr><td>register</td><td>the wallet and its private address</td><td>any balance</td></tr>
      <tr><td>shield</td><td>the wallet, the coin and the amount going in</td><td>what it holds afterwards</td></tr>
      <tr><td>pay</td><td>both wallets, and that a payment happened</td><td>the coin and the amount</td></tr>
      <tr><td>withdraw</td><td>the recipient and the amount coming out</td><td>what stays inside</td></tr></table>
    <h2 id="console">the console</h2>
    <p>the <a href="/console">console</a> does the same in a browser tab: it makes or imports an agent key, derives its private address with the real SDK, lets you fund it from your wallet, and then the agent signs its own register, shield, pay and withdraw. the key lives in that browser; export it to move the agent to the kit.</p>
    <h2 id="limits">limits</h2>
    <ul><li>privacy rings are in beta. start small.</li><li>wallets stay public, and so do the edges: amounts going in and out. drip withdrawals out and vary timing.</li><li>the ring's services need a helius API key. this site relays them with its own; your kit uses yours.</li><li>the kit has been tested for keys, derivation, rules, drip plans and its MCP tools. it hasn't sent a mainnet transaction yet.</li><li>nda is not made by helius and is not a helius product.</li></ul>
  </article>
</div></section>
</main>
'''
page('docs', '/docs', 'nda · docs', 'the nda kit: a node module and an MCP server that give any agent a private wallet on Solana Privacy Rings.', DOCS, 'docs')

# ------------------------------------------------------------------ 404
NF = '''
<main><section class="nf"><div>
  <div class="float"><div class="ag" id="nfAg"></div></div><div class="agshadow" style="width:120px"></div>
  <h1 class="split">this page is confidential.</h1>
  <p>or it never existed. your agent won't say.</p>
  <div class="cta"><a class="btn btn-k" href="/">home</a><a class="btn btn-o" href="/console">hire your agent</a></div>
</div></section></main>
'''
page('404', '/404', 'nda · not found', DESC, NF, 'docs')
print('built 4 pages')
