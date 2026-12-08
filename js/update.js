// Avisa o app quando há uma versão nova do service worker esperando, e a ativa quando a usuária pede.

let registration = null;

export async function register(dotNetRef) {
    if (!('serviceWorker' in navigator)) return;

    registration = await navigator.serviceWorker.ready;

    const notify = () => dotNetRef.invokeMethodAsync('OnUpdateAvailable');
    // Sem controller é a primeira visita (ou recarga forçada): não há "versão anterior" a atualizar.
    const hasController = () => navigator.serviceWorker.controller !== null;

    const watch = worker => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && hasController()) notify();
        });
    };

    if (registration.waiting && hasController()) notify();
    watch(registration.installing);
    registration.addEventListener('updatefound', () => watch(registration.installing));
}

export function applyUpdate() {
    const waiting = registration ? registration.waiting : null;
    if (!waiting) {
        // Outra aba já ativou a versão nova: basta recarregar.
        window.location.reload();
        return;
    }

    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    waiting.postMessage({ type: 'SKIP_WAITING' });
}
