import getApiAddress from "serverAddress";

// Chamada à API de administração; o JWT é incluído pelo AuthContext.
export default async function requisicao(caminho, { method = "GET", corpo } = {}) {
  const resposta = await fetch(`${getApiAddress().database}${caminho}`, {
    method,
    headers: corpo ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok || dados.status !== "ok") {
    throw new Error(dados.mensagem || `Erro ${resposta.status}`);
  }
  return dados;
}

export function parametros(filtros) {
  const busca = new URLSearchParams();
  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== "" && valor !== null && valor !== undefined) busca.set(chave, valor);
  });
  const texto = busca.toString();
  return texto ? `?${texto}` : "";
}
