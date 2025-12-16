export default function Benefits(){
  // Tu video real de YouTube
  const YT_ID = "R7jd6Bo5Wok";

  return (
    <section className="section">
      <div className="container benefits-grid">
        {/* Video — ocupa el mismo ancho que el texto */}
        <div className="videoWrap">
          <iframe
            src={`https://www.youtube.com/embed/${YT_ID}?rel=0&modestbranding=1`}
            title="Video corporativo FireSystems"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        {/* Texto al lado */}
        <div className="benefits">
          <h3>Beneficios de nuestro trabajo</h3>
          <p>
           Aseguramos la continuidad de su operación con soluciones especializadas en protección contra incendios y gases. Con 20 años de experiencia y estricto cumplimiento NFPA
          </p>
          <p>
            unificamos diseño, instalación y mantenimiento en un solo proveedor, aplicando tecnología avanzada de detección y supresión (incluidos gases tóxicos y explosivos) para reducir el riesgo operativo y acortar tiempos de respuesta.
          </p>
          <ul class="kpi-chips">
             <li><strong>20+</strong><span>Años de experiencia</span></li>
             <li><strong>480+</strong><span>Clientes</span></li>
             <li><strong>NFPA</strong><span>Cumplimiento</span></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
