// Advanced Ergonomic Rubik's Solver

const MOVE_COSTS = {
    'U': 1.0, "U'": 1.0, 'U2': 1.2, 'R': 1.0, "R'": 1.0, 'R2': 1.2,
    'L': 1.3, "L'": 1.3, 'L2': 1.3, 'D': 1.5, "D'": 1.5, 'D2': 1.5,
    'F': 2.2, "F'": 2.2, 'F2': 2.2, 'B': 4.0, "B'": 4.0, 'B2': 4.0
};

export class Solver {
    static getCost(move, prevMove) {
        let cost = MOVE_COSTS[move] || 1.0;
        if (prevMove) {
            const p = prevMove[0], m = move[0];
            if ((p === 'F' && m === 'B') || (p === 'B' && m === 'F')) cost += 1.5;
            if ((p === 'L' && m === 'R') || (p === 'R' && m === 'L')) cost += 0.5;
        }
        return cost;
    }

    static solve(scrambleMoves, mode) {
        const baseTargets = [
            { name: 'Biały', anchor: "x2" }, { name: 'Żółty', anchor: "" },
            { name: 'Zielony', anchor: "x'" }, { name: 'Niebieski', anchor: "x" },
            { name: 'Czerwony', anchor: "z'" }, { name: 'Pomarańczowy', anchor: "z" }
        ];
        let colorsToTry = (mode === 'white') ? [baseTargets[0]] :
            (mode === 'dual' ? [baseTargets[0], baseTargets[1]] : baseTargets);
        let configsToTry = [];
        for (let color of colorsToTry) {
            ["", "y", "y'", "y2"].forEach(yRot => {
                configsToTry.push({ name: color.name, rot: (color.anchor + " " + yRot).trim() });
            });
        }
        let bestFullResult = { path: ["Błąd"], cost: Infinity };
        for (let config of configsToTry) {
            let state = this.applyMoves(this.getInitialState(), scrambleMoves);
            if (config.rot) config.rot.split(' ').filter(r => r).forEach(r => state = this.applyMove(state, r));
            const res = this.solveForD(state);
            const totalCost = res.cost + (config.rot.split(' ')[0].startsWith('y') ? 0 : 2);
            if (res.path[0] !== "Błąd" && totalCost < bestFullResult.cost) {
                bestFullResult = res;
                bestFullResult.cost = totalCost;
                bestFullResult.path = [...config.rot.split(' ').filter(r => r), ...res.path];
                bestFullResult.colorName = config.name;
            }
        }
        return bestFullResult;
    }

    static solveForD(state) {
        let queue = new PriorityQueue();
        queue.push({ state, path: [], cost: 0 }, this.heuristicD(state));
        let visited = new Map();
        while (!queue.isEmpty()) {
            let { state, path, cost } = queue.pop();
            let key = JSON.stringify(state);
            if (visited.get(key) <= cost) continue;
            visited.set(key, cost);
            if (this.isSolvedD(state)) return { path, cost };
            if (visited.size > 15000) break;
            const prev = path[path.length - 1];
            for (let move of Object.keys(MOVE_COSTS)) {
                if (prev && prev[0] === move[0]) continue;
                let nextState = this.applyMove(state, move);
                let nextCost = cost + this.getCost(move, prev);
                queue.push({ state: nextState, path: [...path, move], cost: nextCost }, nextCost + this.heuristicD(nextState));
            }
        }
        return { path: ["Błąd"], cost: Infinity };
    }

    static heuristicD(state) {
        let c = 0;[8, 9, 10, 11].forEach(i => { if (state.pos[i] !== i || state.ori[i] !== 0) c++; });
        return c * 1.0;
    }

    static isSolvedD(state) {
        return state.pos[8] === 8 && state.pos[9] === 9 && state.pos[10] === 10 && state.pos[11] === 11 &&
            state.ori[8] === 0 && state.ori[9] === 0 && state.ori[10] === 0 && state.ori[11] === 0;
    }

    static getInitialState() { return { pos: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ori: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }; }

