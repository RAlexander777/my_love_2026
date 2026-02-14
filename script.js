const container = document.getElementById('puzzle-container');
const winScreen = document.getElementById('win-screen');
const root = document.documentElement; // Para cambiar variables CSS
const thumbnails = document.querySelectorAll('.thumb');

const gridSize = 3;
let tiles = [];
let emptyPos = 8;
let isDragging = false;
let startX, startY, currentTile;
let tileSize; 

// Lista de tus fotos
const images = ['1.jpg', '2.jpg', '3.jpg', '4.jpg'];
let currentImageIndex = 0;

const levelsData = [
    {
        message: "Eres mi complemento, la pieza del rompecabezas que encaja justo en mi corazón.",
        color: "#ffc8dd" 
    },
    {
        message: "Lamento no poder estar ahora a tu lado, pero sentir tus besos y caricias es lo que anhelo a diario.",
        color: "#bde0fe" 
    },
    {
        message: "Espero poder seguir recorriendo este cruel pero emocionante camino de la vida junto a tí.",
        color: "#cdb4db"
    },
    {
        message: "Gracias por aceptarme como fuí, y por ayudarme a ser lo que soy ahora, te amo.",
        color: "#ccffcc" 
    }
];

function init() {
    tileSize = container.clientWidth / gridSize;
    container.innerHTML = '';
    tiles = [];
    
    // Crear piezas
    for (let i = 0; i < gridSize * gridSize - 1; i++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        
        const row = Math.floor(i / gridSize);
        const col = i % gridSize;
        tile.style.backgroundPosition = `${col * 50}% ${row * 50}%`;
        
        const tileData = {
            element: tile,
            currentPos: i,
            correctPos: i,
            x: col * tileSize,
            y: row * tileSize
        };
        
        tiles.push(tileData);
        container.appendChild(tile);
        updateTileVisual(tileData); // Función visual del código anterior
        
        tile.addEventListener('touchstart', handleStart, {passive: false});
        tile.addEventListener('mousedown', handleStart);
    }
    
    emptyPos = 8;
    
    // Listeners globales (igual que antes)
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove, {passive: false});
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('resize', () => {
        tileSize = container.clientWidth / gridSize;
        tiles.forEach(t => updateTileVisual(t));
    });

    updateLetterDetails(0); 
    setTimeout(scramble, 500);
}

// --- NUEVAS FUNCIONES DE IMAGEN ---

function selectImage(index) {
    if (index === currentImageIndex) return;
    
    currentImageIndex = index;
    
    // 1. Actualizar imagen del puzzle
    root.style.setProperty('--bg-image', `url('${images[index]}')`);
    
    // 2. ACTUALIZACIÓN: Configurar la carta y el sobre para este nivel
    updateLetterDetails(index);
    
    // 3. Actualizar galería
    thumbnails.forEach((thumb, i) => {
        if (i === index) thumb.classList.add('active');
        else thumb.classList.remove('active');
    });
    
    winScreen.classList.remove('visible');
    scramble();
}

function updateLetterDetails(index) {
    const data = levelsData[index];
    const letterText = document.querySelector('.letter-content p');
    
    // Seleccionamos las rutas de los SVGs (las partes blancas externas)
    const bodyPath = document.querySelector('.envelope-body path');
    const flapPath = document.querySelector('.envelope-flap path');
    // Mantenemos la base por si quieres un color de forro interno diferente
    const envelopeBase = document.querySelector('.envelope-base');
    
    if (letterText) letterText.innerText = data.message;

    // Aplicamos el color pastel a las partes externas del sobre
    if (bodyPath) bodyPath.style.fill = data.color;
    if (flapPath) flapPath.style.fill = data.color;
    
    // Opcional: El forro interior puede ser blanco para que resalte la carta
    if (envelopeBase) envelopeBase.style.backgroundColor = "#ffffff"; 
}

function nextPhoto() {
    let nextIndex = currentImageIndex + 1;
    if (nextIndex >= images.length) nextIndex = 0; // Volver al inicio
    selectImage(nextIndex);
}

