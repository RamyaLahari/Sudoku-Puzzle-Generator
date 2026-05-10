const boardElement = document.getElementById("board");
const difficultyElement = document.getElementById("difficulty");
const statusElement = document.getElementById("status");
const mistakesElement = document.getElementById("mistakes");

const emptyCounts = {
  easy: 36,
  medium: 45,
  hard: 52,
  expert: 58
};

let puzzle = [];
let solution = [];
let startingPuzzle = [];
let selectedCell = null;
let mistakes = 0;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeEmptyBoard() {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function canPlace(board, row, col, value) {
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === value || board[i][col] === value) {
      return false;
    }
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (board[r][c] === value) {
        return false;
      }
    }
  }

  return true;
}

function fillBoard(board) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        for (const value of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
          if (canPlace(board, row, col, value)) {
            board[row][col] = value;
            if (fillBoard(board)) {
              return true;
            }
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function cloneBoard(board) {
  return board.map(row => [...row]);
}

function findEmptyCell(board) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        return [row, col];
      }
    }
  }
  return null;
}

function countSolutions(board, limit = 2) {
  const emptyCell = findEmptyCell(board);
  if (!emptyCell) {
    return 1;
  }

  const [row, col] = emptyCell;
  let count = 0;

  for (let value = 1; value <= 9; value++) {
    if (canPlace(board, row, col, value)) {
      board[row][col] = value;
      count += countSolutions(board, limit);
      board[row][col] = 0;

      if (count >= limit) {
        return count;
      }
    }
  }

  return count;
}

function generatePuzzle(difficulty) {
  const solved = makeEmptyBoard();
  fillBoard(solved);

  const playable = cloneBoard(solved);
  let cellsToRemove = emptyCounts[difficulty];
  const positions = shuffle(Array.from({ length: 81 }, (_, index) => index));

  for (const position of positions) {
    if (cellsToRemove === 0) {
      break;
    }

    const row = Math.floor(position / 9);
    const col = position % 9;
    const removedValue = playable[row][col];
    playable[row][col] = 0;

    if (countSolutions(cloneBoard(playable)) === 1) {
      cellsToRemove--;
    } else {
      playable[row][col] = removedValue;
    }
  }

  return { playable, solved };
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const cell = document.createElement("input");
      cell.className = "cell";
      cell.type = "text";
      cell.inputMode = "numeric";
      cell.maxLength = 1;
      cell.dataset.row = row;
      cell.dataset.col = col;
      cell.setAttribute("role", "gridcell");
      cell.setAttribute("aria-label", `Row ${row + 1}, column ${col + 1}`);

      if (puzzle[row][col] !== 0) {
        cell.value = puzzle[row][col];
      }

      if (startingPuzzle[row][col] !== 0) {
        cell.classList.add("given");
        cell.readOnly = true;
      }

      cell.addEventListener("focus", () => selectCell(cell));
      cell.addEventListener("click", () => selectCell(cell));
      cell.addEventListener("input", event => updateCell(event, cell));
      cell.addEventListener("keydown", event => moveSelection(event, cell));

      boardElement.appendChild(cell);
    }
  }
}

function selectCell(cell) {
  selectedCell = cell;
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  const value = cell.value;

  document.querySelectorAll(".cell").forEach(item => {
    const itemRow = Number(item.dataset.row);
    const itemCol = Number(item.dataset.col);
    const sameBox = Math.floor(itemRow / 3) === Math.floor(row / 3) &&
      Math.floor(itemCol / 3) === Math.floor(col / 3);

    item.classList.toggle("selected", item === cell);
    item.classList.toggle("related", item !== cell && (itemRow === row || itemCol === col || sameBox));
    item.classList.toggle("same", value !== "" && item.value === value);
  });
}

function updateCell(event, cell) {
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  const value = event.target.value.replace(/[^1-9]/g, "");

  cell.value = value;
  puzzle[row][col] = value === "" ? 0 : Number(value);
  cell.classList.remove("hint");

  if (value !== "" && Number(value) !== solution[row][col]) {
    mistakes++;
    cell.classList.add("invalid");
    setStatus("That number does not fit.", "error");
  } else {
    cell.classList.remove("invalid");
    setStatus("Keep going.", "");
  }

  mistakesElement.textContent = `Mistakes: ${mistakes}`;
  selectCell(cell);
  checkWin();
}

function moveSelection(event, cell) {
  const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  if (!keys.includes(event.key)) {
    return;
  }

  event.preventDefault();
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  const next = {
    ArrowUp: [Math.max(0, row - 1), col],
    ArrowDown: [Math.min(8, row + 1), col],
    ArrowLeft: [row, Math.max(0, col - 1)],
    ArrowRight: [row, Math.min(8, col + 1)]
  }[event.key];

  document.querySelector(`[data-row="${next[0]}"][data-col="${next[1]}"]`).focus();
}

function setStatus(message, className) {
  statusElement.textContent = message;
  statusElement.className = className;
}

function checkBoard() {
  let hasEmpty = false;
  let hasError = false;

  document.querySelectorAll(".cell").forEach(cell => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const value = puzzle[row][col];
    const invalid = value !== 0 && value !== solution[row][col];

    hasEmpty = hasEmpty || value === 0;
    hasError = hasError || invalid;
    cell.classList.toggle("invalid", invalid);
  });

  if (hasError) {
    setStatus("Some cells need another look.", "error");
  } else if (hasEmpty) {
    setStatus("No mistakes so far.", "");
  } else {
    setStatus("Solved. Beautiful work.", "win");
  }
}

function checkWin() {
  const solved = puzzle.every((row, rowIndex) =>
    row.every((value, colIndex) => value === solution[rowIndex][colIndex])
  );

  if (solved) {
    setStatus("Solved. Beautiful work.", "win");
  }
}

function giveHint() {
  const emptyCells = [];
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (puzzle[row][col] === 0) {
        emptyCells.push([row, col]);
      }
    }
  }

  if (emptyCells.length === 0) {
    checkBoard();
    return;
  }

  const [row, col] = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  puzzle[row][col] = solution[row][col];

  const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
  cell.value = solution[row][col];
  cell.classList.add("hint");
  cell.focus();
  setStatus("Hint added.", "");
  checkWin();
}

function resetPuzzle() {
  puzzle = cloneBoard(startingPuzzle);
  mistakes = 0;
  mistakesElement.textContent = "Mistakes: 0";
  setStatus("Puzzle reset.", "");
  renderBoard();
}

function solvePuzzle() {
  puzzle = cloneBoard(solution);
  setStatus("Solution shown.", "win");
  renderBoard();
}

function startGame() {
  const generated = generatePuzzle(difficultyElement.value);
  puzzle = generated.playable;
  solution = generated.solved;
  startingPuzzle = cloneBoard(puzzle);
  mistakes = 0;
  mistakesElement.textContent = "Mistakes: 0";
  setStatus("New puzzle ready.", "");
  renderBoard();
}

document.getElementById("newGame").addEventListener("click", startGame);
document.getElementById("checkBoard").addEventListener("click", checkBoard);
document.getElementById("hint").addEventListener("click", giveHint);
document.getElementById("reset").addEventListener("click", resetPuzzle);
document.getElementById("solve").addEventListener("click", solvePuzzle);

document.querySelectorAll(".number-pad button").forEach(button => {
  button.addEventListener("click", () => {
    if (!selectedCell || selectedCell.readOnly) {
      return;
    }

    const number = button.dataset.number;
    selectedCell.value = number === "0" ? "" : number;
    selectedCell.dispatchEvent(new Event("input", { bubbles: true }));
    selectedCell.focus();
  });
});

startGame();
