import PropTypes from "prop-types";
import { useEffect, useState } from "react";

import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";

import MDAvatar from "components/MDAvatar";
import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDTypography from "components/MDTypography";

import { PAPEIS, ROTULOS_PAPEL, ROTULOS_VINCULO } from "context/AuthContext";

import requisicao from "layouts/administracao/api";
import PesquisaSuap from "layouts/administracao/components/PesquisaSuap";

const rotuloSala = (sala) =>
  `${sala.codigo ? `${sala.codigo} - ` : ""}${sala.nome}${sala.predio ? ` (${sala.predio})` : ""}`;

// Cadastro (usuario == null) ou edição de papel, situação e vínculos de um usuário.
function UsuarioDialog({ aberto, usuario, salas, predios, usuarioLogadoId, onFechar, onSalvo }) {
  const novo = !usuario;
  const [form, setForm] = useState({});
  const [erro, setErro] = useState(null);
  const [salvando, setSalvando] = useState(false);
  // Pessoa escolhida na pesquisa do SUAP; null = preenchimento manual.
  const [pessoaSuap, setPessoaSuap] = useState(null);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setErro(null);
    setPessoaSuap(null);
    setManual(false);
    setForm(
      novo
        ? {
            matricula: "",
            nome: "",
            papel: "usuario",
            vinculo: "",
            ativo: true,
            salas: [],
            predios: [],
          }
        : {
            papel: usuario.papel,
            vinculo: usuario.vinculo || "",
            ativo: Boolean(usuario.ativo),
            salas: salas.filter((s) => usuario.salas.includes(s.id)),
            predios: predios.filter((p) => usuario.predios.includes(p.id)),
          }
    );
  }, [aberto, usuario]);

  const selecionarPessoa = (pessoa) => {
    setPessoaSuap(pessoa);
    setForm((f) => ({
      ...f,
      matricula: pessoa.matricula,
      nome: pessoa.nome || pessoa.matricula,
      vinculo: pessoa.vinculo || "",
    }));
  };

  const alterar = (campo) => (evento) => setForm((f) => ({ ...f, [campo]: evento.target.value }));
  const proprio = !novo && usuario.id === usuarioLogadoId;

  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      let id = usuario?.id;
      if (novo) {
        const resposta = await requisicao("/admin/usuarios", {
          method: "POST",
          corpo: {
            matricula: form.matricula.trim(),
            nome: form.nome.trim(),
            papel: form.papel,
            vinculo: form.vinculo || null,
            ...(pessoaSuap
              ? { foto_url: pessoaSuap.foto_url, email: pessoaSuap.email, via_suap: true }
              : {}),
          },
        });
        id = resposta.dados;
      } else {
        const alteracoes = {};
        if (form.papel !== usuario.papel) alteracoes.papel = form.papel;
        if (form.ativo !== Boolean(usuario.ativo)) alteracoes.ativo = form.ativo;
        if ((form.vinculo || null) !== (usuario.vinculo || null))
          alteracoes.vinculo = form.vinculo || null;
        if (Object.keys(alteracoes).length) {
          await requisicao(`/admin/usuarios/${id}`, { method: "PUT", corpo: alteracoes });
        }
      }

      const salaIds = form.salas.map((s) => s.id).sort();
      const predioIds = form.predios.map((p) => p.id).sort();
      const salasAntes = novo ? [] : [...usuario.salas].sort();
      const prediosAntes = novo ? [] : [...usuario.predios].sort();
      if (JSON.stringify(salaIds) !== JSON.stringify(salasAntes)) {
        await requisicao(`/admin/usuarios/${id}/salas`, {
          method: "PUT",
          corpo: { sala_ids: salaIds },
        });
      }
      if (JSON.stringify(predioIds) !== JSON.stringify(prediosAntes)) {
        await requisicao(`/admin/usuarios/${id}/predios`, {
          method: "PUT",
          corpo: { predio_ids: predioIds },
        });
      }
      onSalvo();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  };

  if (!aberto) return null;

  return (
    <Dialog open={aberto} onClose={onFechar} fullWidth maxWidth="sm">
      <DialogTitle>{novo ? "Adicionar usuário" : `Editar ${usuario.nome}`}</DialogTitle>
      <DialogContent>
        <MDBox display="flex" flexDirection="column" gap={2} pt={1}>
          {erro && <Alert severity="error">{erro}</Alert>}
          {novo && !pessoaSuap && !manual && (
            <>
              <PesquisaSuap onSelecionar={selecionarPessoa} />
              <MDTypography
                variant="caption"
                color="info"
                sx={{ cursor: "pointer", alignSelf: "flex-start" }}
                onClick={() => setManual(true)}
              >
                Não encontrou? Cadastrar manualmente pela matrícula
              </MDTypography>
            </>
          )}
          {novo && pessoaSuap && (
            <MDBox display="flex" alignItems="center" gap={2}>
              <MDAvatar src={pessoaSuap.foto_url || undefined} alt={pessoaSuap.nome}>
                {pessoaSuap.nome?.[0]}
              </MDAvatar>
              <MDBox flexGrow={1} lineHeight={1}>
                <MDTypography display="block" variant="button" fontWeight="medium">
                  {pessoaSuap.nome}
                </MDTypography>
                <MDTypography variant="caption" color="text">
                  Matrícula {pessoaSuap.matricula}
                  {pessoaSuap.descricao ? ` · ${pessoaSuap.descricao}` : ""}
                </MDTypography>
              </MDBox>
              <MDButton
                variant="text"
                color="info"
                size="small"
                onClick={() => setPessoaSuap(null)}
              >
                Trocar
              </MDButton>
            </MDBox>
          )}
          {novo && manual && !pessoaSuap && (
            <>
              <MDTypography variant="caption" color="text">
                O usuário é pré-cadastrado com a matrícula do SUAP; foto, e-mail e vínculo são
                atualizados no primeiro login.{" "}
                <MDTypography
                  component="span"
                  variant="caption"
                  color="info"
                  sx={{ cursor: "pointer" }}
                  onClick={() => setManual(false)}
                >
                  Voltar à pesquisa
                </MDTypography>
              </MDTypography>
              <TextField
                label="Matrícula"
                value={form.matricula || ""}
                onChange={alterar("matricula")}
              />
              <TextField label="Nome" value={form.nome || ""} onChange={alterar("nome")} />
            </>
          )}
          {!novo && (
            <MDTypography variant="button" color="text">
              Matrícula: {usuario.matricula}
            </MDTypography>
          )}
          {(!novo || pessoaSuap || manual) && (
            <>
              <TextField
                select
                label="Nível de gerência"
                value={form.papel || "usuario"}
                onChange={alterar("papel")}
                disabled={proprio}
                helperText={proprio ? "Você não pode alterar o seu próprio papel." : ""}
              >
                {PAPEIS.map((papel) => (
                  <MenuItem key={papel} value={papel}>
                    {ROTULOS_PAPEL[papel]}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Nível institucional"
                value={form.vinculo || ""}
                onChange={alterar("vinculo")}
              >
                <MenuItem value="">Não informado</MenuItem>
                {Object.entries(ROTULOS_VINCULO).map(([valor, rotulo]) => (
                  <MenuItem key={valor} value={valor}>
                    {rotulo}
                  </MenuItem>
                ))}
              </TextField>
              {form.papel === "supervisor" && (
                <Autocomplete
                  multiple
                  options={salas}
                  getOptionLabel={rotuloSala}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  value={form.salas || []}
                  onChange={(_e, valor) => setForm((f) => ({ ...f, salas: valor }))}
                  renderInput={(params) => <TextField {...params} label="Salas supervisionadas" />}
                />
              )}
              {form.papel === "gerente" && (
                <Autocomplete
                  multiple
                  options={predios}
                  getOptionLabel={(p) => p.nome}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  value={form.predios || []}
                  onChange={(_e, valor) => setForm((f) => ({ ...f, predios: valor }))}
                  renderInput={(params) => <TextField {...params} label="Prédios gerenciados" />}
                />
              )}
              {!novo && (
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(form.ativo)}
                      disabled={proprio}
                      onChange={(e) => setForm((f) => ({ ...f, ativo: e.target.checked }))}
                    />
                  }
                  label="Ativo"
                />
              )}
            </>
          )}
        </MDBox>
      </DialogContent>
      <DialogActions>
        <MDButton variant="text" color="secondary" onClick={onFechar}>
          Cancelar
        </MDButton>
        <MDButton
          variant="gradient"
          color="info"
          onClick={salvar}
          disabled={salvando || (novo && (!form.matricula?.trim() || !form.nome?.trim()))}
        >
          {salvando ? "Salvando..." : "Salvar"}
        </MDButton>
      </DialogActions>
    </Dialog>
  );
}

UsuarioDialog.defaultProps = {
  usuario: null,
  usuarioLogadoId: null,
};

UsuarioDialog.propTypes = {
  aberto: PropTypes.bool.isRequired,
  usuario: PropTypes.shape({
    id: PropTypes.number,
    nome: PropTypes.string,
    matricula: PropTypes.string,
    papel: PropTypes.string,
    vinculo: PropTypes.string,
    ativo: PropTypes.oneOfType([PropTypes.bool, PropTypes.number]),
    salas: PropTypes.arrayOf(PropTypes.number),
    predios: PropTypes.arrayOf(PropTypes.number),
  }),
  salas: PropTypes.arrayOf(PropTypes.object).isRequired,
  predios: PropTypes.arrayOf(PropTypes.object).isRequired,
  usuarioLogadoId: PropTypes.number,
  onFechar: PropTypes.func.isRequired,
  onSalvo: PropTypes.func.isRequired,
};

export default UsuarioDialog;