function restartGame() {
    winScreen.classList.remove('visible');
    scramble();
}

// Esta función es el corazón del movimiento suave
function updateTileVisual(tileData, offsetX = 0, offsetY = 0) {
    // Calculamos la posición base según la cuadrícula
    const col = tileData.currentPos % gridSize;
    const row = Math.floor(tileData.currentPos / gridSize);
    
    tileData.x = col * tileSize;
    tileData.y = row * tileSize;

    // Aplicamos transform. Si hay offsetX/Y (arrastre), se suma.
    // translate3d activa la aceleración por hardware en móviles.
    tileData.element.style.transform = `translate3d(${tileData.x + offsetX}px, ${tileData.y + offsetY}px, 0)`;
}

function handleStart(e) {
    if (winScreen.classList.contains('visible')) return;
    const target = e.target;
    currentTile = tiles.find(t => t.element === target);
    
    if (!currentTile || !canMove(currentTile.currentPos)) return;

    isDragging = true;
    currentTile.element.classList.add('dragging');
    
    const clientX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
    const clientY = e.type.includes('mouse') ? e.clientY : e.touches[0].clientY;
    
    startX = clientX;
    startY = clientY;
    
    e.preventDefault();
}

function handleMove(e) {
    if (!isDragging || !currentTile) return;
    
    const clientX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
    const clientY = e.type.includes('mouse') ? e.clientY : e.touches[0].clientY;
    
    const diffX = clientX - startX;
    const diffY = clientY - startY;
    
    // Restricción de movimiento (solo eje válido y límite de 1 celda)
    const emptyRow = Math.floor(emptyPos / gridSize);
    const emptyCol = emptyPos % gridSize;
    const currentRow = Math.floor(currentTile.currentPos / gridSize);
    const currentCol = currentTile.currentPos % gridSize;
    
    let moveX = 0;
    let moveY = 0;
    
    // Lógica para bloquear el movimiento al eje correcto y máximo 1 celda
    if (currentRow === emptyRow) { // Mismo fila, mover horizontal
        if (emptyCol < currentCol) moveX = Math.max(-tileSize, Math.min(0, diffX));
        else moveX = Math.max(0, Math.min(tileSize, diffX));
    } else if (currentCol === emptyCol) { // Misma columna, mover vertical
        if (emptyRow < currentRow) moveY = Math.max(-tileSize, Math.min(0, diffY));
        else moveY = Math.max(0, Math.min(tileSize, diffY));
    }
    
    // Actualizamos visualmente con el desplazamiento manual
    updateTileVisual(currentTile, moveX, moveY);
}

function handleEnd(e) {
    if (!isDragging || !currentTile) return;
    
    isDragging = false;
    currentTile.element.classList.remove('dragging');
    
    // Leer posición actual del transform para ver dónde soltó
    const style = window.getComputedStyle(currentTile.element);
    const matrix = new DOMMatrix(style.transform);
    const currentX = matrix.m41; // Translate X actual
    const currentY = matrix.m42; // Translate Y actual
    
    // Distancia movida desde el origen de la celda
    const movedX = currentX - currentTile.x;
    const movedY = currentY - currentTile.y;
    
    // Si movió más de la mitad del tamaño de la celda, completamos el cambio
    if (Math.abs(movedX) > tileSize / 2 || Math.abs(movedY) > tileSize / 2) {
        // INTERCAMBIO LÓGICO
        const tempPos = currentTile.currentPos;
        currentTile.currentPos = emptyPos;
        emptyPos = tempPos;
        checkWin();
    }
    
    // IMPORTANTE: Ya sea que cambió de sitio o que regresó al original:
    // llamamos a updateTileVisual SIN offsets.
    // Gracias a la transición CSS, la pieza se deslizará suavemente 
    // desde donde el dedo la dejó hasta el centro exacto de la cuadrícula.
    updateTileVisual(currentTile);
    
    currentTile = null;
}

function canMove(pos) {
    const row = Math.floor(pos / gridSize);
    const col = pos % gridSize;
    const emptyRow = Math.floor(emptyPos / gridSize);
    const emptyCol = emptyPos % gridSize;
    return Math.abs(row - emptyRow) + Math.abs(col - emptyCol) === 1;
}

