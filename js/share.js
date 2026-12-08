// Entrega o arquivo de backup: menu de compartilhar do iPhone com .json, depois com .txt, depois download.
// Responde com uma palavra: "shared", "downloaded", "cancelled", "retry" ou "unsupported".
// "cancelled" é quando a pessoa fecha o menu de compartilhar: nesse caso não se tenta mais nada.
// "retry" é o iPhone recusando o menu (NotAllowedError, sem gesto válido): nada foi entregue e NÃO se cai para o
// download, para a pessoa tocar de novo em vez de achar que o backup foi feito.

const TITLE = 'Backup do MoneySaver';

// Devolve "shared", "cancelled", "retry" ou null quando este formato não pôde ser compartilhado (tenta-se o próximo).
async function tryShare(file) {
    if (typeof navigator.share !== 'function') return null;
    if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) return null;

    try {
        await navigator.share({ files: [file], title: TITLE });
        return 'shared';
    } catch (error) {
        if (error && error.name === 'AbortError') return 'cancelled';
        if (error && error.name === 'NotAllowedError') return 'retry';
        return null;
    }
}

function download(file) {
    try {
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return true;
    } catch (error) {
        return false;
    }
}

export async function share(fileName, json) {
    let jsonFile;
    let textFile;
    try {
        jsonFile = new File([json], fileName, { type: 'application/json' });
        const textName = fileName.replace(/\.json$/i, '') + '.txt';
        textFile = new File([json], textName, { type: 'text/plain' });
    } catch (error) {
        return 'unsupported';
    }

    const asJson = await tryShare(jsonFile);
    if (asJson) return asJson;

    const asText = await tryShare(textFile);
    if (asText) return asText;

    return download(jsonFile) ? 'downloaded' : 'unsupported';
}
