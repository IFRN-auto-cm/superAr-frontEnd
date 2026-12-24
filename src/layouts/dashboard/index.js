/*
=========================================================
- Material Dashboard 2 React - v2.2.0
=========================================================
*/

import { ReactComponent as Planta } from "assets/planta_p1.svg";
import PlantaArCondicionado, {
  MAPAS_DISPONIVEIS,
} from "layouts/dashboard/components/PlantaArCondicionado";

import { useState, useEffect } from "react";

import getApiAddress from "serverAddress";
import { useSocket } from "context/SocketContext";

// @mui material components
import Grid from "@mui/material/Grid";
import Dialog from "@mui/material/Dialog";
import Icon from "@mui/material/Icon";
import IconButton from "@mui/material/IconButton";
import Divider from "@mui/material/Divider";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Portal from "@mui/material/Portal";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDSnackbar from "components/MDSnackbar";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";
import ReportsBarChart from "examples/Charts/BarCharts/ReportsBarChart";
import ReportsLineChart from "examples/Charts/LineCharts/ReportsLineChart";
import ComplexStatisticsCard from "examples/Cards/StatisticsCards/ComplexStatisticsCard";

// Data
import reportsBarChartData from "layouts/dashboard/data/reportsBarChartData";
import reportsLineChartData from "layouts/dashboard/data/reportsLineChartData";

// Dashboard components
import Projects from "layouts/dashboard/components/Projects";
import OrdersOverview from "layouts/dashboard/components/OrdersOverview";

const converterTemperatura = (...valores) => {
  for (const valor of valores) {
    if (valor === null || valor === undefined || valor === "" || valor === "desconhecido") continue;
    const temperatura = Number(valor);
    if (Number.isFinite(temperatura)) return temperatura;
  }
  return null;
};

const temAtuadorCadastrado = (atuador) => {
  const valor = String(atuador ?? "")
    .trim()
    .toLowerCase();
  return !["", "null", "none", "desconhecido", "não cadastrado", "nao cadastrado"].includes(valor);
};

// Estado visual de um aparelho a partir do formato de condicionadoresAr do backend.
const estadoVisual = (ar) => {
  if (ar.status !== "online") return "unmanaged";
  if (ar.estado === "ligado") return "on";
  if (ar.estado === "desligado") return "off";
  return "unmanaged";
};

// Valores iniciais do controle (liga/desliga e temperatura de ajuste) da sala.
const valoresDoControle = (sala) => ({
  ligado: sala.acState?.includes("on") ?? false,
  tempC: Number.isFinite(sala.tempAjuste) ? sala.tempAjuste : sala.tempC,
});

// Monta o estado de uma sala da planta a partir dos seus aparelhos visíveis.
// O painel de controle atua sobre o primeiro aparelho da sala.
const montarSala = (meta, condicionadores) => {
  const base = {
    salaId: meta.salaId,
    salaCod: meta.salaCod,
    salaNome: meta.salaNome,
    podeControlar: meta.podeControlar,
    temperaturaSala: meta.temperaturaSala,
    condicionadores,
  };

  // Sem aparelhos visíveis (ex.: papel "usuário"): só a temperatura da sala.
  if (condicionadores.length === 0) {
    return {
      ...base,
      acState: ["unmanaged"],
      tempC: meta.temperaturaSala,
      gerenciavel: false,
      statusConhecido: false,
      online: false,
    };
  }

  const principal = condicionadores[0];
  const online = principal.status === "online";
  const acState = condicionadores.map(estadoVisual);
  return {
    ...base,
    acState,
    tempC: Number.isFinite(meta.temperaturaSala)
      ? meta.temperaturaSala
      : converterTemperatura(principal.temperatura_medida),
    tempAjuste: converterTemperatura(principal.temperatura_ajuste),
    rawId: principal.id,
    gerenciavel: meta.podeControlar !== false,
    statusConhecido: online && acState[0] !== "unmanaged",
    online,
    nomeAr: principal.nome,
    marca: principal.marca,
    modelo: principal.modelo,
    atuador: principal.atuador,
    atuadorDisponivel: temAtuadorCadastrado(principal.atuador),
  };
};

