// script.js

// Conexão WebSocket
const socket = new WebSocket(`ws://${location.host}`);

let playerId = null;
let boardState = null;
let currentTurn = 1;

// Elementos da interface
const board = document.getElementById('board');
const score1El = document.getElementById('score1');
const score2El = document.getElementById('score2');
const currentPlayerEl = document.getElementById('currentPlayer');
const currentPlayerPlayer2El = document.getElementById('currentPlayerPlayer2');

let score1 = 0, score2 = 0;
let selectedPiece = null;
let mustEndTurn = false;
let gameOver = false;

// Função para exibir mensagens de erro
function showMessage(message, isError = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isError ? 'error' : 'info'}`;
    messageDiv.textContent = message;
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 10px 15px;
        border-radius: 5px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        ${isError ? 'background-color: #ff4444;' : 'background-color: #44aa44;'}
    `;
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.parentNode.removeChild(messageDiv);
        }
    }, 3000);
}

socket.onmessage = (event) => {
    const linha = event.data.trim();
    const partes = linha.split(' ');

    console.log('Mensagem recebida:', linha);

    if (partes[0] === 'init') {
        playerId = parseInt(partes[1]);
        console.log(`Você é o jogador ${playerId}`);
    }

    if (partes[0] === 'state') {
        currentTurn = parseInt(partes[1]);
        boardState = partes[2];
        updateBoardFromState();
        updateTurnDisplay();
    }

    if (partes[0] === 'move') {
        const move = {
            from: { row: parseInt(partes[1]), col: parseInt(partes[2]) },
            to: { row: parseInt(partes[3]), col: parseInt(partes[4]) }
        };
        console.log('Movimento recebido:', move);
        applyRemoteMove(move);
    }

    if (partes[0] === 'multi') {
        // Aplicar sequência de capturas múltiplas
        for (let i = 0; i < partes.length - 2; i += 2) {
            const fromRow = parseInt(partes[i + 1]);
            const fromCol = parseInt(partes[i + 2]);
            const toRow = parseInt(partes[i + 3]);
            const toCol = parseInt(partes[i + 4]);
            if (!isNaN(fromRow) && !isNaN(fromCol) && !isNaN(toRow) && !isNaN(toCol)) {
                applyRemoteMove({ from: { row: fromRow, col: fromCol }, to: { row: toRow, col: toCol } });
            }
        }
    }

    if (partes[0] === 'error') {
        const errorMessage = partes.slice(1).join(' ');
        showMessage(errorMessage, true);
        console.error('Erro do servidor:', errorMessage);
    }

    if (partes[0] === 'win') {
        const winner = parseInt(partes[1]);
        gameOver = true;
        showMessage(`🏆 Jogador ${winner} venceu!`, false);
        setTimeout(() => resetGame(), 2000);
    }

    if (partes[0] === 'end') {
        gameOver = true;
        showMessage('Jogo encerrado', false);
        setTimeout(() => resetGame(), 2000);
    }
};

function updateBoardFromState() {
    if (!boardState) return;
    
    const rows = boardState.split('/');
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            if (square) {
                // Remove peças existentes
                const existingPiece = square.querySelector('.piece');
                if (existingPiece) {
                    square.removeChild(existingPiece);
                }
                
                // Adiciona nova peça baseada no estado
                const pieceSymbol = rows[row][col];
                if (pieceSymbol !== '.') {
                    const piece = document.createElement('div');
                    piece.classList.add('piece');
                    
                    if (pieceSymbol === 'x' || pieceSymbol === 'X') {
                        piece.classList.add('player1');
                        piece.textContent = pieceSymbol === 'X' ? '👑' : 'X';
                        if (pieceSymbol === 'X') piece.classList.add('queen');
                    } else if (pieceSymbol === 'o' || pieceSymbol === 'O') {
                        piece.classList.add('player2');
                        piece.textContent = pieceSymbol === 'O' ? '👑' : 'O';
                        if (pieceSymbol === 'O') piece.classList.add('queen');
                    }
                    
                    square.appendChild(piece);
                }
            }
        }
    }
}

function updateTurnDisplay() {
    currentPlayerEl.textContent = currentTurn === 1 ? 'Sim' : 'Não';
    currentPlayerPlayer2El.textContent = currentTurn === 2 ? 'Sim' : 'Não';
}

