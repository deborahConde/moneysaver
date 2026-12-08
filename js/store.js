// Guarda o documento do app no IndexedDB: banco "moneysaver", uma object store "kv" (chave -> texto).
// Cada operação abre e fecha a própria conexão: assim uma conexão encerrada pelo iOS em segundo plano
// nunca fica guardada. Qualquer falha rejeita a Promise e vira exceção no C#.

const DATABASE_NAME = 'moneysaver';
const STORE_NAME = 'kv';

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DATABASE_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('Não foi possível abrir o IndexedDB.'));
        request.onblocked = () => reject(new Error('A abertura do IndexedDB foi bloqueada.'));
    });
}

// Resolve só quando a transação termina ("complete"), isto é, depois de a gravação ser confirmada.
async function runTransaction(mode, operation) {
    const database = await openDatabase();
    try {
        return await new Promise((resolve, reject) => {
            const transaction = database.transaction(STORE_NAME, mode);
            const request = operation(transaction.objectStore(STORE_NAME));
            transaction.oncomplete = () => resolve(request.result);
            transaction.onabort = () => reject(transaction.error ?? new Error('A transação do IndexedDB foi cancelada.'));
        });
    } finally {
        database.close();
    }
}

export async function getItem(key) {
    const value = await runTransaction('readonly', store => store.get(key));
    return value ?? null;
}

export async function setItem(key, value) {
    await runTransaction('readwrite', store => store.put(value, key));
}

export async function removeItem(key) {
    await runTransaction('readwrite', store => store.delete(key));
}

export async function requestPersistence() {
    if (!navigator.storage || typeof navigator.storage.persist !== 'function') return false;
    return await navigator.storage.persist();
}
