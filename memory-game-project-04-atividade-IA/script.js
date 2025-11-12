// VARIÁVEIS GLOBAIS
const nCards = 8;
let cards = []; // Este array será limpo a cada novo jogo/load
const attemptsSpan = document.getElementById('attempts');
const board = document.getElementById("board")

// Chave para salvar o jogo no localStorage
const CHAVE_SAVE_JOGO = 'jogoMemoriaSave';

// Variáveis de estado do jogo
let hasFlippedCard = false;
let lockBoard = false; 
let firstCard, secondCard;
let attempts = 0;
let matchedPairs = 0; 

// FUNÇÕES PRINCIPAIS DO JOGO (LÓGICA ORIGINAL)


 // Cria o elemento DOM para uma única carta.
 
function createCard(value) {
  const memoryCard = document.createElement("div");
  memoryCard.classList.add("memory-card");
  memoryCard.dataset.cardValue = value;

  const frontFace = document.createElement("div")
  frontFace.classList.add("front-face");
  const backFace = document.createElement("div")
  backFace.classList.add("back-face");

  const frontParagraph = document.createElement("p");
  const backParagraph = document.createElement("p");

  frontParagraph.textContent = value;
  backParagraph.textContent = "?";

  frontFace.appendChild(frontParagraph);
  backFace.appendChild(backParagraph);
  memoryCard.appendChild(frontFace);
  memoryCard.appendChild(backFace);

  return (memoryCard);
}


 // Lógica executada quando uma carta é clicada.
 
function flipCard() {
  if (lockBoard) return;
  if (this === firstCard) return;

  this.classList.add('flip'); 

  if (!hasFlippedCard) {
    hasFlippedCard = true;
    firstCard = this;
    return;
  }

  secondCard = this;
  hasFlippedCard = false; 

  checkForMatch();
}


 // Verifica se as duas cartas viradas formam um par.
 
function checkForMatch() {
  attempts++;
  attemptsSpan.textContent = attempts;

  let isMatch = firstCard.dataset.cardValue === secondCard.dataset.cardValue;

  isMatch ? disableCards() : unflipCards();
}


// Desabilita as cartas (se forem um par).
 
function disableCards() {
  firstCard.removeEventListener('click', flipCard);
  secondCard.removeEventListener('click', flipCard);

  matchedPairs++;
  if (matchedPairs === nCards) {
    setTimeout(endGame, 1000); 
  }

  resetBoard();
}


 // Vira as cartas de volta (se não forem um par).
 
function unflipCards() {
  lockBoard = true; 

  setTimeout(() => {
    firstCard.classList.remove('flip');
    secondCard.classList.remove('flip');

    resetBoard();
  }, 1500);
}


 // Reseta o estado do turno e aciona o auto-save.
 
function resetBoard() {
  // Reseta as variáveis de estado do turno
  [hasFlippedCard, lockBoard] = [false, false];
  [firstCard, secondCard] = [null, null];

  // Aciona o salvamento automático
  // Só salva se o jogo AINDA não tiver terminado
  if (matchedPairs !== nCards) {
    autoSalvarJogo();
  }
}


// FUNÇÕES DE FIM DE JOGO E RANKING (ENVIO PARA O PHP)


 // Executada quando o jogo termina.
 
function endGame() {
  lockBoard = true;
  
  // Limpa o save da partida atual, pois o jogo acabou
  limparJogoSalvo(); 

  const playerName = prompt(`Parabéns! Você completou o jogo em ${attempts} tentativas.\n\nDigite seu nome para salvar:`);

  if (playerName && playerName.trim() !== "") {
    // MÉTODO 2 (Ativado): Chamando a função do formulário oculto
    saveScoreByForm(playerName);
  } else {
    alert("Pontuação não salva. Reiniciando o jogo.");
    window.location.href = 'index.php?page=jogar';
  }
}

/**
 * MÉTODO 2: Salvar pontuação usando envio de Formulário Oculto
 */
