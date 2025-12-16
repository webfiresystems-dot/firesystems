export default function About() {
  return (
    <section id="empresa" className="section about">
      <div className="container">
        <h2 className="section-title">Sobre nosotros</h2>
        <div className="section-underline" />

        <div className="about-grid">
          <div>
            <p>
              Somos Fire Systems S.A., especialistas en diseño, instalación, inspección y
              mantenimiento de sistemas de detección y alarma
            </p>
            <ul>
              <li>Detección de gases explosivos. </li>
              <li>Detección de gases tóxicos.</li>
              <li>Supresión de incendios.</li>
            </ul>
          </div>

          <div>
            <p>
              Con 20 años de experiencia y cumplimiento estricto NFPA, integramos
              ingeniería y tecnología para proteger vidas, activos y asegurar la
              continuidad operativa en comercio, industria, oficinas y almacenes
            </p>
            <a href="empresa" className="btn-outline">
              Leer más
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
