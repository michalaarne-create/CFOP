// --- PRIORITY QUEUE ---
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

// --- SOLVER LOGIC ---
const MOVE_COSTS = {
    'U': 1.0, "U'": 1.0, 'U2': 1.2,
    'R': 1.0, "R'": 1.0, 'R2': 1.2,
    'L': 1.3, "L'": 1.3, 'L2': 1.3,
    'D': 1.5, "D'": 1.5, 'D2': 1.5,
    'F': 2.2, "F'": 2.2, 'F2': 2.2,
    'B': 4.0, "B'": 4.0, 'B2': 4.0
};

const REGRIP_PENALTY = 1.5;

class Solver {
    static getCost(move, prevMove) {
        let cost = MOVE_COSTS[move] || 1.0;
        if (prevMove) {
            const p = prevMove[0];
            const m = move[0];
            if ((p === 'F' && m === 'B') || (p === 'B' && m === 'F')) cost += REGRIP_PENALTY;
            if ((p === 'L' && m === 'R') || (p === 'R' && m === 'L')) cost += 0.5;
        }
        return cost;
    }

    static solve(scrambleMoves) {
        let state = this.applyMoves(this.getInitialState(), scrambleMoves);
        let queue = new PriorityQueue();
        queue.push({ state: state, path: [], cost: 0 }, this.heuristic(state));
        let visited = new Map();

        while (!queue.isEmpty()) {
            let { state, path, cost } = queue.pop();
            let stateKey = JSON.stringify(state);
            if (visited.has(stateKey) && visited.get(stateKey) <= cost) continue;
            visited.set(stateKey, cost);
            if (this.isSolved(state)) return { path, cost };
            if (visited.size > 20000) break;

            const prevMove = path[path.length - 1];
            for (let move of Object.keys(MOVE_COSTS)) {
                if (prevMove && prevMove[0] === move[0]) continue;
                let nextState = this.applyMove(state, move);
                let nextCost = cost + this.getCost(move, prevMove);
                queue.push({ state: nextState, path: [...path, move], cost: nextCost }, nextCost + this.heuristic(nextState));
            }
        }
        return { path: ["Błąd wyszukiwania"], cost: 0 };
    }

    static heuristic(state) {
        let count = 0;
        for (let i = 0; i < 4; i++) if (state.pos[i] !== i || state.ori[i] !== 0) count++;
        return count * 1.0;
    }

