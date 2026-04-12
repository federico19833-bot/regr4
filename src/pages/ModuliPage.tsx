import { Navigate } from "react-router-dom";

/** Reindirizza alla pagina Firma documento, sezione moduli ufficiali in basso */
const ModuliPage = () => (
  <Navigate to={{ pathname: "/sign", hash: "moduli-officiali" }} replace />
);

export default ModuliPage;
