// server.js

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

// Lista de jogadores conectados
let players = [];

// Estado do jogo
let board = null; // matriz 8x8 com '.', 'x', 'o', 'X', 'O'
let currentTurn = 1; // 1 ou 2
let gameActive = false;

function createInitialBoard() {
	const b = Array.from({ length: 8 }, () => Array(8).fill('.'));
	for (let row = 0; row < 8; row++) {
		for (let col = 0; col < 8; col++) {
			const isDark = (row + col) % 2 === 0;
			if (!isDark) continue;
			if (row < 3) b[row][col] = 'o'; // Jogador 2 topo
			if (row > 4) b[row][col] = 'x'; // Jogador 1 baixo
		}
	}
	return b;
}

function serializeBoard(b) {
	return b.map(r => r.join('')).join('/');
}

function broadcast(raw) {
	wss.clients.forEach(client => {
		if (client.readyState === WebSocket.OPEN) client.send(raw);
	});
}

function sendState() {
	if (!board) return;
	broadcast(`state ${currentTurn} ${serializeBoard(board)}\n`);
}

function getPieceOwner(symbol) {
	if (symbol === 'x' || symbol === 'X') return 1;
	if (symbol === 'o' || symbol === 'O') return 2;
	return 0;
}

function inBounds(r, c) {
	return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function tryMoveSingle(fromR, fromC, toR, toC) {
	if (!inBounds(fromR, fromC) || !inBounds(toR, toC)) return { ok: false };
	const piece = board[fromR][fromC];
	if (piece === '.') return { ok: false };
	const owner = getPieceOwner(piece);
	if (owner !== currentTurn) return { ok: false };
	if (board[toR][toC] !== '.') return { ok: false };
	const dr = toR - fromR;
	const dc = toC - fromC;
	const absDr = Math.abs(dr);
	const absDc = Math.abs(dc);
	const isQueen = piece === 'X' || piece === 'O';

	// Movimento simples (sem captura)
	if (absDr === 1 && absDc === 1) {
		// direção válida para peça não-dama
		if (!isQueen) {
			if (owner === 1 && dr !== -1) return { ok: false };
			if (owner === 2 && dr !== 1) return { ok: false };
		}
		board[toR][toC] = piece;
		board[fromR][fromC] = '.';
		// promoção
		if (owner === 1 && toR === 0 && piece === 'x') board[toR][toC] = 'X';
		if (owner === 2 && toR === 7 && piece === 'o') board[toR][toC] = 'O';
		return { ok: true, captured: false };
	}

	// Captura simples (pulo de 2)
	if (absDr === 2 && absDc === 2) {
		const midR = (fromR + toR) / 2;
		const midC = (fromC + toC) / 2;
		const midPiece = board[midR][midC];
		if (midPiece === '.' || getPieceOwner(midPiece) === owner) return { ok: false };
		if (!isQueen) {
			if (owner === 1 && dr !== -2) return { ok: false };
			if (owner === 2 && dr !== 2) return { ok: false };
		}
		board[toR][toC] = piece;
		board[fromR][fromC] = '.';
		board[midR][midC] = '.';
		if (owner === 1 && toR === 0 && piece === 'x') board[toR][toC] = 'X';
		if (owner === 2 && toR === 7 && piece === 'o') board[toR][toC] = 'O';
		return { ok: true, captured: true };
	}

	// Movimento de dama em diagonal (com ou sem captura)
	if (isQueen && absDr === absDc) {
		let r = fromR + Math.sign(dr);
		let c = fromC + Math.sign(dc);
		let encountered = [];
		while (r !== toR && c !== toC) {
			const sym = board[r][c];
			if (sym !== '.') encountered.push({ r, c, sym });
			r += Math.sign(dr);
			c += Math.sign(dc);
		}
		if (board[toR][toC] !== '.') return { ok: false };
		if (encountered.length > 1) return { ok: false };
		if (encountered.length === 1) {
			if (getPieceOwner(encountered[0].sym) === owner) return { ok: false };
			board[encountered[0].r][encountered[0].c] = '.';
			board[toR][toC] = piece;
			board[fromR][fromC] = '.';
			return { ok: true, captured: true };
		}
		board[toR][toC] = piece;
		board[fromR][fromC] = '.';
		return { ok: true, captured: false };
	}

	return { ok: false };
}

function hasAnyMoves(player) {
	for (let r = 0; r < 8; r++) {
		for (let c = 0; c < 8; c++) {
			const piece = board[r][c];
			if (getPieceOwner(piece) !== player) continue;
			const isQueen = piece === 'X' || piece === 'O';
			const dirs = isQueen ? [[1,1],[1,-1],[-1,1],[-1,-1]] : (player === 1 ? [[-1,1],[-1,-1]] : [[1,1],[1,-1]]);
			for (const [dr, dc] of dirs) {
				const nr = r + dr;
				const nc = c + dc;
				if (inBounds(nr, nc) && board[nr][nc] === '.') return true;
			}
			for (const [dr, dc] of [[2,2],[2,-2],[-2,2],[-2,-2]]) {
				const nr = r + dr;
				const nc = c + dc;
				if (!inBounds(nr, nc)) continue;
				const midR = (r + nr) / 2;
				const midC = (c + nc) / 2;
				if (board[nr][nc] === '.' && getPieceOwner(board[midR][midC]) === (3 - player)) return true;
			}
		}
	}
	return false;
}

function hasCaptureAvailable(player) {
	for (let r = 0; r < 8; r++) {
		for (let c = 0; c < 8; c++) {
			const piece = board[r][c];
			if (getPieceOwner(piece) !== player) continue;
			const isQueen = piece === 'X' || piece === 'O';
			if (!isQueen) {
				// Para peças comuns, verificar todas as direções de captura
				for (const [dr, dc] of [[2,2],[2,-2],[-2,2],[-2,-2]]) {
					const nr = r + dr;
					const nc = c + dc;
					if (!inBounds(nr, nc)) continue;
					const midR = (r + nr) / 2;
					const midC = (c + nc) / 2;
					if (board[nr][nc] === '.' && getPieceOwner(board[midR][midC]) === (3 - player)) return true;
				}
			} else {
				// Para damas, verificar capturas em todas as direções
				for (const [sdr, sdc] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
					let step = 1;
					let foundEnemy = false;
					while (true) {
						const nr = r + sdr * step;
						const nc = c + sdc * step;
						if (!inBounds(nr, nc)) break;
						const sym = board[nr][nc];
						if (sym === '.') {
							if (foundEnemy) return true;
						} else {
							if (getPieceOwner(sym) === (3 - player)) {
								if (foundEnemy) break;
								foundEnemy = true;
							} else break;
						}
						step++;
					}
				}
			}
		}
	}
	return false;
}

function wouldCapture(fromR, fromC, toR, toC) {
	if (!inBounds(fromR, fromC) || !inBounds(toR, toC)) return false;
	const piece = board[fromR][fromC];
	const owner = getPieceOwner(piece);
	if (!owner) return false;
	const dr = toR - fromR;
	const dc = toC - fromC;
	const absDr = Math.abs(dr);
	const absDc = Math.abs(dc);
	const isQueen = piece === 'X' || piece === 'O';
	if (!isQueen) return absDr === 2 && absDc === 2;
	if (absDr !== absDc) return false;
	let r = fromR + Math.sign(dr);
	let c = fromC + Math.sign(dc);
	let encountered = 0;
	while (r !== toR && c !== toC) {
		const sym = board[r][c];
		if (sym !== '.') {
			if (getPieceOwner(sym) === (3 - owner)) encountered++;
			else return false;
			if (encountered > 1) return false;
		}
		r += Math.sign(dr);
		c += Math.sign(dc);
	}
	return encountered === 1;
}

wss.on('connection', function connection(ws) {
	if (players.length >= 2) {
		ws.send('error Jogo cheio\n');
		ws.close();
		return;
	}

	players.push(ws);
	const playerId = players.indexOf(ws) + 1;
	ws.send(`init ${playerId}\n`);
	broadcast(`announce ${playerId}\n`);

	// Inicia jogo quando 2 conectados
	if (players.length === 2 && !gameActive) {
		board = createInitialBoard();
		currentTurn = 1;
		gameActive = true;
		sendState();
	}

	ws.on('message', function incoming(message) {
		const text = message.toString().trim();
		if (!text) return;
		console.log('Mensagem recebida:', text);
		const [cmd, ...args] = text.split(' ');

		// Identifica jogador emissor
		const senderId = players.indexOf(ws) + 1;

		if (cmd === 'chat') {
			broadcast(`chat ${senderId}: ${args.join(' ')}\n`);
			return;
		}

		if (!gameActive) {
			ws.send('error Jogo não está ativo\n');
			return;
		}

		if (senderId !== currentTurn) {
			ws.send('error Não é o seu turno\n');
			return;
		}

		if (cmd === 'move') {
			if (args.length !== 4) {
				ws.send('error Uso: move x1 y1 x2 y2\n');
				return;
			}
			const [x1, y1, x2, y2] = args.map(n => parseInt(n, 10));
			
			// Captura obrigatória: se há captura disponível, recusar movimento sem captura
			if (hasCaptureAvailable(currentTurn) && !wouldCapture(x1, y1, x2, y2)) {
				ws.send('error Captura obrigatória disponível\n');
				return;
			}
			
			const res = tryMoveSingle(x1, y1, x2, y2);
			if (!res.ok) {
				ws.send('error Movimento inválido\n');
				return;
			}
			
			broadcast(`move ${x1} ${y1} ${x2} ${y2}\n`);
			
			// Sempre passa o turno após movimento
			currentTurn = 3 - currentTurn;
			sendState();
			
			// Verifica fim de jogo
			const hasX = board.flat().some(ch => ch === 'x' || ch === 'X');
			const hasO = board.flat().some(ch => ch === 'o' || ch === 'O');
			if (!hasX || !hasO || !hasAnyMoves(currentTurn)) {
				const winner = hasX && !hasO ? 1 : (!hasX && hasO ? 2 : (3 - currentTurn));
				broadcast(`win ${winner}\n`);
				gameActive = false;
			}
			return;
		}

		if (cmd === 'multi') {
			if (args.length < 4 || args.length % 2 !== 0) {
				ws.send('error Uso: multi x1 y1 x2 y2 [x3 y3 ...]\n');
				return;
			}
			
			const coords = args.map(n => parseInt(n, 10));
			let ok = true;
			let capturedCount = 0;
			
			// Verificar se a sequência é válida
			for (let i = 0; i < coords.length - 2; i += 2) {
				const r1 = coords[i], c1 = coords[i+1];
				const r2 = coords[i+2], c2 = coords[i+3];
				
				// Verificar se é uma captura válida
				if (Math.abs(r2 - r1) !== 2 || Math.abs(c2 - c1) !== 2) {
					ok = false;
					break;
				}
				
				const res = tryMoveSingle(r1, c1, r2, c2);
				if (!res.ok || !res.captured) { 
					ok = false; 
					break; 
				}
				capturedCount++;
			}
			
			if (!ok) {
				ws.send('error Sequência inválida\n');
				return;
			}
			
			broadcast(`multi ${args.join(' ')}\n`);
			currentTurn = 3 - currentTurn;
			sendState();
			
			// Verifica fim de jogo
			const hasX = board.flat().some(ch => ch === 'x' || ch === 'X');
			const hasO = board.flat().some(ch => ch === 'o' || ch === 'O');
			if (!hasX || !hasO || !hasAnyMoves(currentTurn)) {
				const winner = hasX && !hasO ? 1 : (!hasX && hasO ? 2 : (3 - currentTurn));
				broadcast(`win ${winner}\n`);
				gameActive = false;
			}
			return;
		}

		if (cmd === 'end') {
			broadcast('end\n');
			gameActive = false;
			return;
		}

		ws.send('error Comando desconhecido\n');
	});

	ws.on('close', () => {
		players = players.filter(p => p !== ws);
		broadcast('end\n');
		board = null;
		currentTurn = 1;
		gameActive = false;
	});
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});

