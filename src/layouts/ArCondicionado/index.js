/**
=========================================================
* Material Dashboard 2 React - v2.2.0
=========================================================

* Product Page: https://www.creative-tim.com/product/material-dashboard-react
* Copyright 2023 Creative Tim (https://www.creative-tim.com)

Coded by www.creative-tim.com

 =========================================================

* The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
*/

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import IconButton from "@mui/material/IconButton";
import Icon from "@mui/material/Icon";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";
import DataTable from "examples/Tables/DataTable";

// Data
// import authorsTableData from "layouts/tables/data/authorsTableData";
// import projectsTableData from "layouts/tables/data/projectsTableData";
import arCondTableData from "layouts/ArCondicionado/data/arCondicionadoTableData";
import ArAddForm from "layouts/ArCondicionado/forms/AddArForm";
import ArEditForm from "layouts/ArCondicionado/forms/EditArForm";
import { useState, useEffect } from "react";
import getApiAddress from "serverAddress";

import { useSocket } from "context/SocketContext";

// Converte um item de GET /ar-cadastrados para a linha da tabela.
const mapearAr = (ar) => ({
  id: ar.id,
  sala: ar.sala_nome,
  codigo: ar.sala_cod,
  temperatura: {
    referencia: ar.temperatura_referencia,
    medicao: ar.temperatura_medida,
  },
  status: ar.status,
  online: ar.online === true,
  marca: ar.marca,
  modelo: ar.modelo,
  atuadorVazio: !ar.atuador,
});

// Aplica um evento "ar_atualizado" (mesmo formato de condicionadoresAr em GET /salas).
const aplicarAtualizacao = (ar, dados) => ({
  ...ar,
  online: dados.status === "online",
  status: dados.estado ?? ar.status,
  temperatura: {
    referencia: Number.isFinite(dados.temperatura_ajuste)
      ? dados.temperatura_ajuste
      : ar.temperatura.referencia,
    medicao: Number.isFinite(dados.temperatura_medida)
      ? dados.temperatura_medida
      : ar.temperatura.medicao,
  },
});

function Tables() {
  const { socket, isConnected, connectionError } = useSocket();

  const [exibirAddForm, setExibirAddForm] = useState(false);
  const [exibirEditForm, setExibirEditForm] = useState(false);
  const [idEdit, setIdEdit] = useState();
  const [update, setUpdate] = useState(false);
  const [condicionadoresAr, setCondicionadoresAr] = useState([]);

  const condicionadores = condicionadoresAr;

  useEffect(() => {
    const api = getApiAddress();
    fetch(api.database + "/ar-cadastrados", {
      method: "GET",
      headers: {
        "Content-type": "application/json; charset=UTF-8",
      },
    })
      .then((res) => {
        return res.json();
      })
      .then((json) => {
        if (json.status == "ok") {
          setCondicionadoresAr(json.dados.map(mapearAr));
        }
      });
  }, [update]);

  // Tempo real: o backend só envia os aparelhos que este usuário pode ver.
  // Atualiza apenas a linha do aparelho que mudou.
  useEffect(() => {
    function handleArAtualizado(dados) {
      setCondicionadoresAr((lista) =>
        lista.map((ar) => (ar.id === dados.id ? aplicarAtualizacao(ar, dados) : ar))
      );
    }

    socket.on("ar_atualizado", handleArAtualizado);
    return () => {
      socket.off("ar_atualizado", handleArAtualizado);
    };
  }, [socket]);

  const defaultValue = {
    salas: ["robotica", "estudo de info"],
    marcaModelo: [
      { marca: "hitachi", modelo: "modelo 1" },
      { marca: "Midea", modelo: "modelo 1" },
    ],
  };

  const addAr = () => {
    // console.log("addAr");
    setExibirAddForm(true);
  };

  const handleDelete = (index) => {
    console.log("delete");
  };

  const handleEdit = (id) => {
    setIdEdit(id);
    setExibirEditForm(true);
  };

  const handleOnOff = (id, state, temperatura) => {
    const api = getApiAddress();
    const cmd = state == "ligado" ? "Desligar" : "ligar " + Math.trunc(temperatura);

    fetch(api.database + "/ar-cadastrados/" + id + "/enviar-comando", {
      method: "POST",
      headers: {
        "Content-type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({
        comando_nome: cmd,
      }),
    })
      .then((res) => {
        return res.json();
      })
      .then((json) => {
        if (json.status == "ok") {
          alert("comando enviado");
        } else {
          alert(json.mensagem);
        }
      });
  };

  // const { columns, rows } = authorsTableData();
  const { columns: aColumns, rows: aRows } = arCondTableData(
    condicionadores,
    handleDelete,
    handleEdit,
    handleOnOff
  );

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox pt={6} pb={3}>
        <Grid container spacing={6}>
          {/* <Grid item xs={12}>
            <Card>
              <MDBox
                mx={2}
                mt={-3}
                py={3}
                px={2}
                variant="gradient"
                bgColor="info"
                borderRadius="lg"
                coloredShadow="info"
              >
                <MDTypography variant="h6" color="white">
                  Authors Table
                </MDTypography>
              </MDBox>
              <MDBox pt={3}>
                <DataTable
                  table={{ columns, rows }}
                  isSorted={false}
                  entriesPerPage={false}
                  showTotalEntries={false}
                  noEndBorder
                />
              </MDBox>
            </Card>
          </Grid> */}
          <Grid item xs={12}>
            <Card>
              <MDBox
                mx={2}
                mt={-3}
                py={3}
                px={2}
                variant="gradient"
                bgColor="info"
                borderRadius="lg"
                coloredShadow="info"
              >
                <MDTypography variant="h6" color="white">
                  Condicionadores de Ar
                </MDTypography>
                <IconButton onClick={(e) => addAr(e)}>
                  <Icon>add</Icon>
                </IconButton>
              </MDBox>
              <MDBox pt={3}>
                <DataTable
                  table={{ columns: aColumns, rows: aRows }}
                  isSorted={false}
                  entriesPerPage={false}
                  showTotalEntries={false}
                  noEndBorder
                />
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>
      <ArAddForm
        defaultValue={defaultValue}
        showForm={exibirAddForm}
        setShowForm={setExibirAddForm}
        isToUpdate={update}
        setIsToUpdate={setUpdate}
      />
      <ArEditForm
        defaultValue={{ id: idEdit }}
        showForm={exibirEditForm}
        setShowForm={setExibirEditForm}
        isToUpdate={update}
        setIsToUpdate={setUpdate}
      />
      <Footer />
    </DashboardLayout>
  );
}

export default Tables;