function scramble() {
    winScreen.classList.remove('visible');
    container.classList.add('shuffling'); 
    
    let moves = 0;
    const totalMoves = 60; // Hacemos más movimientos porque ahora son más efectivos
    
    // Guardamos la posición anterior del hueco para no volver a ella inmediatamente
    let lastEmptyPos = -1;

    const interval = setInterval(() => {
        // 1. Buscamos todas las piezas que se pueden mover al hueco
        const movableTiles = tiles.filter(t => canMove(t.currentPos));
        
        // 2. FILTRO INTELIGENTE: Excluimos la que nos haría volver atrás
        // Si mover esta pieza pondría el hueco en 'lastEmptyPos', no la elijas.
        let candidates = movableTiles.filter(t => t.currentPos !== lastEmptyPos);
        
        // Caso de borde: Si estamos en una esquina y solo hay 1 movimiento posible (volver atrás),
        // estamos obligados a hacerlo para no bloquearnos.
        if (candidates.length === 0) {
            candidates = movableTiles;
        }

        // 3. Elegimos una al azar de los candidatos válidos
        const randomTile = candidates[Math.floor(Math.random() * candidates.length)];
        
        // Guardamos dónde está el hueco AHORA antes de moverlo (será la posición prohibida en el sig. turno)
        lastEmptyPos = emptyPos;

        // Intercambio lógico
        const tempPos = randomTile.currentPos;
        randomTile.currentPos = emptyPos;
        emptyPos = tempPos;
        
        // Actualización visual
        updateTileVisual(randomTile);
        
        moves++;
        
        if (moves >= totalMoves) {
            clearInterval(interval);
            setTimeout(() => {
                container.classList.remove('shuffling');
            }, 100); 
        }
    }, 50); // Velocidad rápida
}

function checkWin() {
    const isWin = tiles.every(t => t.currentPos === t.correctPos);
    if (isWin) setTimeout(() => winScreen.classList.add('visible'), 300);
}

window.addEventListener('resize', () => {
    tileSize = container.clientWidth / gridSize;
    tiles.forEach(t => updateTileVisual(t));
});

const bgContainer = document.getElementById('bg-effects');

