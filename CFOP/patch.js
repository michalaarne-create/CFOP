const fs = require('fs');
let content = fs.readFileSync('index.html', 'utf8');

const regex = /static rotate\(s, face\) \{[\s\S]*?return res;\s*\}/;

const newRotate = `static rotate(s, face) {
                if (face[0] === 'x' || face[0] === 'y' || face[0] === 'z') {
                    const M_prime = st => {
                        const r={ep:[...st.ep],eo:[...st.eo],cp:[...st.cp],co:[...st.co]};
                        r.ep[2]=st.ep[8]; r.eo[2]=(st.eo[8]+1)%2; r.ep[0]=st.ep[2]; r.eo[0]=(st.eo[2]+1)%2;
                        r.ep[10]=st.ep[0]; r.eo[10]=(st.eo[0]+1)%2; r.ep[8]=st.ep[10]; r.eo[8]=(st.eo[10]+1)%2;
                        return r;
                    };
                    const E_prime = st => {
                        const r={ep:[...st.ep],eo:[...st.eo],cp:[...st.cp],co:[...st.co]};
                        r.ep[4]=st.ep[5]; r.eo[4]=(st.eo[5]+1)%2; r.ep[7]=st.ep[4]; r.eo[7]=(st.eo[4]+1)%2;
                        r.ep[6]=st.ep[7]; r.eo[6]=(st.eo[7]+1)%2; r.ep[5]=st.ep[6]; r.eo[5]=(st.eo[6]+1)%2;
                        return r;
                    };
                    const S = st => {
                        const r={ep:[...st.ep],eo:[...st.eo],cp:[...st.cp],co:[...st.co]};
                        r.ep[1]=st.ep[3]; r.eo[1]=(st.eo[3]+1)%2; r.ep[9]=st.ep[1]; r.eo[9]=(st.eo[1]+1)%2;
                        r.ep[11]=st.ep[9]; r.eo[11]=(st.eo[9]+1)%2; r.ep[3]=st.ep[11]; r.eo[3]=(st.eo[11]+1)%2;
                        return r;
                    };
                    let c = s;
                    if (face[0] === 'x') { c = this.rotate(c, 'R'); c = this.rotate(c, 'L'); c = this.rotate(c, 'L'); c = this.rotate(c, 'L'); c = M_prime(c); }
                    if (face[0] === 'y') { c = this.rotate(c, 'U'); c = this.rotate(c, 'D'); c = this.rotate(c, 'D'); c = this.rotate(c, 'D'); c = E_prime(c); }
                    if (face[0] === 'z') { c = this.rotate(c, 'F'); c = this.rotate(c, 'B'); c = this.rotate(c, 'B'); c = this.rotate(c, 'B'); c = S(c); }
                    return c;
                }

                const ep = [...s.ep], eo = [...s.eo], cp = [...s.cp], co = [...s.co];
                const T = {
                    'U': { ei: [0, 3, 2, 1], ci: [0, 3, 2, 1], ee: [0, 0, 0, 0], cc: [0, 0, 0, 0] },
                    'D': { ei: [8, 11, 10, 9], ci: [4, 7, 6, 5], ee: [0, 0, 0, 0], cc: [0, 0, 0, 0] },
                    'R': { ei: [1, 7, 9, 4], ci: [1, 6, 5, 2], ee: [0, 0, 0, 0], cc: [2, 1, 2, 1] },
                    'L': { ei: [3, 11, 6, 5], ci: [0, 7, 4, 3], ee: [0, 0, 0, 0], cc: [2, 1, 2, 1] },
                    'F': { ei: [2, 5, 8, 4], ci: [3, 4, 5, 2], ee: [1, 1, 1, 1], cc: [1, 2, 1, 2] },
                    'B': { ei: [0, 6, 10, 7], ci: [1, 0, 7, 6], ee: [1, 1, 1, 1], cc: [1, 2, 1, 2] }
                }[face[0]];
                if (!T) return s;

                const res = { ep: [...s.ep], eo: [...s.eo], cp: [...s.cp], co: [...s.co] };
                for (let i = 0; i < 4; i++) {
                    const to = T.ei[i], from = T.ei[(i + 3) % 4];
                    res.ep[to] = ep[from]; res.eo[to] = (eo[from] + T.ee[i]) % 2;
                    const cto = T.ci[i], cfrom = T.ci[(i + 3) % 4];
                    res.cp[cto] = cp[cfrom]; res.co[cto] = (co[cfrom] + T.cc[i]) % 3;
                }
                return res;
            }`;

if (regex.test(content)) {
    content = content.replace(regex, newRotate);
    fs.writeFileSync('index.html', content);
    console.log('Update rotate function complete');
} else {
    console.log('Regex failed to match.');
}