function createBoard() {
    board.innerHTML = "";
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement('div');
            square.classList.add('square', (row + col) % 2 === 0 ? 'dark' : 'light');
            square.dataset.row = row;
            square.dataset.col = col;
            square.addEventListener('click', handleMove);

            if ((row + col) % 2 === 0 && row < 3) {
                const piece = document.createElement('div');
                piece.classList.add('piece', 'player2');
                piece.textContent = "O";
                square.appendChild(piece);
            } else if ((row + col) % 2 === 0 && row > 4) {
                const piece = document.createElement('div');
                piece.classList.add('piece', 'player1');
                piece.textContent = "X";
                square.appendChild(piece);
            }

            board.appendChild(square);
        }
    }
}

// Verifica se uma peça específica pode capturar
function canCapture(piece, row, col) {
    const currentPlayer = piece.classList.contains('player1') ? 1 : 2;
    const opponent = 3 - currentPlayer;
    const isQueen = piece.classList.contains('queen');

    if (!isQueen) {
        const captureDirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (const [dx, dy] of captureDirs) {
            const midRow = row + dx;
            const midCol = col + dy;
            const targetRow = row + 2 * dx;
            const targetCol = col + 2 * dy;

            const midSquare = document.querySelector(`[data-row="${midRow}"][data-col="${midCol}"]`);
            const targetSquare = document.querySelector(`[data-row="${targetRow}"][data-col="${targetCol}"]`);

            if (
                midSquare?.firstChild?.classList.contains(`player${opponent}`) &&
                targetSquare && !targetSquare.firstChild
            ) {
                return true;
            }
        }
    } else {
        const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (const [dx, dy] of directions) {
            let step = 1;
            let foundEnemy = false;

            while (true) {
                const r = row + dx * step;
                const c = col + dy * step;
                const sq = document.querySelector(`[data-row="${r}"][data-col="${c}"]`);

                if (!sq || !sq.classList.contains('dark')) break;

                if (sq.firstChild) {
                    if (sq.firstChild.classList.contains(`player${opponent}`)) {
                        if (foundEnemy) break;
                        foundEnemy = true;
                    } else break;
                } else {
                    if (foundEnemy) return true;
                }
                step++;
            }
        }
    }
    return false;
}

// Verifica se jogador tem alguma captura obrigatória no tabuleiro
function hasCaptureMoves(player) {
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            const piece = square?.firstChild;
            if (piece && piece.classList.contains(`player${player}`)) {
                if (canCapture(piece, row, col)) {
                    return true;
                }
            }
        }
    }
    return false;
}

function handleMove(e) {
    if (mustEndTurn || gameOver || playerId !== currentTurn) return;

    const target = e.target;

    if (target.classList.contains('piece') && target.classList.contains(`player${currentTurn}`)) {
        if (selectedPiece) selectedPiece.classList.remove('selected');
        selectedPiece = target;
        selectedPiece.classList.add('selected');
        highlightMoves(selectedPiece.parentElement);
    } else if (
        target.classList.contains('dark') &&
        selectedPiece &&
        !target.firstChild &&
        target.classList.contains('highlight')
    ) {
        document.querySelectorAll('.highlight').forEach(el => el.classList.remove('highlight'));

        const oldSquare = selectedPiece.parentElement;
        const oldRow = parseInt(oldSquare.dataset.row);
        const oldCol = parseInt(oldSquare.dataset.col);
        const newRow = parseInt(target.dataset.row);
        const newCol = parseInt(target.dataset.col);

        const mustCapture = hasCaptureMoves(currentTurn);
        const rowDiff = newRow - oldRow;
        const colDiff = newCol - oldCol;

        // Bloquear movimentos simples se há captura obrigatória
        if (mustCapture && !(Math.abs(rowDiff) === 2 && Math.abs(colDiff) === 2) && !selectedPiece.classList.contains('queen')) {
            showMessage("Você deve capturar uma peça quando possível!", true);
            return;
        }

        const moved = movePiece(oldRow, oldCol, newRow, newCol);

        if (moved) {
            const mensagem = `move ${oldRow} ${oldCol} ${newRow} ${newCol}\n`;
            console.log("Processando o envio:", mensagem);
            socket.send(mensagem);
        }
    }
}

