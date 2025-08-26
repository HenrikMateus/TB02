const WebSocket = require('ws');
const readline = require('readline');
const chalk = require('chalk');

// Configurações
const SERVER_URL = 'ws://localhost:3000'; // Altere para o IP do servidor se necessário
const PROTOCOL_COMMANDS = ['move', 'multi', 'chat', 'end'];

// Cria interface de leitura do terminal
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: chalk.blue('DAMAS> ')
});

// Conecta ao servidor WebSocket
const ws = new WebSocket(SERVER_URL);

// Estado do client
let playerId = null;
let currentTurn = 1;
let board = null; // string serializada ou matriz para render

// Configura handlers do WebSocket
ws.on('open', () => {
  console.log(chalk.green('Conectado ao servidor de Damas'));
  console.log(chalk.yellow('Aguardando identificação do jogador...'));
  rl.prompt();
});

ws.on('message', (data) => {
  const message = data.toString().trim();
  const [command, ...args] = message.split(' ');

  switch(command) {
    case 'init':
      playerId = parseInt(args[0]);
      console.log(chalk.green(`Você é o Jogador ${playerId}`));
      break;
      
    case 'announce':
      console.log(chalk.yellow(`Jogador ${args[0]} conectado`));
      break;
      
    case 'state': {
      // state <turn> <rows...>
      currentTurn = parseInt(args[0]);
      const serialized = args[1];
      board = serialized.split('/').map(row => row.split(''));
      renderBoard(board);
      break;
    }

    case 'move':
      const [x1, y1, x2, y2] = args.map(Number);
      console.log(chalk.cyan(`Peça movida de (${x1},${y1}) para (${x2},${y2})`));
      break;
      
    case 'multi':
      const moves = [];
      for (let i = 0; i < args.length; i += 2) {
        moves.push(`(${args[i]},${args[i+1]})`);
      }
      console.log(chalk.cyan(`Múltipla captura: ${moves.join(' → ')}`));
      break;
      
    case 'win':
      console.log(chalk.bold.green(`\nJogador ${args[0]} venceu o jogo!\n`));
      rl.close();
      break;
      
    case 'error':
      console.log(chalk.red(`Erro: ${args.join(' ')}`));
      break;
      
    case 'end':
      console.log(chalk.yellow('\nPartida encerrada pelo servidor'));
      rl.close();
      break;
      
    default:
      console.log(chalk.gray(`Servidor: ${message}`));
  }
  
  // Atualiza prompt com informação de turno
  if (command === 'move' || command === 'multi') {
    currentTurn = 3 - currentTurn; // Alterna entre 1 e 2
  }
  
  updatePrompt();
});

ws.on('close', () => {
  console.log(chalk.yellow('\nConexão com o servidor encerrada'));
  rl.close();
});

ws.on('error', (err) => {
  console.error(chalk.red(`Erro de conexão: ${err.message}`));
  process.exit(1);
});

// Atualiza o prompt com informações do jogador e turno
function updatePrompt() {
  const turnInfo = currentTurn === playerId ? chalk.green('(SEU TURNO)') : chalk.gray('(AGUARDANDO)');
  rl.setPrompt(chalk.blue(`DAMAS [J${playerId}] ${turnInfo}> `));
  rl.prompt();
}

function renderBoard(b) {
  if (!b) return;
  const header = '   0 1 2 3 4 5 6 7';
  console.log('\n' + chalk.bold(header));
  for (let r = 0; r < 8; r++) {
    let line = `${r}  `;
    for (let c = 0; c < 8; c++) {
      const ch = b[r][c];
      let cell = ch;
      if (ch === '.') cell = chalk.gray('.');
      if (ch === 'x') cell = chalk.hex('#ff6600')('x');
      if (ch === 'X') cell = chalk.hex('#ff6600').bold('X');
      if (ch === 'o') cell = chalk.hex('#0066ff')('o');
      if (ch === 'O') cell = chalk.hex('#0066ff').bold('O');
      line += cell + ' ';
    }
    console.log(line);
  }
  console.log('');
}

// Handler para comandos do terminal
rl.on('line', (input) => {
  const trimmedInput = input.trim();
  if (!trimmedInput) {
    rl.prompt();
    return;
  }

  // Comando especial para ajuda
  if (trimmedInput === 'help') {
    showHelp();
    rl.prompt();
    return;
  }

  // Verifica se é um comando do protocolo
  const [command] = trimmedInput.split(' ');
  if (PROTOCOL_COMMANDS.includes(command)) {
    ws.send(trimmedInput + '\n'); // Envia com quebra de linha conforme protocolo
  } else {
    console.log(chalk.red(`Comando inválido. Digite 'help' para ver os comandos disponíveis.`));
  }

  rl.prompt();
}).on('close', () => {
  console.log(chalk.yellow('Terminal client encerrado'));
  process.exit(0);
});

// Mostra ajuda dos comandos
function showHelp() {
  console.log(chalk.bold('\nComandos disponíveis:'));
  console.log(chalk.green('  move x1 y1 x2 y2') + ' - Move uma peça de (x1,y1) para (x2,y2)');
  console.log(chalk.green('  multi x1 y1 x2 y2 [x3 y3...]') + ' - Sequência de capturas múltiplas');
  console.log(chalk.green('  chat mensagem') + ' - Envia uma mensagem de chat');
  console.log(chalk.green('  end') + ' - Encerra a partida (se permitido)');
  console.log(chalk.green('  help') + ' - Mostra esta ajuda\n');
  console.log(chalk.yellow('Exemplos:'));
  console.log('  move 2 3 3 4');
  console.log('  multi 5 2 3 4 1 6');
  console.log('  chat Olá, como vai?\n');
}

// Inicia o client
console.log(chalk.bold('Terminal Client para Jogo de Damas'));
console.log(chalk.gray(`Conectando ao servidor em ${SERVER_URL}...`));