    static applyMove(state, move) {
        let face = move[0], count = move.endsWith('2') ? 2 : (move.endsWith("'") ? 3 : 1);
        let current = { pos: [...state.pos], ori: [...state.ori] };
        for (let i = 0; i < count; i++) current = this.rotate(current, face);
        return current;
    }

    static rotate(state, face) {
        const p = state.pos, o = state.ori; let nextP = [...p], nextO = [...o];
        const moves = {
            'U': { cyc: [0, 1, 2, 3], ori: [0, 0, 0, 0] }, 'D': { cyc: [8, 9, 10, 11], ori: [0, 0, 0, 0] },
            'L': { cyc: [3, 5, 11, 6], ori: [0, 0, 0, 0] }, 'R': { cyc: [1, 7, 9, 4], ori: [0, 0, 0, 0] },
            'F': { cyc: [2, 4, 8, 5], ori: [1, 1, 1, 1] }, 'B': { cyc: [0, 6, 10, 7], ori: [1, 1, 1, 1] },
            'x': { cyc0: [0, 2, 8, 10], ori0: [1, 0, 1, 0], cyc1: [1, 4, 9, 7], ori1: [0, 0, 0, 0], cyc2: [3, 6, 11, 5], ori2: [0, 0, 0, 0] },
            'y': { cyc0: [0, 1, 2, 3], ori0: [0, 0, 0, 0], cyc1: [8, 11, 10, 9], ori1: [0, 0, 0, 0], cyc2: [4, 7, 6, 5], ori2: [1, 1, 1, 1] },
            'z': { cyc0: [1, 2, 3, 0], ori0: [1, 1, 1, 1], cyc1: [4, 5, 6, 7], ori1: [1, 1, 1, 1], cyc2: [8, 9, 10, 11], ori2: [1, 1, 1, 1] }
        };
        const m = moves[face]; if (!m) return state;
        if (m.cyc0) {
            [m.cyc0, m.cyc1, m.cyc2].forEach((cyc, idx) => {
                const ori = m['ori' + idx];
                nextP[cyc[0]] = p[cyc[3]]; nextO[cyc[0]] = (o[cyc[3]] + ori[0]) % 2;
                nextP[cyc[1]] = p[cyc[0]]; nextO[cyc[1]] = (o[cyc[0]] + ori[1]) % 2;
                nextP[cyc[2]] = p[cyc[1]]; nextO[cyc[2]] = (o[cyc[1]] + ori[2]) % 2;
                nextP[cyc[3]] = p[cyc[2]]; nextO[cyc[3]] = (o[cyc[2]] + ori[3]) % 2;
            });
            return { pos: nextP, ori: nextO };
        }
        nextP[m.cyc[0]] = p[m.cyc[3]]; nextO[m.cyc[0]] = (o[m.cyc[3]] + m.ori[0]) % 2;
        nextP[m.cyc[1]] = p[m.cyc[0]]; nextO[m.cyc[1]] = (o[m.cyc[0]] + m.ori[1]) % 2;
        nextP[m.cyc[2]] = p[m.cyc[1]]; nextO[m.cyc[2]] = (o[m.cyc[1]] + m.ori[2]) % 2;
        nextP[m.cyc[3]] = p[m.cyc[2]]; nextO[m.cyc[3]] = (o[m.cyc[2]] + m.ori[3]) % 2;
        return { pos: nextP, ori: nextO };
    }

    static applyMoves(state, moves) {
        let current = state; for (let m of moves) current = this.applyMove(current, m);
        return current;
    }
}

class PriorityQueue {
    constructor() { this.elements = []; }
    push(item, priority) {
        let low = 0, high = this.elements.length;
        while (low < high) {
            let mid = (low + high) >>> 1;
            if (this.elements[mid].priority < priority) low = mid + 1;
            else high = mid;
        }
        this.elements.splice(low, 0, { item, priority });
    }
    pop() { return this.elements.shift().item; }
    isEmpty() { return this.elements.length === 0; }
}