// --- MovePiece atualizado com múltiplas capturas para peças comuns e damas ---
function movePiece(oldRow, oldCol, newRow, newCol) {
    const fromSquare = document.querySelector(`[data-row="${oldRow}"][data-col="${oldCol}"]`);
    const toSquare = document.querySelector(`[data-row="${newRow}"][data-col="${newCol}"]`);
    const piece = fromSquare.firstChild;

    if (!piece || toSquare.firstChild) return false;

    const rowDiff = newRow - oldRow;
    const colDiff = newCol - oldCol;
    const isQueen = piece.classList.contains('queen');

    // Movimento simples (sem captura) para peça comum
    if (!isQueen && Math.abs(rowDiff) === 1 && Math.abs(colDiff) === 1) {
        toSquare.appendChild(piece);
        checkPromotion(piece, newRow);
        endTurn();
        return true;
    }

    // Captura normal com múltiplas capturas para peça comum
    if (!isQueen && Math.abs(rowDiff) === 2 && Math.abs(colDiff) === 2) {
        const midRow = (oldRow + newRow) / 2;
        const midCol = (oldCol + newCol) / 2;
        const midSquare = document.querySelector(`[data-row="${midRow}"][data-col="${midCol}"]`);
        const midPiece = midSquare?.firstChild;

        if (midPiece && midPiece.classList.contains(`player${3 - currentTurn}`)) {
            midSquare.removeChild(midPiece);
            toSquare.appendChild(piece);
            updateScore();
            checkVictory();
            checkPromotion(piece, newRow);

            // 🔁 Mantém turno se ainda houver captura
            if (canCapture(piece, newRow, newCol)) {
                selectedPiece = piece;
                selectedPiece.classList.add('selected');
                highlightMoves(toSquare);
                return true;
            } else {
                endTurn();
                return true;
            }
        }
    }

    // Captura para dama com múltiplas capturas
    if (isQueen) {
        const steps = Math.abs(rowDiff);
        const dx = rowDiff / steps;
        const dy = colDiff / steps;
        let foundEnemy = false;
        let capturedSquare = null;

        for (let i = 1; i < steps; i++) {
            const checkRow = oldRow + dx * i;
            const checkCol = oldCol + dy * i;
            const checkSquare = document.querySelector(`[data-row="${checkRow}"][data-col="${checkCol}"]`);

            if (checkSquare.firstChild) {
                if (checkSquare.firstChild.classList.contains(`player${3 - currentTurn}`)) {
                    if (foundEnemy) return false; // não pode pular duas peças de uma vez
                    foundEnemy = true;
                    capturedSquare = checkSquare;
                } else {
                    return false; // encontrou peça amiga, movimento inválido
                }
            }
        }

        if (foundEnemy && capturedSquare) {
            capturedSquare.removeChild(capturedSquare.firstChild);
            toSquare.appendChild(piece);
            updateScore();
            checkVictory();
            checkPromotion(piece, newRow);

            // 🔁 Se ainda pode capturar, mantém turno e destaca movimentos
            if (canCapture(piece, newRow, newCol)) {
                selectedPiece = piece;
                selectedPiece.classList.add('selected');
                highlightMoves(toSquare);
                return true;
            } else {
                endTurn();
                return true;
            }
        } else if (!foundEnemy) {
            // Movimento normal da dama sem capturar
            toSquare.appendChild(piece);
            checkPromotion(piece, newRow);
            endTurn();
            return true;
        }
    }

    return false;
}
// --- Fim do movePiece atualizado ---

function applyRemoteMove(move) {
    movePiece(move.from.row, move.from.col, move.to.row, move.to.col);
}

