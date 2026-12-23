import { useCallback, useEffect, useState } from "react";

import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Pagination from "@mui/material/Pagination";
import TextField from "@mui/material/TextField";

import MDBadge from "components/MDBadge";
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import DataTable from "examples/Tables/DataTable";

import requisicao, { parametros } from "layouts/administracao/api";

const LIMITE = 25;

const ROTULOS_TIPO = {
  login: "Login",
  usuario_criado: "Usuário criado",
  usuario_alterado: "Usuário alterado",
  papel_alterado: "Papel alterado",
  vinculo_alterado: "Vínculo alterado",
  comando_enviado: "Comando enviado",
  equipamento: "Equipamento",
  cadastro: "Cadastro",
};

const formatarData = (iso) => (iso ? new Date(iso).toLocaleString("pt-BR") : "-");

function LogsTab() {
  const [filtros, setFiltros] = useState({ busca: "", tipo: "", inicio: "", fim: "" });
  const [pagina, setPagina] = useState(1);
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [tipos, setTipos] = useState([]);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const resposta = await requisicao(
        `/admin/logs${parametros({ ...filtros, pagina, limite: LIMITE })}`
      );
      setLogs(resposta.dados);
      setTotal(resposta.total);
    } catch (err) {
      setErro(err.message);
    }
  }, [filtros, pagina]);

  useEffect(() => {
    const espera = setTimeout(carregar, 300);
    return () => clearTimeout(espera);
  }, [carregar]);

  useEffect(() => {
    requisicao("/admin/opcoes")
      .then((resposta) => setTipos(resposta.dados.tipos_log))
      .catch(() => setTipos([]));
  }, []);

  const alterarFiltro = (campo) => (evento) => {
    setPagina(1);
    setFiltros((f) => ({ ...f, [campo]: evento.target.value }));
  };

  const columns = [
    { Header: "data e hora", accessor: "data", width: "18%", align: "left" },
    { Header: "quem", accessor: "quem", width: "22%", align: "left" },
    { Header: "tipo", accessor: "tipo", align: "left" },
    { Header: "o que ocorreu", accessor: "descricao", align: "left" },
  ];

  const rows = logs.map((log) => ({
    data: (
      <MDTypography variant="caption" color="text">
        {formatarData(log.criado_em)}
      </MDTypography>
    ),
    quem: (
      <MDBox lineHeight={1}>
        <MDTypography display="block" variant="button" fontWeight="medium">
          {log.usuario_nome || "Sistema"}
        </MDTypography>
        {log.usuario_matricula && (
          <MDTypography variant="caption">Matrícula {log.usuario_matricula}</MDTypography>
        )}
      </MDBox>
    ),
    tipo: (
      <MDBadge
        badgeContent={ROTULOS_TIPO[log.tipo] || log.tipo}
        color="info"
        variant="contained"
        size="sm"
      />
    ),
    descricao: (
      <MDTypography variant="caption" color="text" sx={{ whiteSpace: "normal" }}>
        {log.descricao}
      </MDTypography>
    ),
  }));

  return (
    <MDBox>
      <MDBox px={3} pt={3}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              label="Nome ou matrícula"
              value={filtros.busca}
              onChange={alterarFiltro("busca")}
              fullWidth
              size="small"
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              select
              label="Tipo"
              value={filtros.tipo}
              onChange={alterarFiltro("tipo")}
              fullWidth
              size="small"
              SelectProps={{ sx: { minHeight: 36 } }}
            >
              <MenuItem value="">Todos</MenuItem>
              {tipos.map((tipo) => (
                <MenuItem key={tipo} value={tipo}>
                  {ROTULOS_TIPO[tipo] || tipo}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={6} md={3}>
            <TextField
              type="datetime-local"
              label="De"
              value={filtros.inicio}
              onChange={alterarFiltro("inicio")}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <TextField
              type="datetime-local"
              label="Até"
              value={filtros.fim}
              onChange={alterarFiltro("fim")}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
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
            entriesPerPage={false}
            showTotalEntries={false}
            noEndBorder
          />
        ) : (
          <MDBox p={3}>
            <MDTypography variant="button" color="text">
              Nenhum registro encontrado.
            </MDTypography>
          </MDBox>
        )}
      </MDBox>
      <MDBox display="flex" justifyContent="space-between" alignItems="center" px={3} pb={3}>
        <MDTypography variant="caption" color="text">
          {total} registro(s)
        </MDTypography>
        {total > LIMITE && (
          <Pagination
            count={Math.ceil(total / LIMITE)}
            page={pagina}
            onChange={(_e, valor) => setPagina(valor)}
            size="small"
          />
        )}
      </MDBox>
    </MDBox>
  );
}

export default LogsTab;