function saveScoreByForm(playerName) {
  console.log("Enviando (Formulário Oculto):", playerName, attempts);

  // Preenche os campos ocultos (que já estão no seu HTML)
  document.getElementById('hiddenName').value = playerName;
  document.getElementById('hiddenAttempts').value = attempts;
  
  // Submete o formulário
  document.getElementById('scoreForm').submit();
}

// SEÇÃO DE PERSISTÊNCIA (localStorage)


// Tira uma "foto" (snapshot) do estado atual do jogo.
 
function getGameState() {
  const cardStates = cards.map(card => {
    return {
      value: card.dataset.cardValue,
      order: card.style.order,
      isFlipped: card.classList.contains('flip') 
    };
  });

  return {
    attempts: attempts,
    matchedPairs: matchedPairs,
    board: cardStates 
  };
}


// Salva o estado atual do jogo no localStorage (automaticamente).
 
function autoSalvarJogo() {
  const estadoDoJogo = getGameState();
  localStorage.setItem(CHAVE_SAVE_JOGO, JSON.stringify(estadoDoJogo));
  
  // Log silencioso para depuração (visível no F12)
  console.log("Jogo salvo automaticamente:", estadoDoJogo);
}

// Limpa o save do localStorage.
 
function limparJogoSalvo() {
  localStorage.removeItem(CHAVE_SAVE_JOGO);
  console.log("Save do jogo limpo.");
}

// Inicia um jogo do zero (quando não há save).
 
function iniciarNovoJogo() {
  console.log("Iniciando novo jogo...");
  
  // Limpa o tabuleiro e o array de cartas antes de criar novos
  board.innerHTML = '';
  cards = [];

  // 1. Limpa qualquer save antigo (garantia)
  limparJogoSalvo();

  // 2. Cria as cartas
  for (let i = 0; i < nCards; i++) {
    const newCard1 = createCard(i);
    const newCard2 = createCard(i);
    board.appendChild(newCard1);
    board.appendChild(newCard2);
    cards.push(newCard1);
    cards.push(newCard2);
  }

  // 3. Embaralha
  cards.forEach(card => {
    let randomPos = Math.floor(Math.random() * cards.length);
    card.style.order = randomPos;
  });

  // 4. Adiciona listeners
  cards.forEach(card => card.addEventListener('click', flipCard));
}


// Recria o tabuleiro e o estado do jogo a partir de dados salvos.
 
function carregarJogoSalvo(saveData) {
  console.log("Carregando jogo salvo...");

  // Limpa o tabuleiro e o array de cartas antes de carregar os salvos
  board.innerHTML = '';
  cards = [];

  // 1. Restaura variáveis globais
  attempts = saveData.attempts;
  matchedPairs = saveData.matchedPairs;
  attemptsSpan.textContent = attempts;

  // 2. Recria as cartas a partir do save
  saveData.board.forEach(cardState => {
    const newCard = createCard(cardState.value); 
    newCard.style.order = cardState.order;      
    
    if (cardState.isFlipped) {
      // Se estava virada (par encontrado),
      // adiciona a classe 'flip' e NÃO adiciona listener
      newCard.classList.add('flip');
    } else {
      // Se não estava virada, é uma carta jogável
      newCard.addEventListener('click', flipCard); 
    }
    
    board.appendChild(newCard);
    cards.push(newCard); // Adiciona ao array global
  });
}

// PONTO DE ENTRADA PRINCIPAL ("CÉREBRO" DO SCRIPT)

(function() {
  // 1. Tenta carregar dados salvos do localStorage
  const saveDataJSON = localStorage.getItem(CHAVE_SAVE_JOGO);

  if (saveDataJSON) {
    // Se encontrou um save, carrega o jogo
    carregarJogoSalvo(JSON.parse(saveDataJSON));
  } else {
    // Se não encontrou, inicia um novo jogo
    iniciarNovoJogo();
  }

  // O botão de salvar foi removido, pois o salvamento é automático.
})();