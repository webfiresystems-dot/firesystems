import visionImg from "../assets/vision.png";
import misionImg from "../assets/mision.png";
import mascota from "../assets/mascota.png";
import AdvisoryCTA from "../components/AdvisoryCTA";

export default function Empresa() {
  return (
    <>
      {/* ======= SOBRE NOSOTROS ======= */}
      <section className="section empresa">
        <div className="container">
          <h2 className="section-title center">Conoce sobre nosotros</h2>
          <div className="section-underline center" />

          <div className="empresa-grid">
            {/* HISTORIA */}
            <div className="historia">
              <br />
              <br />
              <h3 className="empresa-subtitle">Nuestra historia</h3>
              <div className="mini-underline" />
              <p>
                Desde el 22 de octubre de 2005, Fire Systems S.A. ha consolidado
                una trayectoria de excelencia en protección contra incendios y
                detección de gases. Sobre la base de cumplimiento estricto de
                NFPA, ingeniería especializada y tecnología de alto desempeño,
                hemos evolucionado de proyecto técnico a aliado estratégico para
                empresas de comercio, industria, oficinas y centros de
                almacenamiento en Costa Rica.
                <br />
                <br />
                Dos décadas después, nuestro sello se mantiene intacto: seguridad
                sin improvisación, tiempos de respuesta eficientes y soluciones
                que aseguran la continuidad operativa de cada cliente.
              </p>
            </div>

            {/* VISIÓN */}
            <div className="vm-item">
              <div className="vm-circle">
                <img className="vm-img" src={visionImg} alt="Nuestra visión" />
              </div>
              <h4 className="vm-title">Nuestra visión</h4>
              <p className="vm-text">
                Comprometidos con salvaguardar vidas y patrimonio, brindando un
                excelente servicio a nivel nacional e internacional, basado en
                liderazgo, la innovación y valores tanto éticos como morales que
                garantizan un buen desarrollo de proyectos.
              </p>
            </div>

            {/* MISIÓN */}
            <div className="vm-item">
              <div className="vm-circle">
                <img className="vm-img" src={misionImg} alt="Nuestra misión" />
              </div>
              <h4 className="vm-title">Nuestra misión</h4>
              <p className="vm-text">
                Crear espacios de trabajo seguros para los colaboradores y
                bienes, aplicando tecnología y experiencia en protección contra
                incendios. Garantizamos seguridad y confianza mediante una
                capacitación constante para soluciones efectivas y adaptadas a
                necesidades.
              </p>
            </div>
          </div>

          <h2 className="section-title center" style={{ marginTop: 48 }}>
            ¿Por qué un sistema contra incendios?
          </h2>
          <div className="section-underline center" />
          <p className="lead center">
            Los sistemas contra incendio son esenciales para proteger vidas,
            activos y continuidad operativa: permiten detección y respuesta
            temprana, reducen paros y pérdidas, y resguardan equipos e
            infraestructura. Diseñados bajo normas NFPA, aportan cumplimiento
            técnico y legal, gestionan el riesgo reputacional y se adaptan a
            comercio, industria, oficinas y almacenes para un control integral
            sin improvisación.
          </p>
        </div>
      </section>

      {/* ======= NUESTRA MASCOTA (Empresa) ======= */}
      <section className="section empresa-mascot">
        <div className="container empresa-mascot-grid">
          {/* TEXTO AHORA VA PRIMERO */}
          <div className="empresa-mascot-copy">
            <h2 className="section-title center-sm">Mascota Badak</h2>
            <p className="lead">
              Badak es más que una mascota: es el emblema de una leyenda.
              Inspirado en el rinoceronte que, según la tradición asiática,
              emerge de la selva para apagar incendios con sus poderosas patas,
              representa la valentía y protección que también definen a Fire
              Systems.
            </p>
            <p className="lead">
              Así como este guardián mitológico protege su hábitat, nosotros
              protegemos vidas y patrimonios con tecnología, compromiso y pasión
              por la seguridad.
            </p>
          </div>

          {/* IMAGEN AHORA VA DESPUÉS */}
          <img
            src={mascota}
            alt="Mascota Fire Systems"
            className="empresa-mascot-img"
          />
        </div>
      </section>

      {}
      <AdvisoryCTA />
    </>
  );
}
