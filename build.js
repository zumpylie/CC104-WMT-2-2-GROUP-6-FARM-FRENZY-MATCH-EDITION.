const animals = ["🐮", "🐷", "🐔", "🐑", "🐴", "🦆"];
const gameBoard = document.getElementById("gameBoard");
const movesDisplay = document.getElementById("moves");
const matchesDisplay = document.getElementById("matches");
const scoreDisplay = document.getElementById("score");
const timeDisplay = document.getElementById("time");
const completionSummary = document.getElementById("completionSummary");
const completionBackdrop = document.getElementById("completionBackdrop");
const completionCloseButton = document.getElementById("completionCloseButton");
const retryButton = document.getElementById("retryButton");
const winnerNameDisplay = document.getElementById("winnerName");
const finalScoreDisplay = document.getElementById("finalScore");
const finalMovesDisplay = document.getElementById("finalMoves");
const finalTimeDisplay = document.getElementById("finalTime");
const saveMessage = document.getElementById("saveMessage");
const rankMessage = document.getElementById("rankMessage");
const mainMenu = document.getElementById("mainMenu");
const gameScreen = document.getElementById("gameScreen");
const playerForm = document.getElementById("playerForm");
const playerNameInput = document.getElementById("playerName");
const menuMessage = document.getElementById("menuMessage");
const leaderboardList = document.getElementById("leaderboardList");
const leaderboardEmpty = document.getElementById("leaderboardEmpty");
const leaderboard = document.getElementById("leaderboard");
const leaderboardBackdrop = document.getElementById("leaderboardBackdrop");
const leaderboardBackButton = document.getElementById("leaderboardBackButton");
const menuLeaderboardButton = document.getElementById("menuLeaderboardButton");
const gameLeaderboardButton = document.getElementById("gameLeaderboardButton");
const menuButton = document.getElementById("menuButton");
const restartButton = document.getElementById("restartButton");

const leaderboardStorageKey = "farmFrenzyLeaderboard";
const leaderboardLimit = 10;
const rankLabels = ["🥇", "🥈", "🥉"];

function compareEntries(first, second) {
    return second.score - first.score || first.time - second.time || first.moves - second.moves;
}

let flippedCards = [];
let moves = 0;
let matches = 0;
let score = 0;
let playerName = "";
let gameCompleted = false;
let locked = false;
let elapsedSeconds = 0;
let timerStartedAt;
let timerInterval;
let mismatchTimeout;

function calculateScore() {
    return Math.max(0, matches * 10 - Math.floor(elapsedSeconds / 5));
}

function getLeaderboard() {
    try {
        const savedEntries = window.localStorage.getItem(leaderboardStorageKey);
        if (!savedEntries) {
            return [];
        }

        const entries = JSON.parse(savedEntries);
        if (!Array.isArray(entries)) {
            throw new Error("Leaderboard data is not a list.");
        }

        return entries.filter((entry) =>
            entry &&
            typeof entry.name === "string" &&
            Number.isFinite(entry.score) &&
            Number.isFinite(entry.time) &&
            Number.isFinite(entry.moves)
        );
    } catch (error) {
        console.error("Could not read the Farm Frenzy leaderboard.", error);
        menuMessage.textContent = "The saved leaderboard could not be read.";
        return [];
    }
}

function renderLeaderboard() {
    leaderboardList.replaceChildren();
    const entries = getLeaderboard()
        .sort(compareEntries)
        .slice(0, leaderboardLimit);

    leaderboardEmpty.hidden = entries.length > 0;
    entries.forEach((entry, index) => {
        const row = document.createElement("li");
        const rank = rankLabels[index] ?? `${index + 1}.`;
        row.append(document.createTextNode(`${rank} ${entry.name}`));
        const result = document.createElement("span");
        result.textContent = `${entry.score} pts · ${formatTime(entry.time)}`;
        row.appendChild(result);
        leaderboardList.appendChild(row);
    });
}

function toggleLeaderboard() {
    if (leaderboard.hidden) {
        openLeaderboard();
    } else {
        closeLeaderboard();
    }
}

function openLeaderboard() {
    renderLeaderboard();
    leaderboardBackdrop.hidden = false;
    leaderboard.hidden = false;
    [menuLeaderboardButton, gameLeaderboardButton].forEach((button) => {
        button.setAttribute("aria-expanded", "true");
    });
    leaderboardBackButton.focus();
}

function closeLeaderboard() {
    leaderboardBackdrop.hidden = true;
    leaderboard.hidden = true;
    [menuLeaderboardButton, gameLeaderboardButton].forEach((button) => {
        button.setAttribute("aria-expanded", "false");
    });
}

function closeCompletionSummary() {
    completionBackdrop.hidden = true;
    completionSummary.hidden = true;
}

function showRankMessage(rankIndex) {
    if (rankIndex === 0) {
        rankMessage.textContent = "🏆 Congratulations! You're the top scorer!";
    } else if (rankIndex > 0 && rankIndex < leaderboardLimit) {
        rankMessage.textContent = `🎉 Congratulations! You made the leaderboard at #${rankIndex + 1}!`;
    } else {
        rankMessage.textContent = "";
    }
}

