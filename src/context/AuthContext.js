import PropTypes from "prop-types";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import getApiAddress from "serverAddress";

const CHAVE_TOKEN = "superar_token";

// Ordem hierárquica dos papéis: cada um herda as permissões dos anteriores.
export const PAPEIS = ["usuario", "supervisor", "gerente", "administrador"];

export const ROTULOS_PAPEL = {
  usuario: "Usuário",
  supervisor: "Supervisor",
  gerente: "Gerente",
  administrador: "Administrador",
};

export const ROTULOS_VINCULO = {
  aluno: "Discente",
  docente: "Docente",
  tae: "TAE",
};

export function temPapel(usuario, papelMinimo) {
  if (!usuario) return false;
  if (!papelMinimo) return true;
  return PAPEIS.indexOf(usuario.papel) >= PAPEIS.indexOf(papelMinimo);
}

function enderecosApi() {
  const { database } = getApiAddress();
  // O dashboard ainda chama http://localhost:5000 diretamente.
  return [database, "http://localhost:5000"].filter(Boolean);
}

function ehRequisicaoDaApi(url) {
  return enderecosApi().some((base) => url.startsWith(base));
}

let tokenAtual = localStorage.getItem(CHAVE_TOKEN);
let aoExpirar = () => {};
let interceptadorInstalado = false;

// Acrescenta o JWT a toda chamada para a API sem alterar cada tela.
function instalarInterceptador() {
  if (interceptadorInstalado) return;
  interceptadorInstalado = true;
  const fetchOriginal = window.fetch.bind(window);

  window.fetch = async (recurso, opcoes = {}) => {
    const url = typeof recurso === "string" ? recurso : recurso.url;
    if (!tokenAtual || !ehRequisicaoDaApi(url) || url.endsWith("/auth/login")) {
      return fetchOriginal(recurso, opcoes);
    }
    const headers = new Headers(
      opcoes.headers || (recurso instanceof Request ? recurso.headers : {})
    );
    headers.set("Authorization", `Bearer ${tokenAtual}`);
    const resposta = await fetchOriginal(recurso, { ...opcoes, headers });
    if (resposta.status === 401) aoExpirar();
    return resposta;
  };
}

instalarInterceptador();

const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [token, setToken] = useState(tokenAtual);
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(Boolean(tokenAtual));

  const definirToken = useCallback((novoToken) => {
    tokenAtual = novoToken;
    if (novoToken) localStorage.setItem(CHAVE_TOKEN, novoToken);
    else localStorage.removeItem(CHAVE_TOKEN);
    setToken(novoToken);
  }, []);

  const logout = useCallback(() => {
    definirToken(null);
    setUsuario(null);
  }, [definirToken]);

  useEffect(() => {
    aoExpirar = logout;
  }, [logout]);

  const recarregarUsuario = useCallback(async () => {
    if (!tokenAtual) {
      setCarregando(false);
      return;
    }
    try {
      const resposta = await fetch(`${getApiAddress().database}/auth/me`);
      const dados = await resposta.json();
      if (resposta.ok && dados.status === "ok") setUsuario(dados.usuario);
      else logout();
    } catch (erro) {
      console.error("Erro ao carregar o usuário:", erro);
    } finally {
      setCarregando(false);
    }
  }, [logout]);

  useEffect(() => {
    recarregarUsuario();
  }, [recarregarUsuario]);

  const login = useCallback(
    async (matricula, senha) => {
      const resposta = await fetch(`${getApiAddress().database}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matricula, senha }),
      });
      const dados = await resposta.json().catch(() => ({}));
      if (!resposta.ok || dados.status !== "ok") {
        throw new Error(dados.mensagem || "Não foi possível entrar.");
      }
      definirToken(dados.token);
      setUsuario(dados.usuario);
      return dados.usuario;
    },
    [definirToken]
  );

  const valor = useMemo(
    () => ({
      token,
      usuario,
      carregando,
      autenticado: Boolean(token && usuario),
      login,
      logout,
      recarregarUsuario,
      temPapel: (papel) => temPapel(usuario, papel),
    }),
    [token, usuario, carregando, login, logout, recarregarUsuario]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth deve ser utilizado dentro de um AuthProvider.");
  return contexto;
}

export { AuthProvider, useAuth };