function highlightMoves(square) {
    document.querySelectorAll('.highlight').forEach(el => el.classList.remove('highlight'));

    const row = parseInt(square.dataset.row);
    const col = parseInt(square.dataset.col);
    const isQueen = selectedPiece.classList.contains('queen');
    const isPlayer1 = selectedPiece.classList.contains('player1');
    const player = isPlayer1 ? 1 : 2;

    const mustCapture = hasCaptureMoves(player);

    if (!isQueen) {
        const captureDirections = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

        if (mustCapture) {
            captureDirections.forEach(([dx, dy]) => {
                const midRow = row + dx;
                const midCol = col + dy;
                const jumpRow = row + 2 * dx;
                const jumpCol = col + 2 * dy;

                const midSquare = document.querySelector(`[data-row="${midRow}"][data-col="${midCol}"]`);
                const targetSquare = document.querySelector(`[data-row="${jumpRow}"][data-col="${jumpCol}"]`);

                if (
                    midSquare?.firstChild &&
                    midSquare.firstChild.classList.contains(`player${3 - player}`) &&
                    targetSquare &&
                    !targetSquare.firstChild
                ) {
                    targetSquare.classList.add('highlight');
                }
            });
        } else {
            const moveDirections = isPlayer1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
            moveDirections.forEach(([dx, dy]) => {
                const newRow = row + dx;
                const newCol = col + dy;
                const moveSquare = document.querySelector(`[data-row="${newRow}"][data-col="${newCol}"]`);
                if (moveSquare && !moveSquare.firstChild) {
                    moveSquare.classList.add('highlight');
                }
            });

            captureDirections.forEach(([dx, dy]) => {
                const midRow = row + dx;
                const midCol = col + dy;
                const jumpRow = row + 2 * dx;
                const jumpCol = col + 2 * dy;

                const midSquare = document.querySelector(`[data-row="${midRow}"][data-col="${midCol}"]`);
                const targetSquare = document.querySelector(`[data-row="${jumpRow}"][data-col="${jumpCol}"]`);

                if (
                    midSquare?.firstChild &&
                    midSquare.firstChild.classList.contains(`player${3 - player}`) &&
                    targetSquare &&
                    !targetSquare.firstChild
                ) {
                    targetSquare.classList.add('highlight');
                }
            });
        }
        return;
    }

    const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    if (mustCapture) {
        directions.forEach(([dx, dy]) => {
            let step = 1;
            let foundEnemy = false;

            while (true) {
                const newRow = row + dx * step;
                const newCol = col + dy * step;
                const targetSquare = document.querySelector(`[data-row="${newRow}"][data-col="${newCol}"]`);

                if (!targetSquare || !targetSquare.classList.contains('dark')) break;

                if (!targetSquare.firstChild) {
                    if (foundEnemy) {
                        targetSquare.classList.add('highlight');
                    }
                } else {
                    const pieceOnPath = targetSquare.firstChild;

                    if (pieceOnPath.classList.contains(`player${3 - player}`)) {
                        if (foundEnemy) break;
                        foundEnemy = true;
                    } else {
                        break;
                    }
                }

                step++;
            }
        });
    } else {
        directions.forEach(([dx, dy]) => {
            let step = 1;
            let foundEnemy = false;

            while (true) {
                const newRow = row + dx * step;
                const newCol = col + dy * step;
                const targetSquare = document.querySelector(`[data-row="${newRow}"][data-col="${newCol}"]`);

                if (!targetSquare || !targetSquare.classList.contains('dark')) break;

                if (!targetSquare.firstChild) {
                    targetSquare.classList.add('highlight');
                } else {
                    const pieceOnPath = targetSquare.firstChild;

                    if (pieceOnPath.classList.contains(`player${3 - player}`)) {
                        if (foundEnemy) break;
                        foundEnemy = true;
                    } else {
                        break;
                    }
                }

                step++;
            }
        });
    }
}

function checkPromotion(piece, row) {
    if ((piece.classList.contains('player1') && row === 0) ||
        (piece.classList.contains('player2') && row === 7)) {
        piece.classList.add('queen');
        piece.textContent = "👑";
    }
}

function updateScore() {
    if (currentTurn === 1) {
        score1++;
        score1El.textContent = score1;
    } else {
        score2++;
        score2El.textContent = score2;
    }
}

function checkVictory() {
    const pieces = document.querySelectorAll('.piece');
    let player1Count = 0;
    let player2Count = 0;

    pieces.forEach(piece => {
        if (piece.classList.contains('player1')) player1Count++;
        if (piece.classList.contains('player2')) player2Count++;
    });

    if (player1Count === 0) {
        gameOver = true;
        showMessage("🏆 Jogador 2 venceu!", false);
        setTimeout(() => resetGame(), 2000);
    } else if (player2Count === 0) {
        gameOver = true;
        showMessage("🏆 Jogador 1 venceu!", false);
        setTimeout(() => resetGame(), 2000);
    }
}

function endTurn() {
    selectedPiece?.classList.remove('selected');
    selectedPiece = null;
}

function resetGame() {
    score1 = 0;
    score2 = 0;
    score1El.textContent = 0;
    score2El.textContent = 0;
    currentTurn = 1;
    mustEndTurn = false;
    gameOver = false;
    selectedPiece = null;
    boardState = null;
    createBoard();
    updateTurnDisplay();
}

// Inicializa o Tabuleiro
createBoard();
updateTurnDisplay();
