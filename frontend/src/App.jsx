import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar    from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import Lots      from "./pages/Lots";
import Saisie    from "./pages/Saisie";
import Alertes   from "./pages/Alertes";

export default function App() {
  return (
    <BrowserRouter>
      <div style={{ display:"flex", minHeight:"100vh", background:"#0a0a0f" }}>
        <Navbar />
        <main style={{ flex:1, overflow:"auto", minWidth:0 }}>
          <Routes>
            <Route path="/"        element={<Dashboard />} />
            <Route path="/lots"    element={<Lots />}      />
            <Route path="/saisie"  element={<Saisie />}    />
            <Route path="/alertes" element={<Alertes />}   />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}