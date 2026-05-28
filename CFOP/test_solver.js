// Full A* cross solver test
class BinaryHeap {
    constructor() { this.heap = []; }
    push(node) {
        this.heap.push(node); let idx = this.heap.length - 1;
        while (idx > 0) { let p = (idx - 1) >>> 1; if (this.heap[idx].priority >= this.heap[p].priority) break;[this.heap[idx], this.heap[p]] = [this.heap[p], this.heap[idx]]; idx = p; }
    }
    pop() {
        if (!this.heap.length) return null;
        const top = this.heap[0], last = this.heap.pop();
        if (this.heap.length) { this.heap[0] = last; let i = 0; while (true) { let l = (i << 1) + 1, r = (i << 1) + 2, b = i; if (l < this.heap.length && this.heap[l].priority < this.heap[b].priority) b = l; if (r < this.heap.length && this.heap[r].priority < this.heap[b].priority) b = r; if (b === i) break;[this.heap[i], this.heap[b]] = [this.heap[b], this.heap[i]]; i = b; } }
        return top.item;
    }
    isEmpty() { return !this.heap.length; }
}

const MOVE_COSTS = {
    'U': 1, 'U\'': 1, 'U2': 1.2, 'R': 1, 'R\'': 1, 'R2': 1.2,
    'L': 1.3, 'L\'': 1.3, 'L2': 1.3, 'D': 1.5, 'D\'': 1.5, 'D2': 1.5,
    'F': 2.2, 'F\'': 2.2, 'F2': 2.2, 'B': 4, 'B\'': 4, 'B2': 4
};

const T = {
    'U': { ei: [0, 3, 2, 1], ci: [0, 3, 2, 1], ee: [0, 0, 0, 0], cc: [0, 0, 0, 0] },
    'D': { ei: [8, 11, 10, 9], ci: [4, 7, 6, 5], ee: [0, 0, 0, 0], cc: [0, 0, 0, 0] },
    'R': { ei: [1, 7, 9, 4], ci: [1, 6, 5, 2], ee: [0, 0, 0, 0], cc: [2, 1, 2, 1] },
    'L': { ei: [3, 11, 6, 5], ci: [0, 7, 4, 3], ee: [0, 0, 0, 0], cc: [2, 1, 2, 1] },
    'F': { ei: [2, 5, 8, 4], ci: [3, 4, 5, 2], ee: [1, 1, 1, 1], cc: [1, 2, 1, 2] },
    'B': { ei: [0, 6, 10, 7], ci: [1, 0, 7, 6], ee: [1, 1, 1, 1], cc: [1, 2, 1, 2] },
};

function getInit() { return { ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: Array(12).fill(0), cp: [0, 1, 2, 3, 4, 5, 6, 7], co: Array(8).fill(0) }; }

function rotate(s, face) {
    const ep = [...s.ep], eo = [...s.eo], cp = [...s.cp], co = [...s.co];
    const t = T[face]; if (!t) return s;
    const r = { ep: [...s.ep], eo: [...s.eo], cp: [...s.cp], co: [...s.co] };
    for (let i = 0; i < 4; i++) {
        const to = t.ei[i], from = t.ei[(i + 3) % 4];
        r.ep[to] = ep[from]; r.eo[to] = (eo[from] + t.ee[i]) % 2;
        const ct = t.ci[i], cf = t.ci[(i + 3) % 4];
        r.cp[ct] = cp[cf]; r.co[ct] = (co[cf] + t.cc[i]) % 3;
    }
    return r;
}

function applyMove(s, m) { const f = m[0], n = m.endsWith('2') ? 2 : (m.endsWith("'") ? 3 : 1); let c = s; for (let i = 0; i < n; i++)c = rotate(c, f); return c; }

function heuristic(s, t) {
    let d = 0;[8, 9, 10, 11].forEach(i => { if (s.ep[i] !== t.ep[i] || s.eo[i] !== t.eo[i]) d++; });
    return d * 0.8;
}

function search(start, target) {
    let q = new BinaryHeap(), vis = new Map(), nodes = 0;
    q.push({ item: { s: start, path: [], cost: 0 }, priority: heuristic(start, target) });
    while (!q.isEmpty()) {
        let { s, path, cost } = q.pop();
        if (cost >= 50) continue;
        let k = s.ep.join(',') + ';' + s.eo.join(',');
        const pc = vis.get(k); if (pc !== undefined && pc <= cost) continue; vis.set(k, cost);
        if ([8, 9, 10, 11].every(i => s.ep[i] === target.ep[i] && s.eo[i] === target.eo[i])) return { path, cost };
        if (++nodes > 40000) break;
        const prev = path[path.length - 1];
        for (let m of Object.keys(MOVE_COSTS)) {
            if (prev && prev[0] === m[0]) continue;
            let ns = applyMove(s, m), nc = cost + (MOVE_COSTS[m] || 1);
            if (nc < 50) q.push({ item: { s: ns, path: [...path, m], cost: nc }, priority: nc + heuristic(ns, target) });
        }
    }
    return { path: ["ERROR"], cost: Infinity };
}

// Test: solve R U R' F D L2 (6 move scramble, white cross = x2)
const scramble = ["R", "U", "R'", "F", "D", "L2"];
let st = getInit(); scramble.forEach(m => st = applyMove(st, m));
let tgt = getInit();
// x2 on both
['x', 'x'].forEach(r => { st = applyMove(st, r); tgt = applyMove(tgt, r); });

const res = search(st, tgt);
console.log("Scramble:", scramble.join(' '));
console.log("Solution:", res.path.join(' '));
console.log("Cost:", res.cost);

// Verify
let verify = getInit(); scramble.forEach(m => verify = applyMove(verify, m));
['x', 'x'].forEach(r => verify = applyMove(verify, r));
res.path.forEach(m => verify = applyMove(verify, m));
const crossSolved = [8, 9, 10, 11].every(i => verify.ep[i] === tgt.ep[i] && verify.eo[i] === tgt.eo[i]);
console.log("Cross solved?", crossSolved);
