const fs = require('fs');
let content = fs.readFileSync('index.html', 'utf8');

const regex = /class Solver \{[\s\S]*?\}\s*(?=\/\/ --- CUBE RENDERER ---)/;

const newSolver = `class Solver {
    static getCost(move, prevMove) {
        let cost = MOVE_COSTS[move] || 1.0;
        if (prevMove) {
            const p = prevMove[0], m = move[0];
            if ((p === 'F' && m === 'B') || (p === 'B' && m === 'F')) cost += 1.5;
            if ((p === 'L' && m === 'R') || (p === 'R' && m === 'L')) cost += 0.5;
        }
        return cost;
    }

    // 26 cubies tracking: each cubie has 3 floats for pos (x,y,z), 3 for uy(x,y,z), 3 for uz(x,y,z). Total 9 properties per cubie.
    // 26 * 9 = 234 elements Int8Array is extremely fast.
    static getInitialState() {
        let st = new Int8Array(234);
        let i = 0;
        for(let x=-1; x<=1; x++) {
            for(let y=-1; y<=1; y++) {
                for(let z=-1; z<=1; z++) {
                    if(x===0 && y===0 && z===0) continue;
                    st[i]=x; st[i+1]=y; st[i+2]=z;
                    st[i+3]=0; st[i+4]=1; st[i+5]=0;
                    st[i+6]=0; st[i+7]=0; st[i+8]=1;
                    i+=9;
                }
            }
        }
        return st;
    }

    static rotate(st, face) {
        const s = new Int8Array(234);
        let axis = (face==='U'||face==='D'||face==='y') ? 1 : (face==='R'||face==='L'||face==='x') ? 0 : 2;
        let layer = (face==='U'||face==='R'||face==='F') ? 1 : -1;
        let dir = (face==='U'||face==='R'||face==='F'||face==='x'||face==='y'||face==='z') ? -1 : 1;
        if (face==='z') dir = 1;

        const count = face.endsWith('2') ? 2 : (face.endsWith("'") ? -1 : 1);
        let steps = (dir * count) % 4; if (steps < 0) steps += 4;

        const rotVec = (v, offset) => {
            let r0=v[offset], r1=v[offset+1], r2=v[offset+2];
            for(let k=0; k<steps; k++){
                let nx, ny, nz;
                if(axis===0) { nx=r0; ny=-r2; nz=r1; }
                if(axis===1) { ny=r1; nz=-r0; nx=r2; }
                if(axis===2) { nz=r2; nx=-r1; ny=r0; }
                r0=nx; r1=ny; r2=nz;
            }
            return [r0, r1, r2];
        };

        for(let i=0; i<26; i++){
            let offset = i*9;
            if (face==='x' || face==='y' || face==='z' || st[offset+axis] === layer) {
                let rp = rotVec(st, offset);
                let ru = rotVec(st, offset+3);
                let rz = rotVec(st, offset+6);
                s[offset]=rp[0]; s[offset+1]=rp[1]; s[offset+2]=rp[2];
                s[offset+3]=ru[0]; s[offset+4]=ru[1]; s[offset+5]=ru[2];
                s[offset+6]=rz[0]; s[offset+7]=rz[1]; s[offset+8]=rz[2];
            } else {
                for(let j=0; j<9; j++) s[offset+j] = st[offset+j];
            }
        }
        return s;
    }

    static applyMove(s, m) { return this.rotate(s, m); }
    static applyMoves(s, moves) { let c = s; moves.forEach(m => c = this.applyMove(c, m)); return c; }

    static heuristic(s, target, goalMode) {
        let dist = 0;
        let tCrossFound = 0;
        // Search target for expected D pieces (y=-1, and either x=0 or z=0)
        for(let i=0; i<26; i++){
            let offset = i*9;
            if (target[offset+1] === -1 && ((target[offset]===0 && target[offset+2]!==0) || (target[offset]!==0 && target[offset+2]===0))) {
                if (s[offset]!==target[offset] || s[offset+1]!==target[offset+1] || s[offset+2]!==target[offset+2] ||
                    s[offset+3]!==target[offset+3] || s[offset+4]!==target[offset+4] || s[offset+5]!==target[offset+5] ||
                    s[offset+6]!==target[offset+6] || s[offset+7]!==target[offset+7] || s[offset+8]!==target[offset+8]) {
                    dist++;
                }
            }
        }
        if (goalMode === 'xcross') {
            let pairMins = 4;
            const targetOffsets = [];
            targetOffsets.push({ c: [1,-1,1], e: [1,0,1] });
            targetOffsets.push({ c: [-1,-1,1], e: [-1,0,1] });
            targetOffsets.push({ c: [1,-1,-1], e: [1,0,-1] });
            targetOffsets.push({ c: [-1,-1,-1], e: [-1,0,-1] });

            targetOffsets.forEach(pair => {
                let pd = 0;
                for(let i=0; i<26; i++){
                    let o = i*9;
                    if ( (target[o]===pair.c[0] && target[o+1]===pair.c[1] && target[o+2]===pair.c[2]) || 
                         (target[o]===pair.e[0] && target[o+1]===pair.e[1] && target[o+2]===pair.e[2]) ) {
                        if (s[o]!==target[o] || s[o+1]!==target[o+1] || s[o+2]!==target[o+2] ||
                            s[o+3]!==target[o+3] || s[o+4]!==target[o+4] || s[o+5]!==target[o+5] ||
                            s[o+6]!==target[o+6] || s[o+7]!==target[o+7] || s[o+8]!==target[o+8]) {
                            pd++;
                        }
                    }
                }
                if (pd < pairMins) pairMins = pd;
            });
            dist += pairMins;
        }
        return dist * 0.8;
    }

    static solve(scr, cMode, gMode) {
        const targets = [{ n: 'Biały', a: "x2" }, { n: 'Żółty', a: "" }, { n: 'Zielony', a: "x'" }, { n: 'Niebieski', a: "x" }, { n: 'Czerwony', a: "z'" }, { n: 'Pomarańczowy', a: "z" }];
        const cols = (cMode === 'white' ? [targets[0]] : (cMode === 'dual' ? [targets[0], targets[1]] : targets));
        let best = { path: ["Błąd"], cost: Infinity };
        for (let col of cols) {
            ["", "y", "y'", "y2"].forEach(y => {
                let rotSteps = (col.a + " " + y).trim().split(' ').filter(r => r);
                let s = this.getInitialState(); scr.forEach(m => s = this.applyMove(s, m));
                let t = this.getInitialState(); rotSteps.forEach(r => { s = this.applyMove(s, r); t = this.applyMove(t, r); });
                const res = this.search(s, t, gMode, best.cost);
                if (res.path[0] !== "Błąd" && res.cost < best.cost) {
                    best = res; best.path = [...rotSteps, ...res.path]; best.colorName = col.n;
                }
            });
        }
        return best;
    }

    static search(start, target, goal, limit) {
        let q = new BinaryHeap(), vis = new Map(), nodes = 0;
        let initialH = this.heuristic(start, target, goal);
        q.push({ item: { s: start, path: [], cost: 0 }, priority: initialH });
        const max = (goal === 'xcross' ? 80000 : 25000);
        
        while (!q.isEmpty()) {
            let { s, path, cost } = q.pop();
            if (cost >= limit) continue;

            const h = this.heuristic(s, target, goal);
            if (h === 0) return { path, cost };

            // Pack Cross and F2L pieces into a string key
            let keyStr = '';
            for(let i=0; i<26; i++) {
                let o = i*9;
                if (target[o+1] <= 0) {
                    keyStr += s[o]+','+s[o+1]+','+s[o+2]+';'+s[o+3]+','+s[o+4]+','+s[o+5]+';';
                }
            }

            const prev_cost = vis.get(keyStr); if (prev_cost !== undefined && prev_cost <= cost) continue; vis.set(keyStr, cost);

            if (++nodes > max) break;
            const prev = path[path.length - 1];
            for (let m of Object.keys(MOVE_COSTS)) {
                if (prev && prev[0] === m[0]) continue;
                let ns = this.applyMove(s, m), nc = cost + this.getCost(m, prev);
                if (nc < limit) q.push({ item: { s: ns, path: [...path, m], cost: nc }, priority: nc + this.heuristic(ns, target, goal) });
            }
        }
        return { path: ["Błąd"], cost: Infinity };
    }
}`;

content = content.replace(regex, newSolver + "\n\n        ");
fs.writeFileSync('index.html', content);
console.log('Update complete');
