import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";

/* ====== LOGOS MODO CLARO (COLOR) ====== */
import AENOR from "../assets/AENOR.png";
import ANAB from "../assets/ANAB.png";
import BSI from "../assets/BSI.png";
import CE from "../assets/CE.png";
import DIN from "../assets/DIN.png";
import ETL from "../assets/ETL.png";
import FM from "../assets/FM.png";
import IAF from "../assets/IAF.png";
import IQ_NET from "../assets/IQ-NET.png";
import NFPA from "../assets/NFPA.png";
import TUVE_CERT from "../assets/Tuve-Cert.png";
import UKAS from "../assets/UKAS.png";
import UL from "../assets/UL.png";
import Vds from "../assets/Vds.png";
import Veritas from "../assets/Veritas.png";

/* ====== LOGOS MODO OSCURO (BLANCO) ====== */
import AENOR_DARK from "../assets/Certificacionesenblanco/AENOR.png";
import ANAB_DARK from "../assets/Certificacionesenblanco/ANAB.png";
import BSI_DARK from "../assets/Certificacionesenblanco/BSI.png";
import CE_DARK from "../assets/Certificacionesenblanco/CE.png";
import DIN_DARK from "../assets/Certificacionesenblanco/DIN.png";
import ETL_DARK from "../assets/Certificacionesenblanco/ETL.png";
import FM_DARK from "../assets/Certificacionesenblanco/FM.png";
import IAF_DARK from "../assets/Certificacionesenblanco/IAF.png";
import IQNET_DARK from "../assets/Certificacionesenblanco/IQNET.png";
import NFPA_DARK from "../assets/Certificacionesenblanco/NFPA.png";
import TUV_CERT_DARK from "../assets/Certificacionesenblanco/TUV-CERT.png";
import UKAS_DARK from "../assets/Certificacionesenblanco/UKAS.png";
import UL_DARK from "../assets/Certificacionesenblanco/UL.png";
import Vds_DARK from "../assets/Certificacionesenblanco/VdS.png";
import Veritas_DARK from "../assets/Certificacionesenblanco/Bureau-Veritas.png";

/* ====== ARRAYS DE LOGOS ====== */
const logosLight = [
  { src: AENOR, alt: "AENOR" },
  { src: ANAB, alt: "ANAB" },
  { src: BSI, alt: "BSI" },
  { src: CE, alt: "CE" },
  { src: DIN, alt: "DIN" },
  { src: ETL, alt: "ETL" },
  { src: FM, alt: "FM" },
  { src: IAF, alt: "IAF" },
  { src: IQ_NET, alt: "IQ-NET" },
  { src: NFPA, alt: "NFPA" },
  { src: TUVE_CERT, alt: "Tuve-Cert" },
  { src: UKAS, alt: "UKAS" },
  { src: UL, alt: "UL" },
  { src: Vds, alt: "VdS" },
  { src: Veritas, alt: "Veritas" },
];

const logosDark = [
  { src: AENOR_DARK, alt: "AENOR" },
  { src: ANAB_DARK, alt: "ANAB" },
  { src: BSI_DARK, alt: "BSI" },
  { src: CE_DARK, alt: "CE" },
  { src: DIN_DARK, alt: "DIN" },
  { src: ETL_DARK, alt: "ETL" },
  { src: FM_DARK, alt: "FM" },
  { src: IAF_DARK, alt: "IAF" },
  { src: IQNET_DARK, alt: "IQ-NET" },
  { src: NFPA_DARK, alt: "NFPA" },
  { src: TUV_CERT_DARK, alt: "Tuve-Cert" },
  { src: UKAS_DARK, alt: "UKAS" },
  { src: UL_DARK, alt: "UL" },
  { src: Vds_DARK, alt: "VdS" },
  { src: Veritas_DARK, alt: "Veritas" },
];

export default function CertsCarousel() {
  // Detecta si el tema actual es dark leyendo <html data-theme="...">
  const [isDark, setIsDark] = useState(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.getAttribute("data-theme") === "dark";
  });

  useEffect(() => {
    if (typeof document === "undefined") return;

    const root = document.documentElement;

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === "data-theme") {
          const value = root.getAttribute("data-theme");
          setIsDark(value === "dark");
        }
      }
    });

    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    return () => observer.disconnect();
  }, []);

  const activeLogos = isDark ? logosDark : logosLight;
  const strip = [...activeLogos, ...activeLogos];

  return (
    <section className="certs-wrap" aria-label="Certificaciones y alianzas">
      <div className="container">
        <div className="certs-strip">
          <Swiper
            modules={[Autoplay, FreeMode]}
            loop
            freeMode
            speed={3000}
            autoplay={{ delay: 0, disableOnInteraction: false, pauseOnMouseEnter: true }}
            slidesPerView={2}
            spaceBetween={28}
            breakpoints={{
              640: { slidesPerView: 3, spaceBetween: 36 },
              768: { slidesPerView: 3, spaceBetween: 40 },
              1024: { slidesPerView: 4, spaceBetween: 48 },
              1280: { slidesPerView: 5, spaceBetween: 56 },
            }}
          >
            {strip.map((l, i) => (
              <SwiperSlide key={i}>
                <img
                  className="cert-logo"
                  src={l.src}
                  alt={l.alt}
                  loading="lazy"
                  decoding="async"
                />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
