/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useState } from "react";

import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";

import MDAvatar from "components/MDAvatar";
import MDBadge from "components/MDBadge";
import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDTypography from "components/MDTypography";
import DataTable from "examples/Tables/DataTable";

import { PAPEIS, ROTULOS_PAPEL, ROTULOS_VINCULO, useAuth } from "context/AuthContext";

import requisicao, { parametros } from "layouts/administracao/api";
import UsuarioDialog from "layouts/administracao/components/UsuarioDialog";

const CORES_PAPEL = {
  usuario: "secondary",
  supervisor: "info",
  gerente: "warning",
  administrador: "error",
};

function ColunaUsuario({ usuario }) {
  return (
    <MDBox display="flex" alignItems="center" lineHeight={1}>
      <MDAvatar src={usuario.foto_url || undefined} alt={usuario.nome} size="sm">
        {usuario.nome?.[0]}
      </MDAvatar>
      <MDBox ml={2} lineHeight={1}>
        <MDTypography display="block" variant="button" fontWeight="medium">
          {usuario.nome}
        </MDTypography>
        <MDTypography variant="caption">Matrícula {usuario.matricula}</MDTypography>
      </MDBox>
    </MDBox>
  );
}

function ColunaFuncao({ usuario }) {
  return (
    <MDBox lineHeight={1} textAlign="left">
      <MDBadge
        badgeContent={ROTULOS_PAPEL[usuario.papel] || usuario.papel}
        color={CORES_PAPEL[usuario.papel] || "dark"}
        variant="gradient"
        size="sm"
        container
      />
      <MDTypography display="block" variant="caption" color="text" mt={0.5}>
        {ROTULOS_VINCULO[usuario.vinculo] || usuario.vinculo || "Vínculo não informado"}
      </MDTypography>
    </MDBox>
  );
}

function descreverAlcance(usuario, salasPorId, prediosPorId) {
  if (usuario.papel === "administrador") return "Todo o campus";
  if (usuario.papel === "gerente") {
    return usuario.predios.map((id) => prediosPorId[id]?.nome || id).join(", ") || "Nenhum prédio";
  }
  if (usuario.papel === "supervisor") {
    return (
      usuario.salas.map((id) => salasPorId[id]?.codigo || salasPorId[id]?.nome || id).join(", ") ||
      "Nenhuma sala"
    );
  }
  return "Somente dashboard";
}

function UsuariosTab() {
  const { usuario: usuarioLogado, recarregarUsuario } = useAuth();
  const [filtros, setFiltros] = useState({ busca: "", papel: "", vinculo: "" });
  const [usuarios, setUsuarios] = useState([]);
  const [salas, setSalas] = useState([]);
  const [predios, setPredios] = useState([]);
  const [erro, setErro] = useState(null);
  const [dialogo, setDialogo] = useState({ aberto: false, usuario: null });

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const resposta = await requisicao(`/admin/usuarios${parametros(filtros)}`);
      setUsuarios(resposta.dados);
    } catch (err) {
      setErro(err.message);
    }
  }, [filtros]);

  useEffect(() => {
    const espera = setTimeout(carregar, 300);
    return () => clearTimeout(espera);
  }, [carregar]);

  useEffect(() => {
    Promise.all([requisicao("/admin/salas"), requisicao("/admin/predios")])
      .then(([respSalas, respPredios]) => {
        setSalas(respSalas.dados);
        setPredios(respPredios.dados);
      })
      .catch((err) => setErro(err.message));
  }, []);

  const salasPorId = useMemo(() => Object.fromEntries(salas.map((s) => [s.id, s])), [salas]);
  const prediosPorId = useMemo(() => Object.fromEntries(predios.map((p) => [p.id, p])), [predios]);

  const alterarFiltro = (campo) => (evento) =>
    setFiltros((f) => ({ ...f, [campo]: evento.target.value }));

  const columns = [
    { Header: "usuário", accessor: "usuario", width: "35%", align: "left" },
    { Header: "função", accessor: "funcao", align: "left" },
    { Header: "alcance", accessor: "alcance", align: "left" },
    { Header: "situação", accessor: "situacao", align: "center" },
    { Header: "ações", accessor: "acoes", align: "center" },
  ];

  const rows = usuarios.map((u) => ({
    usuario: <ColunaUsuario usuario={u} />,
    funcao: <ColunaFuncao usuario={u} />,
    alcance: (
      <MDTypography variant="caption" color="text">
        {descreverAlcance(u, salasPorId, prediosPorId)}
      </MDTypography>
    ),
    situacao: (
      <MDBadge
        badgeContent={u.ativo ? "ativo" : "inativo"}
        color={u.ativo ? "success" : "dark"}
        variant="gradient"
        size="sm"
      />
    ),
    acoes: (
      <Tooltip title="Editar">
        <IconButton size="small" onClick={() => setDialogo({ aberto: true, usuario: u })}>
          <Icon fontSize="small">edit</Icon>
        </IconButton>
      </Tooltip>
    ),
  }));

  return (
    <MDBox>
      <MDBox px={3} pt={3}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              label="Nome ou matrícula"
              value={filtros.busca}
              onChange={alterarFiltro("busca")}
              fullWidth
              size="small"
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <TextField
              select
              label="Nível de gerência"
              value={filtros.papel}
              onChange={alterarFiltro("papel")}
              fullWidth
              size="small"
              SelectProps={{ sx: { minHeight: 36 } }}
            >
              <MenuItem value="">Todos</MenuItem>
              {PAPEIS.map((papel) => (
                <MenuItem key={papel} value={papel}>
                  {ROTULOS_PAPEL[papel]}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={6} md={3}>
            <TextField
              select
              label="Nível institucional"
              value={filtros.vinculo}
              onChange={alterarFiltro("vinculo")}
              fullWidth
              size="small"
              SelectProps={{ sx: { minHeight: 36 } }}
            >
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(ROTULOS_VINCULO).map(([valor, rotulo]) => (
                <MenuItem key={valor} value={valor}>
                  {rotulo}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2} textAlign="right">
            <MDButton
              variant="gradient"
              color="info"
              onClick={() => setDialogo({ aberto: true, usuario: null })}
            >
              <Icon>person_add</Icon>&nbsp;Adicionar
            </MDButton>
          </Grid>
        </Grid>
        {erro && (
          <MDBox mt={2}>
            <Alert severity="error">{erro}</Alert>
          </MDBox>
        )}
      </MDBox>
      <MDBox pt={2}>
        {rows.length ? (
          <DataTable
            table={{ columns, rows }}
            isSorted={false}
            entriesPerPage={{ defaultValue: 10, entries: [10, 25, 50] }}
            showTotalEntries
            noEndBorder
          />
        ) : (
          <MDBox p={3}>
            <MDTypography variant="button" color="text">
              Nenhum usuário encontrado.
            </MDTypography>
          </MDBox>
        )}
      </MDBox>
      <UsuarioDialog
        aberto={dialogo.aberto}
        usuario={dialogo.usuario}
        salas={salas}
        predios={predios}
        usuarioLogadoId={usuarioLogado?.id}
        onFechar={() => setDialogo({ aberto: false, usuario: null })}
        onSalvo={() => {
          setDialogo({ aberto: false, usuario: null });
          carregar();
          recarregarUsuario();
        }}
      />
    </MDBox>
  );
}

export default UsuariosTab;
