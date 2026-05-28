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

            // A fully vector-based state tracking 26 cubies.
            // Each cubie is { p: [x,y,z], id: N } where id matches its original position for identification.
            // To handle orientation properly for cross matching, we just track the normal vectors.
            // ux: [x,y,z] pointing to original X
            // uy: [x,y,z] pointing to original Y
            // uz: [x,y,z] pointing to original Z
            static getInitialState() {
                let st = [];
                for(let x=-1; x<=1; x++){
                    for(let y=-1; y<=1; y++){
                        for(let z=-1; z<=1; z++){
                            if(x===0 && y===0 && z===0) continue;
                            st.push({ 
                                p: [x,y,z], 
                                uy: [0,1,0], // tracks the Y face (where white/yellow usually is)
                                uz: [0,0,1]  // tracks the Z face 
                            });
                        }
                    }
                }
                return st;
            }

            static rotate(st, face) {
                const s = [];
                // Renderer mappings: 
                // U: axis=y, layer=1, dir=-1
                // D: axis=y, layer=-1, dir=1
                // R: axis=x, layer=1, dir=-1
                // L: axis=x, layer=-1, dir=1
                // F: axis=z, layer=1, dir=-1
                // B: axis=z, layer=-1, dir=1
                let axis = (face==='U'||face==='D'||face==='y') ? 1 : (face==='R'||face==='L'||face==='x') ? 0 : 2;
                let layer = (face==='U'||face==='R'||face==='F') ? 1 : -1;
                let dir = (face==='U'||face==='R'||face==='F'||face==='x'||face==='y'||face==='z') ? -1 : 1;
                if (face==='z') dir = 1; // z axis has dir=1 in The Cube renderer!

                const count = face.endsWith('2') ? 2 : (face.endsWith("'") ? -1 : 1);
                // The Cube targets: Math.PI / 2 * dir * count;
                // If angle is CCW or CW, we represent them by discrete steps.
                let steps = (dir * count) % 4;
                if (steps < 0) steps += 4; // 1=CCW, 2=180, 3=CW, 0=None (approx mapping to the right hand rule on the axis)

                // Mathematically, +PI/2 on X axis gives (y,z) -> (-z, y).
                // +PI/2 on Y axis gives (z,x) -> (-x, z).
                // +PI/2 on Z axis gives (x,y) -> (-y, x).
                
                const rotVec = (v) => {
                    let r = [...v];
                    for(let i=0; i<steps; i++){
                        let nx, ny, nz;
                        if(axis===0) { nx=r[0]; ny=-r[2]; nz=r[1]; }
                        if(axis===1) { ny=r[1]; nz=-r[0]; nx=r[2]; }
                        if(axis===2) { nz=r[2]; nx=-r[1]; ny=r[0]; }
                        r = [Math.round(nx), Math.round(ny), Math.round(nz)];
                    }
                    return r;
                };

                for(let i=0; i<st.length; i++){
                    let c = st[i];
                    // Rotate if face is a whole cube move OR the piece is on the specific layer
                    if (face==='x' || face==='y' || face==='z' || face.includes('x') || face.includes('y') || face.includes('z') || c.p[axis] === layer) {
                        s.push({
                            p: rotVec(c.p),
                            uy: rotVec(c.uy),
                            uz: rotVec(c.uz)
                        });
                    } else {
                        s.push({ p: [...c.p], uy: [...c.uy], uz: [...c.uz] });
                    }
                }
                return s;
            }

            static applyMove(s, m) { return this.rotate(s, m); }
            static applyMoves(s, moves) { let c = s; moves.forEach(m => c = this.applyMove(c, m)); return c; }

            static heuristic(s, target, goalMode) {
                // Heuristic using the vector model. Goal is to have Cross pieces at Target location
                // Target cross edges in original state are D edges: [0,-1,1], [1,-1,0], [0,-1,-1], [-1,-1,0]
                // D face is Y = -1. We check if pieces currently at these physical positions have uy == target.uy and uz == target.uz mapping.
                
                let dist = 0;
                // Identify target edges by scanning 'target' state for D edges
                const targets = target.filter(c => c.p[1] === -1 && (c.p[0]===0 || c.p[2]===0) && !(c.p[0]===0 && c.p[2]===0));
                
                targets.forEach(tC => {
                    // Find this piece in current state 's'. It is defined uniquely by its original orientation relative to target
                    // Actually, piece identity is just its original p, uy, uz values if traced back!
                    // Let's rely on finding a piece in 's' that matches 'tC' original signature?
                    // The easiest: the goal is that pieces AT physical targets have correct uy and uz orientations AND match the colors.
                    
                    // Let's just find the piece in s that corresponds to the piece in tC. Since piece is uniquely determined by its position in getInitialState()!
                    // Wait, getInitialState() pieces don't have ID. Let's base it on the target state.
                });

                // This could be slow. A better approach: 
                // Return a flat array state representation from the vectors.
                
                return dist;
            }

            static getStateKey(s) {
                // Bitpack the positions and orientations of edges and corners we care about.
                return '';
            }

            static solve(scr, cMode, gMode) {
                return { path: ["Błąd"], cost: Infinity };
            }
        }`;

content = content.replace(regex, newSolver + "\n\n        ");
fs.writeFileSync('index.html', content);
console.log('Update complete');
