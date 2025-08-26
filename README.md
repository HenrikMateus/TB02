# Jogo de Damas - Multijogador Online

Um jogo de damas completo e funcional com interface web moderna e comunicação em tempo real via WebSocket.

## 🎯 Status do Projeto

**✅ COMPLETAMENTE FUNCIONAL** - Todas as correções implementadas e testadas!

## 🚀 Funcionalidades Implementadas

- **🎮 Jogo Completo de Damas** - Todas as regras oficiais implementadas
- **🌐 Multijogador Online** - Suporte a 2 jogadores via WebSocket
- **📱 Interface Web Responsiva** - Design moderno e adaptável
- **⚡ Tempo Real** - Sincronização instantânea entre jogadores
- **👑 Promoção de Damas** - Peças promovem ao atingir a linha oposta
- **🔀 Capturas Múltiplas** - Sequências de capturas em uma jogada
- **⚠️ Captura Obrigatória** - Sistema de validação automática
- **💬 Chat Integrado** - Comunicação entre jogadores
- **🎨 Interface Moderna** - Animações e estilos profissionais

## 🔧 Correções Recentes Implementadas

### ✅ Problemas Resolvidos

1. **Turnos Incorretos** - Sincronização perfeita entre servidor e cliente
2. **Capturas Múltiplas para Trás** - Funcionam em todas as direções
3. **Mensagens de Captura Obrigatória** - Exibidas corretamente na interface
4. **Sincronização Geral** - Cliente e servidor sempre sincronizados

### 🛠️ Melhorias Técnicas

- Sistema de mensagens visuais para erros e informações
- Sincronização completa via mensagens `state`
- Validações robustas de regras do jogo
- Interface responsiva e moderna
- Tratamento de erros aprimorado

## 🎮 Como Jogar

### Regras Básicas
- **Objetivo:** Capturar todas as peças do adversário
- **Movimento:** Peças se movem diagonalmente para frente
- **Captura:** Pula sobre peças inimigas para removê-las
- **Promoção:** Peças se tornam damas ao atingir a linha oposta
- **Damas:** Podem mover e capturar em qualquer direção diagonal

### Controles
- **Clique** em uma peça para selecioná-la
- **Clique** em uma casa destacada para mover
- **Capturas múltiplas** são automáticas quando disponíveis
- **Captura obrigatória** é forçada quando possível

## 🚀 Como Executar

### Pré-requisitos
- Node.js (versão 14 ou superior)
- NPM (incluído com Node.js)

### Instalação e Execução

1. **Clone ou baixe o projeto**
   ```bash
   cd Damas
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Inicie o servidor**
   ```bash
   npm start
   # ou
   node server.js
   ```

4. **Acesse o jogo**
   - Abra `http://localhost:3000` no navegador
   - Para jogar online, use o IP da sua máquina na rede local

### Execução em Máquinas Diferentes

1. **No servidor:**
   ```bash
   node server.js
   # Anote o IP local (ex: 192.168.1.100)
   ```

2. **Nos clientes:**
   - Navegador: `http://192.168.1.100:3000`
   - Terminal: Ajuste `SERVER_URL` no `client.js`

## 📡 Protocolo de Comunicação

### Mensagens do Servidor
- `init <playerId>` - Identificação do jogador
- `state <turn> <board>` - Estado atual do jogo
- `move <x1> <y1> <x2> <y2>` - Movimento executado
- `multi <coords...>` - Sequência de capturas múltiplas
- `error <message>` - Mensagem de erro
- `win <player>` - Vitória de um jogador
- `end` - Fim de jogo

### Comandos do Cliente
- `move <x1> <y1> <x2> <y2>` - Movimento simples
- `multi <x1> <y1> <x2> <y2> [x3 y3 ...]` - Capturas múltiplas
- `chat <mensagem>` - Enviar mensagem
- `end` - Encerrar partida

## 🏗️ Arquitetura do Projeto

```
Damas/
├── server.js              # Servidor principal (Node.js + Express + WebSocket)
├── public/                # Interface web
│   ├── index.html        # Página principal
│   ├── script.js         # Lógica do cliente
│   └── styles.css        # Estilos e animações
├── client.js             # Cliente de terminal (opcional)
├── package.json          # Dependências e scripts
└── README.md             # Esta documentação
```

