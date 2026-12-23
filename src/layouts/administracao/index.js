import { useState } from "react";

import AppBar from "@mui/material/AppBar";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";

import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";

import LogsTab from "layouts/administracao/components/LogsTab";
import UsuariosTab from "layouts/administracao/components/UsuariosTab";

function Administracao() {
  const [aba, setAba] = useState(0);

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox pt={6} pb={3}>
        <Grid container spacing={6}>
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
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap={2}
              >
                <MDTypography variant="h6" color="white">
                  Administração
                </MDTypography>
                <AppBar position="static" sx={{ width: "auto", minWidth: 320 }}>
                  <Tabs value={aba} onChange={(_e, valor) => setAba(valor)}>
                    <Tab label="Usuários" icon={<Icon fontSize="small">group</Icon>} />
                    <Tab label="Logs" icon={<Icon fontSize="small">history</Icon>} />
                  </Tabs>
                </AppBar>
              </MDBox>
              {aba === 0 ? <UsuariosTab /> : <LogsTab />}
            </Card>
          </Grid>
        </Grid>
      </MDBox>
      <Footer />
    </DashboardLayout>
  );
}

export default Administracao;