function saveLeaderboardEntry() {
    if (gameCompleted) {
        return;
    }

    const newEntry = { name: playerName, score, time: elapsedSeconds, moves };
    const entries = getLeaderboard();
    entries.push(newEntry);
    entries.sort(compareEntries);
    const rankIndex = entries.indexOf(newEntry);
    const topEntries = entries.slice(0, leaderboardLimit);

    try {
        window.localStorage.setItem(leaderboardStorageKey, JSON.stringify(topEntries));
        gameCompleted = true;
        menuMessage.textContent = "";
        showRankMessage(rankIndex);
        renderLeaderboard();
    } catch (error) {
        console.error("Could not save the Farm Frenzy leaderboard entry.", error);
        gameCompleted = true;
        saveMessage.textContent = "Your score could not be saved to the leaderboard.";
    }
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${remainingSeconds}`;
}

function updateTime() {
    elapsedSeconds = Math.floor((Date.now() - timerStartedAt) / 1000);
    timeDisplay.textContent = formatTime(elapsedSeconds);
    score = calculateScore();
    scoreDisplay.textContent = score;
}

function stopTimer() {
    window.clearInterval(timerInterval);
    timerInterval = undefined;
}

function shuffle(items) {
    for (let index = items.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
    }

    return items;
}

function startGame() {
    const enteredName = playerNameInput.value.trim();
    if (!enteredName) {
        menuMessage.textContent = "Please enter your name before playing.";
        playerNameInput.focus();
        return;
    }

    playerName = enteredName;
    playerNameInput.value = playerName;
    menuMessage.textContent = "";
    mainMenu.hidden = true;
    gameScreen.hidden = false;
    window.clearTimeout(mismatchTimeout);
    stopTimer();
    flippedCards = [];
    moves = 0;
    matches = 0;
    score = 0;
    gameCompleted = false;
    elapsedSeconds = 0;
    timerStartedAt = undefined;
    locked = false;

    movesDisplay.textContent = moves;
    matchesDisplay.textContent = matches;
    scoreDisplay.textContent = score;
    timeDisplay.textContent = formatTime(elapsedSeconds);
    closeCompletionSummary();
    saveMessage.textContent = "";
    rankMessage.textContent = "";
    gameBoard.replaceChildren();

    shuffle([...animals, ...animals]).forEach((animal, index) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "card";
        const inner = document.createElement("span");
        inner.className = "card-inner";
        const back = document.createElement("span");
        back.className = "card-face card-back";
        back.textContent = "❓";
        const front = document.createElement("span");
        front.className = "card-face card-front";
        front.textContent = animal;
        inner.append(back, front);
        card.appendChild(inner);
        card.dataset.animal = animal;
        card.dataset.index = index;
        card.setAttribute("aria-label", `Hidden card ${index + 1}`);
        card.setAttribute("aria-pressed", "false");
        card.addEventListener("click", () => flipCard(card));
        gameBoard.appendChild(card);
    });
}

function showMainMenu() {
    window.clearTimeout(mismatchTimeout);
    stopTimer();
    locked = false;
    gameScreen.hidden = true;
    mainMenu.hidden = false;
}

function flipCard(card) {
    if (locked || card.disabled || card.classList.contains("flipped")) {
        return;
    }

    if (timerStartedAt === undefined) {
        timerStartedAt = Date.now();
        timerInterval = window.setInterval(updateTime, 1000);
    }

    card.classList.add("flipped");
    card.setAttribute("aria-label", card.dataset.animal);
    card.setAttribute("aria-pressed", "true");
    flippedCards.push(card);

    if (flippedCards.length !== 2) {
        return;
    }

    moves++;
    movesDisplay.textContent = moves;

    const [firstCard, secondCard] = flippedCards;
    if (firstCard.dataset.animal === secondCard.dataset.animal) {
        [firstCard, secondCard].forEach((matchedCard) => {
            matchedCard.classList.add("flipped", "matched");
            matchedCard.setAttribute("aria-label", `Matched ${matchedCard.dataset.animal}`);
            matchedCard.setAttribute("aria-pressed", "true");
            matchedCard.disabled = true;
        });
        matches++;
        updateTime();
        matchesDisplay.textContent = matches;
        flippedCards = [];

        if (matches === animals.length) {
            updateTime();
            stopTimer();
            winnerNameDisplay.textContent = playerName;
            finalScoreDisplay.textContent = `${score} points`;
            finalMovesDisplay.textContent = String(moves);
            finalTimeDisplay.textContent = formatTime(elapsedSeconds);
            completionBackdrop.hidden = false;
            completionSummary.hidden = false;
            saveLeaderboardEntry();
            completionCloseButton.focus();
        }

        return;
    }

    locked = true;
    mismatchTimeout = window.setTimeout(() => {
        [firstCard, secondCard].forEach((unmatchedCard) => {
            unmatchedCard.classList.remove("flipped");
            unmatchedCard.setAttribute("aria-label", `Hidden card ${Number(unmatchedCard.dataset.index) + 1}`);
            unmatchedCard.setAttribute("aria-pressed", "false");
        });

        flippedCards = [];
        locked = false;
    }, 900);
}

playerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    startGame();
});
menuButton.addEventListener("click", showMainMenu);
restartButton.addEventListener("click", startGame);
menuLeaderboardButton.addEventListener("click", toggleLeaderboard);
gameLeaderboardButton.addEventListener("click", toggleLeaderboard);
leaderboardBackButton.addEventListener("click", closeLeaderboard);
completionCloseButton.addEventListener("click", closeCompletionSummary);
retryButton.addEventListener("click", startGame);
leaderboardBackdrop.addEventListener("click", (event) => {
    if (event.target === leaderboardBackdrop) {
        closeLeaderboard();
    }
});
completionBackdrop.addEventListener("click", (event) => {
    if (event.target === completionBackdrop) {
        closeCompletionSummary();
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !leaderboard.hidden) {
        closeLeaderboard();
    }
    if (event.key === "Escape" && !completionSummary.hidden) {
        closeCompletionSummary();
    }
});
renderLeaderboard();