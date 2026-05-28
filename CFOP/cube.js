import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class Cube {
    constructor(container) {
        this.container = container;
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.cubies = [];
        this.moveQueue = [];
        this.isRotating = false;

        this.init();
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        this.camera.position.set(6, 6, 9);
        this.camera.lookAt(0, 0, 0);

        const controls = new OrbitControls(this.camera, this.renderer.domElement);
        controls.enableDamping = true;

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const spotLight = new THREE.SpotLight(0xffffff, 0.8);
        spotLight.position.set(10, 15, 10);
        spotLight.castShadow = true;
        spotLight.shadow.mapSize.width = 1024;
        this.scene.add(spotLight);

        const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
        fillLight.position.set(-10, -5, -5);
        this.scene.add(fillLight);

        this.createCube();
        this.animate();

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
        this.moveQueue = [];
        this.isRotating = false;
    }

    createCube() {
        const faceColors = { U: 0xfafafa, D: 0xfed500, R: 0xb71234, L: 0xff5800, F: 0x009b48, B: 0x0046ad };
        const stickerSize = 0.85, stickerThickness = 0.03, cubieSize = 0.98;
        const cubieMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3, metalness: 0.1 });

        const createStickerGeom = (size, thickness, radius) => {
            const s = new THREE.Shape();
            const x = -size / 2, y = -size / 2;
            s.moveTo(x, y + radius);
            s.lineTo(x, y + size - radius);
            s.quadraticCurveTo(x, y + size, x + radius, y + size);
            s.lineTo(x + size - radius, y + size);
            s.quadraticCurveTo(x + size, y + size, x + size, y + size - radius);
            s.lineTo(x + size, y + radius);
            s.quadraticCurveTo(x + size, y, x + size - radius, y);
            s.lineTo(x + radius, y);
            s.quadraticCurveTo(x, y, x, y + radius);
            return new THREE.ExtrudeGeometry(s, { steps: 1, depth: thickness, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 });
        };
        const stickerGeom = createStickerGeom(stickerSize, stickerThickness, 0.12);

        for (let x = -1; x <= 1; x++) {
            for (let y = -1; y <= 1; y++) {
                for (let z = -1; z <= 1; z++) {
                    if (x === 0 && y === 0 && z === 0) continue;
                    const group = new THREE.Group(); group.userData = { x, y, z };
                    const core = new THREE.Mesh(new THREE.BoxGeometry(cubieSize, cubieSize, cubieSize), cubieMat);
                    core.castShadow = true; core.receiveShadow = true; group.add(core);
                    const createSticker = (color, pos, rot) => {
                        const m = new THREE.Mesh(stickerGeom, new THREE.MeshStandardMaterial({ color, roughness: 0.15 }));
                        m.position.copy(pos); m.rotation.copy(rot); m.castShadow = true; group.add(m);
                    };
                    const offset = cubieSize / 2;
                    if (y === 1) createSticker(faceColors.U, new THREE.Vector3(0, offset, 0), new THREE.Euler(-Math.PI / 2, 0, 0));
                    if (y === -1) createSticker(faceColors.D, new THREE.Vector3(0, -offset, 0), new THREE.Euler(Math.PI / 2, 0, 0));
                    if (x === 1) createSticker(faceColors.R, new THREE.Vector3(offset, 0, 0), new THREE.Euler(0, Math.PI / 2, 0));
                    if (x === -1) createSticker(faceColors.L, new THREE.Vector3(-offset, 0, 0), new THREE.Euler(0, -Math.PI / 2, 0));
                    if (z === 1) createSticker(faceColors.F, new THREE.Vector3(0, 0, offset), new THREE.Euler(0, 0, 0));
                    if (z === -1) createSticker(faceColors.B, new THREE.Vector3(0, 0, -offset), new THREE.Euler(0, Math.PI, 0));
                    group.position.set(x, y, z);
                    this.scene.add(group);
                    this.cubies.push(group);
                }
            }
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.renderer.render(this.scene, this.camera);
        this.processQueue();
    }

    processQueue() {
        if (this.moveQueue.length > 0 && !this.isRotating) {
            this.rotateFace(this.moveQueue.shift());
        }
    }

    rotateFace(move) {
        this.isRotating = true;
        const speed = parseInt(document.getElementById('speed-select')?.value || 200);
        const face = move[0];
        if (face === 'x' || face === 'y' || face === 'z') {
            this.rotateCube(move, speed);
            return;
        }

        const { axis, direction, layer } = this.getMoveParams(move);
        const group = new THREE.Group();
        this.scene.add(group);
        const moving = this.cubies.filter(c => Math.abs(c.position[axis] - layer) < 0.1);
        moving.forEach(c => group.add(c));

        const start = group.rotation[axis];
        const turnCount = (move.endsWith('2') ? 2 : (move.includes("'") ? -1 : 1));
        const target = start + (Math.PI / 2) * direction * turnCount;
        const startTime = Date.now();

        const anim = () => {
            const prog = Math.min((Date.now() - startTime) / speed, 1);
            const ease = prog < 0.5 ? 2 * prog * prog : -1 + (4 - 2 * prog) * prog;
            group.rotation[axis] = start + (target - start) * ease;
            if (prog < 1) requestAnimationFrame(anim);
            else {
                group.updateMatrixWorld();
                moving.forEach(c => {
                    this.scene.attach(c);
                    c.position.x = Math.round(c.position.x);
                    c.position.y = Math.round(c.position.y);
                    c.position.z = Math.round(c.position.z);
                });
                this.scene.remove(group);
                this.isRotating = false;
            }
        };
        anim();
    }

    rotateCube(move, speed) {
        const axis = move[0], dir = (axis === 'y') ? -1 : (axis === 'x' ? -1 : 1);
        const count = move.endsWith('2') ? 2 : (move.endsWith("'") ? -1 : 1);
        const group = new THREE.Group(); this.scene.add(group); this.cubies.forEach(c => group.add(c));
        const start = group.rotation[axis], target = start + (Math.PI / 2) * dir * count, startTime = Date.now();
        const anim = () => {
            const prog = Math.min((Date.now() - startTime) / (speed * 1.5), 1);
            const ease = prog < 0.5 ? 2 * prog * prog : -1 + (4 - 2 * prog) * prog;
            group.rotation[axis] = start + (target - start) * ease;
            if (prog < 1) requestAnimationFrame(anim);
            else {
                group.updateMatrixWorld();
                this.cubies.forEach(c => {
                    this.scene.attach(c);
                    c.position.x = Math.round(c.position.x);
                    c.position.y = Math.round(c.position.y);
                    c.position.z = Math.round(c.position.z);
                });
                this.scene.remove(group);
                this.isRotating = false;
            }
        };
        anim();
    }

    getMoveParams(move) {
        const face = move[0];
        switch (face) {
            case 'U': return { axis: 'y', layer: 1, direction: -1 };
            case 'D': return { axis: 'y', layer: -1, direction: 1 };
            case 'L': return { axis: 'x', layer: -1, direction: 1 };
            case 'R': return { axis: 'x', layer: 1, direction: -1 };
            case 'F': return { axis: 'z', layer: 1, direction: -1 };
            case 'B': return { axis: 'z', layer: -1, direction: 1 };
        }
    }

    queueMove(move) {
        if (!move) return;
        if (Array.isArray(move)) this.moveQueue.push(...move);
        else this.moveQueue.push(move);
    }
}
