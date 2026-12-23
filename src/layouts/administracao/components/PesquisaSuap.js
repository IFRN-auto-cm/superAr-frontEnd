import PropTypes from "prop-types";
import { useState } from "react";

import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Icon from "@mui/material/Icon";
import InputAdornment from "@mui/material/InputAdornment";
import List from "@mui/material/List";
import ListItemAvatar from "@mui/material/ListItemAvatar";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import TextField from "@mui/material/TextField";

import MDAvatar from "components/MDAvatar";
import MDBadge from "components/MDBadge";
import MDBox from "components/MDBox";
import MDButton from "components/MDButton";

import { ROTULOS_VINCULO } from "context/AuthContext";

import requisicao, { parametros } from "layouts/administracao/api";

// Pesquisa servidores (nome ou matrícula) e alunos (matrícula) no SUAP.
function PesquisaSuap({ onSelecionar }) {
  const [termo, setTermo] = useState("");
  const [resultados, setResultados] = useState(null);
  const [avisos, setAvisos] = useState([]);
  const [erro, setErro] = useState(null);
  const [pesquisando, setPesquisando] = useState(false);

  const pesquisar = async (evento) => {
    evento?.preventDefault();
    if (termo.trim().length < 3) {
      setErro("Informe ao menos 3 caracteres do nome ou da matrícula.");
      return;
    }
    setPesquisando(true);
    setErro(null);
    try {
      const resposta = await requisicao(
        `/admin/suap/pessoas${parametros({ termo: termo.trim() })}`
      );
      setResultados(resposta.dados);
      setAvisos(resposta.avisos || []);
    } catch (err) {
      setResultados(null);
      setAvisos([]);
      setErro(err.message);
    } finally {
      setPesquisando(false);
    }
  };

  return (
    <MDBox component="form" onSubmit={pesquisar} display="flex" flexDirection="column" gap={1}>
      <MDBox display="flex" gap={1} alignItems="center">
        <TextField
          label="Pesquisar no SUAP (nome ou matrícula)"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          fullWidth
          autoFocus
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon fontSize="small">search</Icon>
              </InputAdornment>
            ),
          }}
        />
        <MDButton type="submit" variant="gradient" color="info" disabled={pesquisando}>
          {pesquisando ? <CircularProgress size={16} color="inherit" /> : "Pesquisar"}
        </MDButton>
      </MDBox>
      {erro && <Alert severity="error">{erro}</Alert>}
      {avisos.map((aviso) => (
        <Alert key={aviso} severity="info">
          {aviso}
        </Alert>
      ))}
      {resultados && resultados.length === 0 && (
        <Alert severity="warning">Nenhuma pessoa encontrada no SUAP.</Alert>
      )}
      {resultados && resultados.length > 0 && (
        <List dense sx={{ maxHeight: 280, overflowY: "auto" }}>
          {resultados.map((pessoa) => (
            <ListItemButton
              key={pessoa.matricula}
              disabled={pessoa.ja_cadastrado}
              onClick={() => onSelecionar(pessoa)}
            >
              <ListItemAvatar>
                <MDAvatar src={pessoa.foto_url || undefined} alt={pessoa.nome} size="sm">
                  {pessoa.nome?.[0]}
                </MDAvatar>
              </ListItemAvatar>
              <ListItemText
                primary={pessoa.nome}
                secondary={[
                  `Matrícula ${pessoa.matricula}`,
                  ROTULOS_VINCULO[pessoa.vinculo] || pessoa.vinculo,
                  pessoa.descricao,
                  pessoa.campus,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
              {pessoa.ja_cadastrado && (
                <MDBadge badgeContent="já cadastrado" color="secondary" size="xs" container />
              )}
            </ListItemButton>
          ))}
        </List>
      )}
    </MDBox>
  );
}

PesquisaSuap.propTypes = {
  onSelecionar: PropTypes.func.isRequired,
};

export default PesquisaSuap;
