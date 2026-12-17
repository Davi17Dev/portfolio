import React from "react";
import ReactDOM from "react-dom/client";
import Elias from "../components/EliasHero/EliasHero.tsx";
import { SOBRE } from "../dados/sobre.js";
import "../tailwind.css";
import "./sobre.css";
import Historia from "./Historia.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(<><Elias {...SOBRE} /><Historia /></>);
