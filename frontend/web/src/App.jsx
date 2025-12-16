import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import HeroCarousel from "./components/HeroCarousel";
import CertsCarousel from "./components/CertsCarousel";
import Services from "./components/Services";
import About from "./components/About";
import AdvisoryCTA from "./components/AdvisoryCTA";
import BlogSection from "./components/Blog";
import Footer from "./components/Footer";
import ChatbotWidget from "./components/ChatbotWidget";
import WhatsAppWidget from "./components/WhatsAppWidget";
import BlogSidebarWidget from "./components/BlogSidebarWidget";
import BeneficiosYResultados from "./components/beneficiosyresultados";

import Empresa from "./pages/Empresa";
import Servicios from "./pages/Servicios";
import Contacto from "./pages/Contacto";
import BlogPage from "./pages/Blog";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import Extintores from "./pages/Extintores";
import ExtintoresLanding from "./pages/ExtintoresLanding";
import CrearBlog from "./pages/CrearBlog";
import Tienda from "./pages/Tienda";
import Pedidos from "./pages/Pedidos";

function HomePage() {
  return (
    <>
      <HeroCarousel />
      <CertsCarousel />
      <div className="container">
        <Services />
      </div>
      {/* Sección "Sobre nosotros" */}
      <About />
      {/* Sección combinada Beneficios + Resultados */}
      <BeneficiosYResultados />
      <AdvisoryCTA />
      <BlogSection />
    </>
  );
}

/* === APP principal === */
export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="/empresa" element={<Empresa />} />
        <Route path="/servicios" element={<Servicios />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/extintores" element={<Extintores />} />
        <Route path="/extintoreslanding" element={<ExtintoresLanding />} />
        <Route path="/blog/nuevo" element={<CrearBlog />} />
        {/* NUEVO: Tienda */}
        <Route path="/tienda" element={<Tienda />} />
        {/* NUEVO: Pedidos */}
        <Route path="/pedidos" element={<Pedidos />} />
      </Routes>

      {/* Widgets globales flotantes (orden de apilado: WA, Chatbot, Blog) */}
      <WhatsAppWidget />
      <ChatbotWidget />
      <BlogSidebarWidget />

      <Footer />
    </BrowserRouter>
  );
}
