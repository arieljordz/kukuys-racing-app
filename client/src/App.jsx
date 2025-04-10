import { useState } from "react";
import "./App.css";
import KukuysRace from "./component/KukuysRace";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
// import { ThemeProvider } from "./customPages/ThemeContext";
import "bootstrap/dist/css/bootstrap.min.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import 'bootstrap/dist/css/bootstrap.min.css';


function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <ToastContainer position="top-right" autoClose={2000} />
      <KukuysRace />
    </>
  );
}

export default App;
