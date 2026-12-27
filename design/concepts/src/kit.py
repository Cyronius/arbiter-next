C = []
def A(slug, title, fonts, css, body, note):
    C.append(dict(slug=slug, title=title, fonts=fonts, css=css, body=body, note=note))
P = dict(
 pawn="M22.5 9a6 6 0 0 1 4 10.5c4 2 5.5 5 5.5 8.5 0 2-1 4-2 5h3v5H12v-5h3c-1-1-2-3-2-5 0-3.5 1.5-6.5 5.5-8.5A6 6 0 0 1 22.5 9z",
 rook="M11 9h5v4h4V9h5v4h4V9h5v9l-4 3v11l4 3v4H11v-4l4-3V21l-4-3z",
 bishop="M22.5 6a3 3 0 0 1 2 5c5 4 8 8 8 13 0 4-2 6-4 8h6v6h-24v-6h6c-2-2-4-4-4-8 0-5 3-9 8-13a3 3 0 0 1 2-5z",
 king="M21 5h3v4h4v3h-4v4c6-3 13 0 13 7 0 5-4 8-6 10v6H14v-6c-2-2-6-5-6-10 0-7 7-10 13-7v-4h-4V9h4z",
 queen="M8 12l6 10 2-14 6.5 13L29 8l2 14 6-10-4 20v7H12v-7z",
 knight="M14 38v-5c0-7 7-9 7-14l-6 4-4-4 8-11 2-4 4 4c7 2 10 9 10 17v13z")
def chess(s, pieces, light, dark, w, b, hi=None):
    q = s/8; d = "".join(f"M{c*q:g} {r*q:g}h{q:g}v{q:g}h-{q:g}z" for r in range(8) for c in range(8) if (r+c) % 2)
    o = f'<svg width="{s}" height="{s}" viewBox="0 0 {s} {s}" aria-hidden="true" style="display:block"><rect width="{s}" height="{s}" fill="{light}"></rect><path d="{d}" fill="{dark}"></path>'
    for c, r in hi or []: o += f'<rect x="{c*q:g}" y="{r*q:g}" width="{q:g}" height="{q:g}" fill="#FF8A4C"></rect>'
    for k, c, r, col in pieces:
        o += f'<path transform="translate({c*q:g} {r*q:g}) scale({q/45:.4f})" d="{P[k]}" fill="{w if col else b}" stroke="{b if col else w}" stroke-width="1.6"></path>'
    return o + "</svg>"
