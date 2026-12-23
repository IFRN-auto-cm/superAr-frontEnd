import { io } from "socket.io-client";

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL;

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  // O backend só aceita conexões com o JWT do usuário logado.
  auth: (cb) => cb({ token: localStorage.getItem("superar_token") }),
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 10000,
});