// Envia o comando ao backend; em caso de falha, lança um erro com mensagem para o usuário.
const enviarComando = async (arId, corpo) => {
  let resposta;
  try {
    resposta = await fetch(`${getApiAddress().database}/ar-cadastrados/${arId}/enviar-comando`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
  } catch (err) {
    console.error("Falha de rede ao enviar o comando:", err);
    throw new Error("Não foi possível conectar ao servidor. Verifique sua conexão.");
  }
  // Um erro do proxy (ex.: 502) não vem em JSON.
  const resultado = await resposta.json().catch(() => ({}));
  if (!resposta.ok || resultado.status !== "ok") {
    throw new Error(resultado.mensagem || `O servidor respondeu com erro ${resposta.status}.`);
  }
};

function Dashboard() {
  const { socket } = useSocket();
  const [arSelecionado, setArSelecionado] = useState(null);
  const [painelAberto, setPainelAberto] = useState(false);
  const [alteracoesPendentes, setAlteracoesPendentes] = useState(null);
  const [valoresOriginais, setValoresOriginais] = useState(null);
  const [enviandoAlteracoes, setEnviandoAlteracoes] = useState(false);
  // Resultado do último envio: { sucesso, texto } ou null.
  const [avisoEnvio, setAvisoEnvio] = useState(null);

  const [mapaSelecionado, setMapaSelecionado] = useState("anexo_piso1.svg");
  const [sidenavMapasAberto, setSidenavMapasAberto] = useState(false);

  // const [rooms, setRooms] = useState({
  //   sala09: { acState: ["on"], tempC: 23.4 },
  //   sala02: { acState: ["off", "on", "on"], tempC: 27.1 },
  //   sala203: { acState: ["unmanaged"], tempC: null },
  //   sala204: { acState: ["on", "on"], tempC: 23.4 },
  //   sala05: { acState: ["off"], tempC: 27.1 },
  //   sala06: { acState: ["on"], tempC: 22.37 },
  //   sala07: { acState: ["off"], tempC: 27.1 },
  //   sala08: { acState: ["unmanaged"], tempC: null },
  //   sala12: { acState: ["unmanaged"], tempC: null },
  //   sala17: { acState: ["on"], tempC: 17.8 },
  //   sala18: { acState: ["on"], tempC: 17.8 },
  //   sala20: { acState: ["on"], tempC: 17.8 },
  //   sala23: { acState: ["off"], tempC: 27.1 },
  // });
  const [rooms, setRooms] = useState({});

  const { sales, tasks } = reportsLineChartData;

  // Carga inicial: salas visíveis ao usuário (GET /salas já filtra por permissão).
  useEffect(() => {
    fetch(`${getApiAddress().database}/salas`)
      .then((response) => response.json())
      .then((data) => {
        if (data.status !== "ok" || !Array.isArray(data.dados)) return;
        setRooms((prevRooms) => {
          const updatedRooms = { ...prevRooms };
          data.dados.forEach((sala) => {
            // codDashboardSala é o id do elemento da sala na planta.
            const roomId = sala.codDashboardSala;
            if (!roomId) return;
            updatedRooms[roomId] = montarSala(
              {
                salaId: sala.id,
                salaCod: sala.codigo,
                salaNome: sala.nome,
                podeControlar: sala.pode_controlar !== false,
                temperaturaSala: converterTemperatura(sala.temperatura),
              },
              sala.condicionadoresAr || []
            );
          });
          return updatedRooms;
        });
      })
      .catch((err) => console.error("Erro ao buscar as salas:", err));
  }, []);

  // Tempo real: estado de um aparelho (status e online/offline).
  // O backend só envia aparelhos das salas que este usuário pode ver.
  useEffect(() => {
    function handleArAtualizado(dados) {
      const roomId = dados.codDashboardSala;
      if (!roomId) return;
      setRooms((prev) => {
        const sala = prev[roomId];
        if (!sala) return prev;
        const existe = sala.condicionadores.some((ar) => ar.id === dados.id);
        const condicionadores = existe
          ? sala.condicionadores.map((ar) => (ar.id === dados.id ? { ...ar, ...dados } : ar))
          : [...sala.condicionadores, dados];
        return { ...prev, [roomId]: montarSala(sala, condicionadores) };
      });
    }

    // Tempo real: temperatura média da sala (enviada a todos os usuários logados).
    function handleSalaAtualizada(dados) {
      const roomId = dados.codDashboardSala;
      if (!roomId) return;
      setRooms((prev) => {
        const sala = prev[roomId];
        if (!sala) return prev;
        return {
          ...prev,
          [roomId]: montarSala(
            { ...sala, temperaturaSala: converterTemperatura(dados.temperatura) },
            sala.condicionadores
          ),
        };
      });
    }

    socket.on("ar_atualizado", handleArAtualizado);
    socket.on("sala_atualizada", handleSalaAtualizada);
    return () => {
      socket.off("ar_atualizado", handleArAtualizado);
      socket.off("sala_atualizada", handleSalaAtualizada);
    };
  }, [socket]);

  // Mantém o painel aberto em sincronia com a sala atualizada em tempo real.
  useEffect(() => {
    if (!arSelecionado?.id || !rooms[arSelecionado.id]) return;
    const atual = rooms[arSelecionado.id];
    setArSelecionado((prev) => (prev ? { ...prev, ...atual } : prev));
    // Só substitui os valores do controle se o usuário não estiver editando.
    setValoresOriginais((originais) => {
      const novos = valoresDoControle(atual);
      setAlteracoesPendentes((pendentes) =>
        !pendentes ||
        !originais ||
        (pendentes.ligado === originais.ligado && pendentes.tempC === originais.tempC)
          ? novos
          : pendentes
      );
      return novos;
    });
  }, [rooms]);

  // =====================================================
  // CONTROLE DO AR
  // =====================================================

  // Guarda as mudanças no modal sem enviá-las imediatamente.
  const handleTogglePower = (ligado) => {
    setAlteracoesPendentes((prev) => ({ ...prev, ligado }));
  };

  const handleAdjustTemp = (delta) => {
    setAlteracoesPendentes((prev) => {
      if (!prev || !Number.isFinite(prev.tempC)) return prev;
      return { ...prev, tempC: parseFloat((prev.tempC + delta).toFixed(1)) };
    });
  };

  const haAlteracoes =
    Boolean(arSelecionado?.gerenciavel && alteracoesPendentes && valoresOriginais) &&
    (alteracoesPendentes.ligado !== valoresOriginais.ligado ||
      alteracoesPendentes.tempC !== valoresOriginais.tempC);

  // Envia um único comando ao endpoint existente após o usuário confirmar.
  const handleEnviarAlteracoes = async () => {
    if (!arSelecionado?.gerenciavel || !haAlteracoes || enviandoAlteracoes) return;

    const temperatura = Math.round(alteracoesPendentes.tempC ?? arSelecionado.tempC ?? 22);
    const temperaturaAlterada = alteracoesPendentes.tempC !== valoresOriginais.tempC;
    // O endpoint atual aceita "desligar" ou "ligar <temperatura>".
    const comandoNome = alteracoesPendentes.ligado ? `ligar ${temperatura}` : "desligar";
    // O backend grava o setpoint no banco: ao ligar usa o do comando; ao desligar,
    // precisa recebê-lo à parte, e só quando o usuário o alterou.
    const corpo = { comando_nome: comandoNome };
    if (temperaturaAlterada) corpo.temperatura_referencia = temperatura;
    const setpointGravado = alteracoesPendentes.ligado || temperaturaAlterada;

    const nomeAparelho = arSelecionado.nomeAr || arSelecionado.id;

    setAvisoEnvio(null);
    setEnviandoAlteracoes(true);
    try {
      await enviarComando(arSelecionado.rawId, corpo);

      // Atualização otimista; o estado real chega depois pelo Socket.IO (MQTT).
      const atualizacao = {
        acState: [alteracoesPendentes.ligado ? "on" : "off"],
        ...(setpointGravado && { tempAjuste: temperatura }),
        statusConhecido: true,
      };
      setRooms((prev) => {
        const sala = prev[arSelecionado.id];
        // Atualiza também o aparelho, usado para remontar a sala nos eventos em tempo real.
        const condicionadores = setpointGravado
          ? sala.condicionadores.map((ar) =>
              ar.id === arSelecionado.rawId ? { ...ar, temperatura_ajuste: temperatura } : ar
            )
          : sala.condicionadores;
        return { ...prev, [arSelecionado.id]: { ...sala, ...atualizacao, condicionadores } };
      });
      setArSelecionado((prev) => (prev ? { ...prev, ...atualizacao } : prev));
      const valoresEnviados = {
        ligado: Boolean(alteracoesPendentes.ligado),
        tempC: setpointGravado ? temperatura : alteracoesPendentes.tempC,
      };
      setAlteracoesPendentes(valoresEnviados);
      setValoresOriginais(valoresEnviados);

      const acao = alteracoesPendentes.ligado ? `ligar em ${temperatura} °C` : "desligar";
      const avisoOffline = arSelecionado.online
        ? ""
        : " O aparelho está offline e pode não receber o comando.";
      setAvisoEnvio({
        sucesso: true,
        texto: `Ar-condicionado ${nomeAparelho}: comando "${acao}" enviado.${avisoOffline}`,
      });
    } catch (err) {
      console.error("Erro ao enviar alterações para o ar:", err);
      setAvisoEnvio({
        sucesso: false,
        texto: `Ar-condicionado ${nomeAparelho}: ${err.message}`,
      });
    } finally {
      setEnviandoAlteracoes(false);
    }
  };

  // Mantém o botão da planta como ponto de abertura do sidenav de mapas.
  const ConfigsButton = () => (
    <IconButton
      aria-label="Abrir mapas dos laboratórios"
      aria-haspopup="true"
      aria-expanded={sidenavMapasAberto}
      onClick={() => setSidenavMapasAberto(true)}
      sx={(theme) => ({
        position: "fixed",
        top: "20%",
        right: 24,
        zIndex: theme.zIndex.drawer - 1,
        width: 48,
        height: 48,
        bgcolor: "background.paper",
        color: "text.primary",
        boxShadow: 2,
        "&:hover": { bgcolor: "background.paper" },
      })}
    >
      <NavigateBeforeIcon />
    </IconButton>
  );

  return (
    <DashboardLayout>
      <DashboardNavbar />

      <MDBox py={3}>
        <Grid container spacing={2} alignItems="flex-start">
          <Grid item xs={12} md={12}>
            <PlantaArCondicionado
              rooms={rooms}
              mapaId={mapaSelecionado}
              onRoomClick={(id) => {
                // Garante a leitura direta do estado atualizado do rooms ao clicar na sala
                const roomData = rooms[id] || {
                  acState: ["unmanaged"],
                  tempC: null,
                };

                setArSelecionado({
                  id,
                  ...roomData,
                });
                const valoresAtuais = valoresDoControle(roomData);
                setAlteracoesPendentes(valoresAtuais);
                setValoresOriginais(valoresAtuais);

                setPainelAberto(true);
              }}
            />
          </Grid>
        </Grid>

        <ConfigsButton />

        <Drawer
          anchor="right"
          open={sidenavMapasAberto}
          onClose={() => setSidenavMapasAberto(false)}
          PaperProps={{
            sx: { width: { xs: "85vw", sm: 340 }, maxWidth: 380, p: 2 },
          }}
        >
          <MDBox display="flex" alignItems="center" justifyContent="space-between" mb={1}>
            <MDTypography variant="h6">Mapas dos laboratórios/salas</MDTypography>
            <IconButton
              aria-label="Fechar mapas dos laboratórios/salas"
              onClick={() => setSidenavMapasAberto(false)}
            >
              <CloseIcon />
            </IconButton>
          </MDBox>
          <Divider />
          <List>
            {MAPAS_DISPONIVEIS.map((mapa) => (
              <ListItemButton
                key={mapa.id}
                selected={mapaSelecionado === mapa.id}
                onClick={() => {
                  setMapaSelecionado(mapa.id);
                  setSidenavMapasAberto(false);
                }}
              >
                <ListItemText primary={mapa.nome} />
              </ListItemButton>
            ))}
          </List>
        </Drawer>
      </MDBox>

      {/* Resultado do envio. O Portal o mantém acessível a leitores de tela com o modal aberto. */}
      {avisoEnvio && (
        <Portal>
          <MDSnackbar
            open
            role="alert"
            color={avisoEnvio.sucesso ? "success" : "error"}
            icon={avisoEnvio.sucesso ? "check" : "warning"}
            title={avisoEnvio.sucesso ? "Alterações enviadas" : "Erro ao enviar alterações"}
            dateTime=""
            content={avisoEnvio.texto}
            // No topo e estreito para não cobrir os controles do modal.
            anchorOrigin={{ vertical: "top", horizontal: "right" }}
            sx={{ maxWidth: "22rem" }}
            // O erro fica na tela até ser fechado.
            autoHideDuration={avisoEnvio.sucesso ? 6000 : null}
            onClose={(_evento, motivo) => {
              if (motivo !== "clickaway") setAvisoEnvio(null);
            }}
            close={() => setAvisoEnvio(null)}
          />
        </Portal>
      )}

      {/* MODAL */}
      <Dialog
        open={painelAberto}
        onClose={() => setPainelAberto(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "16px",
            p: 3,
            minWidth: { sm: "450px" },
          },
        }}
      >
        <MDBox sx={{ width: "100%", height: "100%" }}>
          {/* Cabeçalho */}
          <MDBox display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <MDTypography variant="h5" noWrap>
              Informações do aparelho
            </MDTypography>

            <IconButton onClick={() => setPainelAberto(false)} sx={{ ml: 2 }}>
              <CloseIcon />
            </IconButton>
          </MDBox>

          <Divider sx={{ mb: 3 }} />

          {/* Informações */}
          {arSelecionado && (
            <MDBox sx={{ maxHeight: "70vh", overflowY: "auto" }}>
              <MDTypography variant="h6" mb={3} noWrap>
                Ar-condicionado {arSelecionado.nomeAr || arSelecionado.id}
              </MDTypography>

              <MDTypography variant="body2" mb={2} sx={{ whiteSpace: "nowrap" }}>
                <strong>Sala:</strong>{" "}
                {arSelecionado.salaNome || arSelecionado.salaCod || arSelecionado.id}
              </MDTypography>

              {/* Exibição da Marca e Modelo (caso retornados do backend) */}
              {arSelecionado.marca && (
                <MDTypography variant="body2" mb={2} sx={{ whiteSpace: "nowrap" }}>
                  <strong>Marca / Modelo:</strong> {arSelecionado.marca}{" "}
                  {arSelecionado.modelo ? `- ${arSelecionado.modelo}` : ""}
                </MDTypography>
              )}

              {/*  Exibição do Atuador / Endereço (caso retornado do backend) */}
              {arSelecionado.atuador && (
                <MDTypography variant="body2" mb={2} sx={{ whiteSpace: "nowrap" }}>
                  <strong>Atuador / Endereço:</strong> {arSelecionado.atuador}
                </MDTypography>
              )}

              <MDTypography variant="body2" mb={2} sx={{ whiteSpace: "nowrap" }}>
                <strong>Temperatura:</strong>{" "}
                {Number.isFinite(arSelecionado.tempC)
                  ? `${arSelecionado.tempC} °C`
                  : "Não informada"}
              </MDTypography>

              <MDTypography variant="body2" mb={2} sx={{ whiteSpace: "nowrap" }}>
                <strong>Estado:</strong>{" "}
                {arSelecionado.online === false && arSelecionado.gerenciavel
                  ? "Offline"
                  : arSelecionado.acState?.includes("on")
                  ? "Ligado"
                  : arSelecionado.acState?.includes("off")
                  ? "Desligado"
                  : arSelecionado.gerenciavel
                  ? "Status desconhecido"
                  : "Não gerenciado"}
              </MDTypography>

              {/* CONTROLES */}
              {arSelecionado.gerenciavel && (
                <>
                  <Divider sx={{ my: 3 }} />

                  <MDTypography variant="h6" mb={2} noWrap>
                    Controles
                  </MDTypography>
                  {!arSelecionado.atuadorDisponivel && (
                    <MDTypography variant="body2" color="error" mb={2}>
                      Controles indisponíveis: não há Atuador/Endereço cadastrado para este
                      aparelho.
                    </MDTypography>
                  )}

                  {/* Smooth Toggle; a mudança fica pendente até o envio ser confirmado. */}
                  <MDBox display="flex" alignItems="center" justifyContent="center" mb={1}>
                    <MDBox textAlign="center">
                      <MDTypography variant="caption" display="block" mb={1}></MDTypography>
                      <MDBox
                        component="button"
                        type="button"
                        role="switch"
                        aria-checked={Boolean(alteracoesPendentes?.ligado)}
                        aria-label="Smooth Toggle para ligar ou desligar"
                        disabled={!arSelecionado.atuadorDisponivel}
                        onClick={() => handleTogglePower(!Boolean(alteracoesPendentes?.ligado))}
                        sx={(theme) => {
                          const ligado = Boolean(alteracoesPendentes?.ligado);
                          return {
                            position: "relative",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: ligado ? "flex-start" : "flex-end",
                            width: 148,
                            height: 44,
                            px: ligado ? 1.5 : 1.25,
                            border: 0,
                            borderRadius: "999px",
                            bgcolor: ligado ? theme.palette.success.main : theme.palette.grey[500],
                            color: "#fff",
                            font: "inherit",
                            cursor: "pointer",
                            transition: "background-color 220ms ease",
                            "&:disabled": { opacity: 0.55, cursor: "not-allowed" },
                            "&:focus-visible": {
                              outline: `2px solid ${theme.palette.info.main}`,
                              outlineOffset: 3,
                            },
                          };
                        }}
                      >
                        <MDTypography
                          variant="button"
                          fontWeight="bold"
                          color="white"
                          sx={{ zIndex: 1 }}
                        >
                          {alteracoesPendentes?.ligado ? "Ligado" : "Desligado"}
                        </MDTypography>
                        <MDBox
                          sx={(theme) => ({
                            position: "absolute",
                            top: 4,
                            left: alteracoesPendentes?.ligado ? "calc(100% - 40px)" : 4,
                            width: 36,
                            height: 36,
                            borderRadius: "50%",
                            bgcolor: "white",
                            boxShadow: theme.shadows[2],
                            transition: "left 220ms cubic-bezier(0.4, 0, 0.2, 1)",
                          })}
                        />
                      </MDBox>
                    </MDBox>
                  </MDBox>
                  <MDTypography variant="caption" display="block" textAlign="center" mb={3}>
                    As alterações só seram enviadas se clicar no botão &quot;Enviar
                    Alterações&quot;.
                  </MDTypography>

                  {/* Temperatura */}
                  <MDBox
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    p={2}
                    sx={{
                      borderRadius: 2,
                      backgroundColor: "background.default",
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    <MDTypography variant="button" fontWeight="bold">
                      Ajustar Temperatura
                    </MDTypography>

                    <MDBox display="flex" alignItems="center" gap={1}>
                      <IconButton
                        color="info"
                        onClick={() => handleAdjustTemp(-1)}
                        disabled={
                          !arSelecionado.atuadorDisponivel ||
                          !Number.isFinite(alteracoesPendentes?.tempC)
                        }
                      >
                        <RemoveIcon />
                      </IconButton>

                      <MDTypography variant="h6" sx={{ minWidth: "65px", textAlign: "center" }}>
                        {Number.isFinite(alteracoesPendentes?.tempC)
                          ? `${alteracoesPendentes.tempC}°C`
                          : "--"}
                      </MDTypography>

                      <IconButton
                        color="info"
                        onClick={() => handleAdjustTemp(1)}
                        disabled={
                          !arSelecionado.atuadorDisponivel ||
                          !Number.isFinite(alteracoesPendentes?.tempC)
                        }
                      >
                        <AddIcon />
                      </IconButton>
                    </MDBox>
                  </MDBox>

                  <MDButton
                    variant="gradient"
                    color="info"
                    fullWidth
                    disabled={
                      !arSelecionado.atuadorDisponivel || !haAlteracoes || enviandoAlteracoes
                    }
                    onClick={handleEnviarAlteracoes}
                  >
                    {enviandoAlteracoes ? "Enviando..." : "Enviar Alterações"}
                  </MDButton>
                </>
              )}

              <Divider sx={{ my: 3 }} />

              {/* STATUS */}
              <MDTypography variant="h6" mb={2} noWrap>
                Status do aparelho
              </MDTypography>

              <MDBox
                sx={{
                  p: 2,
                  borderRadius: 2,
                  backgroundColor:
                    arSelecionado.online === false && arSelecionado.gerenciavel
                      ? "rgba(158, 158, 158, 0.12)"
                      : arSelecionado.acState?.includes("on")
                      ? "rgba(46, 125, 50, 0.12)"
                      : arSelecionado.gerenciavel && !arSelecionado.statusConhecido
                      ? "rgba(237, 108, 2, 0.12)"
                      : "rgba(211, 47, 47, 0.12)",
                  border: "1px solid",
                  borderColor:
                    arSelecionado.online === false && arSelecionado.gerenciavel
                      ? "grey.500"
                      : arSelecionado.acState?.includes("on")
                      ? "success.main"
                      : arSelecionado.gerenciavel && !arSelecionado.statusConhecido
                      ? "warning.main"
                      : "error.main",
                }}
              >
                <MDTypography
                  variant="h6"
                  color={
                    arSelecionado.online === false && arSelecionado.gerenciavel
                      ? "text"
                      : arSelecionado.acState?.includes("on")
                      ? "success"
                      : arSelecionado.gerenciavel && !arSelecionado.statusConhecido
                      ? "warning"
                      : "error"
                  }
                  sx={{ whiteSpace: "nowrap" }}
                >
                  {arSelecionado.acState?.includes("on")
                    ? "● Aparelho ligado"
                    : arSelecionado.acState?.includes("off")
                    ? "● Aparelho desligado"
                    : arSelecionado.gerenciavel
                    ? "● Aguardando status do aparelho"
                    : "● Não gerenciado"}
                </MDTypography>
              </MDBox>
            </MDBox>
          )}
        </MDBox>
      </Dialog>

      <Footer />
    </DashboardLayout>
  );
}

export default Dashboard;
