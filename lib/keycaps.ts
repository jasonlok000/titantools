import a from "../assets/keys/a.png";
import b from "../assets/keys/b.png";
import c from "../assets/keys/c.png";
import d from "../assets/keys/d.png";
import e from "../assets/keys/e.png";
import f from "../assets/keys/f.png";
import g from "../assets/keys/g.png";
import h from "../assets/keys/h.png";
import i from "../assets/keys/i.png";
import j from "../assets/keys/j.png";
import k from "../assets/keys/k.png";
import l from "../assets/keys/l.png";
import m from "../assets/keys/m.png";
import n from "../assets/keys/n.png";
import o from "../assets/keys/o.png";
import p from "../assets/keys/p.png";
import q from "../assets/keys/q.png";
import r from "../assets/keys/r.png";
import s from "../assets/keys/s.png";
import t from "../assets/keys/t.png";
import u from "../assets/keys/u.png";
import v from "../assets/keys/v.png";
import w from "../assets/keys/w.png";
import x from "../assets/keys/x.png";
import y from "../assets/keys/y.png";
import z from "../assets/keys/z.png";
import space from "../assets/keys/space.png";
import enter from "../assets/keys/enter.png";
import backspace from "../assets/keys/backspace.png";
import shift from "../assets/keys/shift.png";
import alt from "../assets/keys/alt.png";
import sym from "../assets/keys/sym.png";
import fn from "../assets/keys/fn.png";
import back from "../assets/keys/back.png";
import square from "../assets/keys/square.png";

const letters = [a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p, q, r, s, t, u, v, w, x, y, z];

/**
 * A picture of each key cap that can hold an action, by key code (RemapRule.KEYS), drawn by tools/keycaps.py: the key as it
 * looks on the phone, for the Hold a key list.
 */
const caps: Record<number, string> = {
  ...Object.fromEntries(letters.map((cap, index) => [29 + index, cap])),
  62: space, 66: enter, 67: backspace, 60: shift, 57: alt, 63: sym, 119: fn, 4: back, 187: square,
};

export const keyCap = (code: number): string | undefined => caps[code];
