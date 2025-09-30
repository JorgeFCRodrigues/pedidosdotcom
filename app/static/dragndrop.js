let draggedCard = null;
let dropIndicator = document.createElement('div');
dropIndicator.className = 'drop-indicator';

document.querySelectorAll('.card-pedido').forEach(card => {
    card.addEventListener('dragstart', function (e) {
        draggedCard = card;
        e.dataTransfer.setData('text/plain', card.id);
        card.classList.add('dragging');
        setTimeout(() => card.style.display = 'none', 0); // Esconde o card durante drag
    });
    card.addEventListener('dragend', function () {
        card.classList.remove('dragging');
        card.style.display = '';
        draggedCard = null;
        if (dropIndicator.parentNode) dropIndicator.parentNode.removeChild(dropIndicator);
    });
});

document.querySelectorAll('.coluna-status').forEach(coluna => {
    const lista = coluna.querySelector('.lista-pedidos');

    // Dragover na coluna para aceitar drop quando vazio
    coluna.addEventListener('dragover', function (e) {
        e.preventDefault();
        coluna.classList.add('over');
        // Se UL está vazio, insere o indicador
        if (lista.children.length === 0 && dropIndicator.parentNode !== lista) {
            lista.appendChild(dropIndicator);
        }
    });

    // Dragover no UL para posicionar indicador entre cards
    lista.addEventListener('dragover', function (e) {
        e.preventDefault();
        coluna.classList.add('over');
        const targetList = e.target.closest('.lista-pedidos');
        if (targetList !== lista) return;
        const afterElement = getDragAfterElement(lista, e.clientY);

        if (lista.children.length === 0) {
            if (dropIndicator.parentNode !== lista) {
                lista.appendChild(dropIndicator);
            }
        } else if (
            dropIndicator.parentNode !== lista ||
            (afterElement && dropIndicator.nextSibling !== afterElement) ||
            (!afterElement && dropIndicator !== lista.lastChild)
        ) {
            if (dropIndicator.parentNode) dropIndicator.parentNode.removeChild(dropIndicator);
            if (afterElement) {
                lista.insertBefore(dropIndicator, afterElement);
            } else {
                lista.appendChild(dropIndicator);
            }
        }
    });

    coluna.addEventListener('dragleave', function (e) {
        coluna.classList.remove('over');
        if (dropIndicator.parentNode) dropIndicator.parentNode.removeChild(dropIndicator);
    });

    lista.addEventListener('dragleave', function (e) {
        if (!e.relatedTarget || !e.relatedTarget.closest('.lista-pedidos')) {
            coluna.classList.remove('over');
            if (dropIndicator.parentNode) dropIndicator.parentNode.removeChild(dropIndicator);
        }
    });

    coluna.addEventListener('drop', function (e) {
        e.preventDefault();
        coluna.classList.remove('over');
        if (dropIndicator.parentNode) dropIndicator.parentNode.removeChild(dropIndicator);
        const cardId = e.dataTransfer.getData('text/plain');
        const card = document.getElementById(cardId);
        lista.appendChild(card);
        card.setAttribute('data-status', coluna.id);
        card.classList.add('pulse');
        setTimeout(() => card.classList.remove('pulse'), 400);
    });

    lista.addEventListener('drop', function (e) {
        e.preventDefault();
        coluna.classList.remove('over');
        if (dropIndicator.parentNode) dropIndicator.parentNode.removeChild(dropIndicator);
        const cardId = e.dataTransfer.getData('text/plain');
        const card = document.getElementById(cardId);
        const afterElement = getDragAfterElement(lista, e.clientY);
        if (afterElement) {
            lista.insertBefore(card, afterElement);
        } else {
            lista.appendChild(card);
        }
        card.setAttribute('data-status', coluna.id);
        card.classList.add('pulse');
        setTimeout(() => card.classList.remove('pulse'), 400);
    });
});

// Função para encontrar o elemento após o qual inserir
function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.card-pedido:not(.dragging)')];
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: -Infinity }).element;
}