const btn = document.getElementById('btn-visualizar-fundo');
const header = document.querySelector('header');
const main = document.querySelector('main');
let fundoAtivo = false;

btn.onclick = function() {
    fundoAtivo = !fundoAtivo;
    if (fundoAtivo) {
        header.classList.remove('fade-in');
        main.classList.remove('fade-in');
        header.classList.add('fade-out');
        main.classList.add('fade-out');
        btn.textContent = 'Voltar';
    } else {
        header.classList.remove('fade-out');
        main.classList.remove('fade-out');
        header.classList.add('fade-in');
        main.classList.add('fade-in');
        btn.textContent = 'Visualizar Fundo';
    }
};