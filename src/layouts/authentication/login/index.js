import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";

// @mui material components
import Card from "@mui/material/Card";
import Alert from "@mui/material/Alert";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDInput from "components/MDInput";
import MDButton from "components/MDButton";

// Authentication layout components
import BasicLayout from "layouts/authentication/components/BasicLayout";

import { useAuth } from "context/AuthContext";
import getApiAddress from "serverAddress";

import bgImage from "assets/images/bg-sign-in-basic.jpeg";

function Login() {
  const { autenticado, login } = useAuth();
  const location = useLocation();
  const [matricula, setMatricula] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [config, setConfig] = useState({});

  useEffect(() => {
    fetch(`${getApiAddress().database}/auth/config`)
      .then((resposta) => resposta.json())
      .then((dados) => setConfig(dados))
      .catch(() => setConfig({}));
  }, []);

  if (autenticado) {
    return <Navigate to={location.state?.de || "/dashboard"} replace />;
  }

  const handleSubmit = async (evento) => {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await login(matricula.trim(), senha);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <BasicLayout image={bgImage}>
      <Card>
        <MDBox
          variant="gradient"
          bgColor="info"
          borderRadius="lg"
          coloredShadow="info"
          mx={2}
          mt={-3}
          p={2}
          mb={1}
          textAlign="center"
        >
          <MDTypography variant="h4" fontWeight="medium" color="white" mt={1}>
            SuperAr
          </MDTypography>
          <MDTypography variant="button" color="white">
            Entre com a matrícula e a senha do SUAP
          </MDTypography>
        </MDBox>
        <MDBox pt={4} pb={3} px={3}>
          <MDBox component="form" role="form" onSubmit={handleSubmit}>
            {erro && (
              <MDBox mb={2}>
                <Alert severity="error">{erro}</Alert>
              </MDBox>
            )}
            {config.modo_desenvolvimento && (
              <MDBox mb={2}>
                <Alert severity="warning">
                  Modo desenvolvimento: usuários de teste do banco podem entrar
                  {config.login_suap_sem_senha
                    ? "; usuários já cadastrados pelo SUAP entram sem senha."
                    : "."}
                </Alert>
              </MDBox>
            )}
            <MDBox mb={2}>
              <MDInput
                label="Matrícula"
                fullWidth
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                autoComplete="username"
                autoFocus
              />
            </MDBox>
            <MDBox mb={2}>
              <MDInput
                type="password"
                label="Senha"
                fullWidth
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="current-password"
              />
            </MDBox>
            <MDBox mt={4} mb={1}>
              <MDButton
                type="submit"
                variant="gradient"
                color="info"
                fullWidth
                disabled={enviando || !matricula.trim()}
              >
                {enviando ? "Entrando..." : "Entrar"}
              </MDButton>
            </MDBox>
          </MDBox>
        </MDBox>
      </Card>
    </BasicLayout>
  );
}

export default Login;