    static getInitialState() {
        return { pos: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ori: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
    }

    static isSolved(state) {
        return state.pos[0] === 0 && state.pos[1] === 1 && state.pos[2] === 2 && state.pos[3] === 3 &&
            state.ori[0] === 0 && state.ori[1] === 0 && state.ori[2] === 0 && state.ori[3] === 0;
    }

    static applyMove(state, move) {
        let face = move[0], count = move.endsWith('2') ? 2 : (move.endsWith("'") ? 3 : 1);
        let current = { pos: [...state.pos], ori: [...state.ori] };
        for (let i = 0; i < count; i++) current = this.rotate(current, face);
        return current;
    }

    static rotate(state, face) {
        const p = state.pos, o = state.ori;
        let nextP = [...p], nextO = [...o];
        const moves = {
            'U': { cyc: [0, 1, 2, 3], ori: [0, 0, 0, 0] },
            'D': { cyc: [8, 9, 10, 11], ori: [0, 0, 0, 0] },
            'L': { cyc: [3, 5, 11, 6], ori: [0, 0, 0, 0] },
            'R': { cyc: [1, 7, 9, 4], ori: [0, 0, 0, 0] },
            'F': { cyc: [2, 4, 8, 5], ori: [1, 1, 1, 1] },
            'B': { cyc: [0, 6, 10, 7], ori: [1, 1, 1, 1] }
        };
        const m = moves[face];
        if (!m) return state;
        nextP[m.cyc[0]] = p[m.cyc[3]]; nextO[m.cyc[0]] = (o[m.cyc[3]] + m.ori[0]) % 2;
        nextP[m.cyc[1]] = p[m.cyc[0]]; nextO[m.cyc[1]] = (o[m.cyc[0]] + m.ori[1]) % 2;
        nextP[m.cyc[2]] = p[m.cyc[1]]; nextO[m.cyc[2]] = (o[m.cyc[1]] + m.ori[2]) % 2;
        nextP[m.cyc[3]] = p[m.cyc[2]]; nextO[m.cyc[3]] = (o[m.cyc[2]] + m.ori[3]) % 2;
        return { pos: nextP, ori: nextO };
    }

    static applyMoves(state, moves) {
        let current = state;
        for (let m of moves) current = this.applyMove(current, m);
        return current;
    }
}

// --- CUBE RENDERER ---
class Cube {
    constructor(container) {
        this.container = container;
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.cubies = []; this.moveQueue = []; this.isRotating = false;
        this.init();
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);
        this.camera.position.set(5, 5, 8);
        this.camera.lookAt(0, 0, 0);
        const controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        controls.enableDamping = true;
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.8));
        const dl = new THREE.DirectionalLight(0xffffff, 1); dl.position.set(5, 10, 7.5); this.scene.add(dl);
        this.createCube(); this.animate();
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    reset() {
        this.cubies.forEach(c => {
            c.position.set(c.userData.x, c.userData.y, c.userData.z);
            c.rotation.set(0, 0, 0);
        });
        this.moveQueue = []; this.isRotating = false;
    }

    createCube() {
        const colors = [0xffffff, 0xffff00, 0xff0000, 0xffa500, 0x00ff00, 0x0000ff];
        const materials = colors.map(c => new THREE.MeshPhongMaterial({ color: c }));
        const geometry = new THREE.BoxGeometry(0.95, 0.95, 0.95);
        for (let x = -1; x <= 1; x++) {
            for (let y = -1; y <= 1; y++) {
                for (let z = -1; z <= 1; z++) {
                    if (x === 0 && y === 0 && z === 0) continue;
                    const mesh = new THREE.Mesh(geometry, materials);
                    mesh.position.set(x, y, z);
                    mesh.userData = { x, y, z };
                    this.scene.add(mesh);
                    this.cubies.push(mesh);
                }
            }
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.renderer.render(this.scene, this.camera);
        if (this.moveQueue.length > 0 && !this.isRotating) this.rotateFace(this.moveQueue.shift());
    }

    rotateFace(move) {
        this.isRotating = true;
        const face = move[0];
        let axis, layer, dir;
        switch (face) {
            case 'U': axis = 'y'; layer = 1; dir = -1; break;
            case 'D': axis = 'y'; layer = -1; dir = 1; break;
            case 'L': axis = 'x'; layer = -1; dir = 1; break;
            case 'R': axis = 'x'; layer = 1; dir = -1; break;
            case 'F': axis = 'z'; layer = 1; dir = -1; break;
            case 'B': axis = 'z'; layer = -1; dir = 1; break;
        }
        const group = new THREE.Group(); this.scene.add(group);
        const moving = this.cubies.filter(c => Math.abs(c.position[axis] - layer) < 0.1);
        moving.forEach(c => group.add(c));
        const start = group.rotation[axis];
        const target = start + (Math.PI / 2) * dir * (move.endsWith('2') ? 2 : 1) * (move.includes("'") ? -1 : 1);
        const startTime = Date.now(), duration = 200;
        const anim = () => {
            const prog = Math.min((Date.now() - startTime) / duration, 1);
            group.rotation[axis] = start + (target - start) * prog;
            if (prog < 1) requestAnimationFrame(anim);
            else {
                group.updateMatrixWorld();
                moving.forEach(c => {
                    this.scene.attach(c);
                    c.position.x = Math.round(c.position.x);
                    c.position.y = Math.round(c.position.y);
                    c.position.z = Math.round(c.position.z);
                });
                this.scene.remove(group); this.isRotating = false;
            }
        };
        anim();
    }

    queueMove(move) { if (Array.isArray(move)) this.moveQueue.push(...move); else this.moveQueue.push(move); }
}

// --- APP INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    const cube = new Cube(document.getElementById('canvas-container'));
    const scrambleBtn = document.getElementById('scramble-btn');
    const solveBtn = document.getElementById('solve-btn');
    const notationText = document.getElementById('notation-text');
    const costValue = document.getElementById('cost-value');
    let currentScramble = [];

    scrambleBtn.addEventListener('click', () => {
        cube.reset();
        const moves = ['U', "U'", 'U2', 'R', "R'", 'R2', 'L', "L'", 'L2', 'D', "D'", 'D2', 'F', "F'", 'F2'];
        currentScramble = [];
        for (let i = 0; i < 10; i++) {
            let m; do { m = moves[Math.floor(Math.random() * moves.length)]; } while (currentScramble.length > 0 && m[0] === currentScramble[currentScramble.length - 1][0]);
            currentScramble.push(m);
        }
        notationText.innerText = currentScramble.join(' ');
        costValue.innerText = '0.00';
        cube.queueMove(currentScramble);
    });

    solveBtn.addEventListener('click', () => {
        if (currentScramble.length === 0) return;
        solveBtn.disabled = scrambleBtn.disabled = true;
        notationText.innerText = "Searching...";
        setTimeout(() => {
            try {
                const result = Solver.solve(currentScramble);
                if (result.path[0] === "Błąd wyszukiwania") notationText.innerText = "Nie znaleziono rozwiązania";
                else {
                    notationText.innerText = result.path.join(' ');
                    costValue.innerText = result.cost.toFixed(2);
                    cube.queueMove(result.path);
                }
            } catch (e) { notationText.innerText = "Błąd solvera"; }
            const animTime = (notationText.innerText.split(' ').length) * 300 + 500;
            setTimeout(() => { solveBtn.disabled = scrambleBtn.disabled = false; }, animTime);
        }, 100);
    });
});
