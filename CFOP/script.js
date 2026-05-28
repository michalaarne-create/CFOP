import { Cube } from './cube.js';
import { Solver } from './solver.js';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('canvas-container');
    const cube = new Cube(container);

    const scrambleBtn = document.getElementById('scramble-btn');
    const solveBtn = document.getElementById('solve-btn');
    const notationText = document.getElementById('notation-text');
    const costValue = document.getElementById('cost-value');

    let currentScramble = [];

    scrambleBtn.addEventListener('click', () => {
        cube.reset();
        const moves = ['U', "U'", 'U2', 'R', "R'", 'R2', 'L', "L'", 'L2', 'D', "D'", 'D2', 'F', "F'", 'F2'];
        currentScramble = [];

        // 10 moves, avoiding B
        for (let i = 0; i < 10; i++) {
            let move;
            do {
                move = moves[Math.floor(Math.random() * moves.length)];
            } while (currentScramble.length > 0 && move[0] === currentScramble[currentScramble.length - 1][0]);

            currentScramble.push(move);
        }

        notationText.innerText = currentScramble.join(' ');
        costValue.innerText = '0.00';
        cube.queueMove(currentScramble);
    });

    solveBtn.addEventListener('click', () => {
        if (currentScramble.length === 0) return;

        solveBtn.disabled = true;
        scrambleBtn.disabled = true;
        notationText.innerText = "Searching...";

        // Use setTimeout to not block UI thread
        setTimeout(() => {
            try {
                const result = Solver.solve(currentScramble);

                if (result.path[0] === "Błąd wyszukiwania") {
                    notationText.innerText = "Nie znaleziono rozwiązania (zbyt złożone)";
                } else {
                    notationText.innerText = result.path.join(' ');
                    costValue.innerText = result.cost.toFixed(2);
                    cube.queueMove(result.path);
                }
            } catch (e) {
                console.error(e);
                notationText.innerText = "Błąd solvera";
            }

            // Re-enable buttons after animation (roughly)
            const animationTime = (notationText.innerText.split(' ').length) * 300 + 500;
            setTimeout(() => {
                solveBtn.disabled = false;
                scrambleBtn.disabled = false;
            }, animationTime);
        }, 100);
    });
});