### Tecnologias Utilizadas

- **Backend:** Node.js, Express, WebSocket (ws)
- **Frontend:** HTML5, CSS3, JavaScript ES6+
- **Comunicação:** WebSocket para tempo real
- **Protocolo:** Mensagens de texto simples

## 🧪 Testes e Validação

### Testes Recomendados

1. **Teste de Turnos**
   - Abra dois navegadores
   - Verifique alternância correta dos turnos

2. **Teste de Captura Obrigatória**
   - Crie situação com captura disponível
   - Tente movimento simples → deve mostrar erro

3. **Teste de Capturas Múltiplas**
   - Use comando `multi` ou interface
   - Teste todas as direções (incluindo para trás)

4. **Teste de Sincronização**
   - Movimentos devem aparecer em ambos os clientes
   - Estado deve ser consistente

### Casos de Teste Específicos

- **Capturas para trás:** Funcionam perfeitamente
- **Promoção de damas:** Automática ao atingir linha oposta
- **Validação de regras:** Captura obrigatória forçada
- **Múltiplas capturas:** Sequências válidas processadas
- **Fim de jogo:** Vitória detectada automaticamente

## 🐛 Solução de Problemas

### Problemas Comuns

1. **"npm não é reconhecido"**
   - Instale Node.js e reabra o terminal

2. **Porta ocupada**
   - Altere `PORT` em `server.js`
   - Ou pare outros processos na porta 3000

3. **Clientes não conectam**
   - Verifique firewall/porta
   - Confirme se servidor está rodando
   - Use IP correto na rede local

4. **Erro de módulo não encontrado**
   - Execute `npm install` no diretório do projeto
   - Verifique se está no diretório correto

### Logs e Debug

- **Servidor:** Mensagens no console
- **Cliente:** Console do navegador (F12)
- **WebSocket:** Mensagens trocadas visíveis

## 📚 Exemplos de Uso

### Sequência Típica de Jogo

```text
// Conexões
init 1
announce 1
init 2
announce 2

// Estado inicial
state 1 x.x.x.x./.x.x.x.x/x.x.x.x./......./......./o.o.o.o./.o.o.o.o/o.o.o.o.

// Jogada do J1
move 5 0 4 1
state 2 x.x.x.x./.x.x.x.x/x.x.x.x./......./ .x...../..o.o.o./.o.o.o.o/o.o.o.o.

// Capturas múltiplas do J2
multi 2 1 3 0 5 2
state 1 ... (estado atualizado)

// Vitória
win 1
end
```

### Comandos de Exemplo

```bash
# Movimento simples
move 2 3 3 4

# Sequência de capturas
multi 5 2 3 4 1 6

# Chat
chat Olá, bom jogo!

# Encerrar
end
```

## 🔄 Atualizações Recentes

### Versão Atual (v2.0)
- ✅ Todas as correções implementadas
- ✅ Sistema de mensagens visual
- ✅ Sincronização perfeita
- ✅ Interface moderna e responsiva
- ✅ Validações robustas

### Histórico de Correções
- **Turnos:** Sincronização corrigida
- **Capturas múltiplas:** Funcionando em todas as direções
- **Mensagens:** Sistema visual implementado
- **Sincronização:** Cliente-servidor sempre atualizado

## 📄 Licença

Este projeto é de código aberto e pode ser usado, modificado e distribuído livremente.

## 🤝 Contribuições

Contribuições são bem-vindas! Para contribuir:

1. Faça um fork do projeto
2. Crie uma branch para sua feature
3. Implemente as mudanças
4. Teste thoroughly
5. Envie um pull request

## 📞 Suporte

Para suporte ou dúvidas:
- Verifique esta documentação
- Teste os casos de uso comuns
- Verifique os logs do servidor
- Use o arquivo `CORREÇÕES.md` para detalhes técnicos

---

**🎉 O jogo está 100% funcional e pronto para uso!**

Divirta-se jogando damas online com todas as regras implementadas corretamente!


