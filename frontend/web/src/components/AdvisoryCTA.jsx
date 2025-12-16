import bg from "../assets/Información-general.png"; 

export default function AdvisoryCTA(){
  return (
    <section className="container" style={{paddingBottom: "56px"}}>
      <div className="cta-banner" style={{ backgroundImage:`url(${bg})` }}>
        <div className="cta-overlay"></div>

        <div className="cta-inner">
          <div className="cta-content">
            <div className="cta-title">¿Quieres asesoramiento?</div>
            <p style={{maxWidth:850, margin:0, color:"#f5f5f5"}}>
Analizamos sus riesgos y le proponemos soluciones seguras y normadas.
            </p>
          </div>
          <a href="contacto" className="btn-white">Obtenga nuestro asesoramiento</a>
        </div>
      </div>
    </section>
  );
}