const heartSVG = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
</svg>
`;

function createHeart() {
    const heartDiv = document.createElement('div');
    heartDiv.classList.add('heart-item');
    // Insertamos el SVG dentro del div
    heartDiv.innerHTML = heartSVG;

    // --- Parámetros Aleatorios ---

    const startLeft = Math.random() * 100;
    
    // Escala: Un poco más grandes ahora que son solo contorno (0.8 a 2.0)
    const scale = Math.random() * 1.2 + 0.8;

    // NUEVO: Velocidad mucho más lenta (entre 15 y 25 segundos)
    const duration = Math.random() * 10 + 15;

    // NUEVO: Inclinación aleatoria entre -45 grados (izq) y +45 grados (der)
    const tilt = Math.random() * 90 - 45;

    // Desenfoque sutil
    const blurAmount = Math.random() * 2 + 0.5;

    // --- Aplicar Estilos ---
    heartDiv.style.left = `${startLeft}%`;
    // Pasamos las variables al CSS
    heartDiv.style.setProperty('--heart-scale', scale);
    heartDiv.style.setProperty('--fall-duration', `${duration}s`);
    heartDiv.style.setProperty('--rotation-tilt', `${tilt}deg`);
    
    heartDiv.style.filter = `blur(${blurAmount}px)`;

    bgContainer.appendChild(heartDiv);

    // Limpieza (tiempo de duración + un pequeño margen)
    setTimeout(() => {
        heartDiv.remove();
    }, duration * 1000 + 500);
}

// Generar uno nuevo cada 800ms (un poco más espaciados ahora que caen lento)
setInterval(createHeart, 800);

const letterScene = document.getElementById('letter-scene');
const sticker = document.querySelector('.sticker');
const flap = document.querySelector('.envelope-flap');
const finalLetter = document.getElementById('final-letter');
const flapContainer = document.querySelector('.envelope-flap-container');

let isStickerRemoved = false;
let isEnvelopeOpen = false;

// 1. Modificar checkWin para mostrar el sobre
function checkWin() {
    const isWin = tiles.every(t => t.currentPos === t.correctPos);
    if (isWin) {
        // En lugar del mensaje simple, mostramos la escena de la carta
        setTimeout(() => {
            letterScene.classList.add('visible');
        }, 500);
    }
}

function removeSticker(event) {
    // IMPORTANTE: Detiene que el click pase al padre (el sobre)
    if (event) event.stopPropagation(); 
    
    if (isStickerRemoved) return;
    
    sticker.classList.add('removed');
    isStickerRemoved = true;
    
    // Reproducir sonido si tuvieras
}

function openEnvelope() {
    if (!isStickerRemoved) {
        sticker.style.transform = "translateX(-50%) scale(1.3)";
        setTimeout(() => sticker.style.transform = "translateX(-50%) scale(1)", 200);
        return;
    }
    
    if (isEnvelopeOpen) return;
    
    document.querySelector('.envelope-flap-container').classList.add('open');
    isEnvelopeOpen = true;

    // CAMBIO: Al abrir, hacemos que la carta asome un poco para invitar a sacarla
    finalLetter.style.transform = "translateY(20px)";
    
    burstHearts();
    enableLetterDrag();
}
// 4. Efecto de corazones saliendo
function burstHearts() {
    const container = document.querySelector('.envelope-wrapper');
    
    for(let i=0; i<15; i++) {
        setTimeout(() => {
            const heart = document.createElement('div');
            heart.classList.add('floating-heart');
            heart.innerHTML = '❤️'; // O usa un SVG pixelado si prefieres
            
            // Posición aleatoria cerca del centro
            const left = 50 + (Math.random() * 40 - 20);
            heart.style.left = `${left}%`;
            heart.style.top = '50%';
            
            container.appendChild(heart);
            
            // Eliminar después de la animación
            setTimeout(() => heart.remove(), 2000);
        }, i * 100);
    }
}

// 5. Lógica para deslizar la carta (Touch y Click)
function enableLetterDrag() {
    let startY = 0;
    const actions = document.getElementById('letter-actions');

    const handlePull = () => {
        finalLetter.classList.add('pulled');
        actions.classList.remove('hidden');
        createHeart(); // Un poco de confeti extra
    };

    finalLetter.addEventListener('click', handlePull);

    finalLetter.addEventListener('touchstart', (e) => startY = e.touches[0].clientY);
    finalLetter.addEventListener('touchend', (e) => {
        if (startY - e.changedTouches[0].clientY > 50) handlePull();
    });
}

function closeLetterAndRestart() {
    // 1. Escondemos la escena primero
    letterScene.classList.remove('visible');
    
    // 2. Esperamos a que termine la transición de salida (0.5s) para resetear
    setTimeout(() => {
        resetEnvelope();
        restartGame(); // Esto mezcla el puzzle actual
    }, 500);
}

function closeLetterAndNext() {
    // 1. Escondemos la escena
    letterScene.classList.remove('visible');
    
    // 2. Reseteamos y pasamos a la siguiente foto
    setTimeout(() => {
        resetEnvelope();
        nextPhoto(); // Esto cambia la foto y los colores del sobre
    }, 500);
}

// Función auxiliar para resetear el sobre visualmente
function resetEnvelope() {
    // Reseteo de flags lógicos
    isStickerRemoved = false;
    isEnvelopeOpen = false;
    
    // Reseteo visual de clases CSS
    sticker.classList.remove('removed');
    document.querySelector('.envelope-flap-container').classList.remove('open');
    finalLetter.classList.remove('pulled');
    
    // Devolvemos la carta a su posición oculta bajo el sobre
    finalLetter.style.transform = "translateY(110px)";
    
    // Ocultamos los botones de la carta para la próxima vez
    document.getElementById('letter-actions').classList.add('hidden');
}

function showLetter() {
    // Si tienes música, aquí podrías activarla también
    letterScene.classList.add('visible');
}

init();