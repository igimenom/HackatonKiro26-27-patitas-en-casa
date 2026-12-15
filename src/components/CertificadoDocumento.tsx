import type { Certificado, LineaCertificado } from '../models';
import { formatearFechaLarga } from '../services/certificadoService';
import { MEDIOS_PAGO, formatearEuros } from '../services/donacionService';
import TablaResponsive from './TablaResponsive';

export function etiquetaMedioPago(medio: string): string {
  return MEDIOS_PAGO.find((m) => m.valor === medio)?.etiqueta ?? medio;
}

/** Marca textual de donación periódica («Periódica (anual)») o cadena vacía. */
export function marcaPeriodica(linea: LineaCertificado): string {
  if (!linea.periodica) return '';
  return linea.periodicidad ? `Periódica (${linea.periodicidad})` : 'Periódica';
}

export interface CertificadoDocumentoProps {
  certificado: Certificado;
}

/** Render del certificado (individual o anual) con todos los datos del art. 24 de la Ley 49/2002. */
export default function CertificadoDocumento({ certificado }: CertificadoDocumentoProps) {
  const anual = certificado.tipo === 'anual';
  const linea = certificado.lineas[0];

  return (
    <article className="certificado" aria-labelledby="titulo-certificado">
      <header>
        <h2 id="titulo-certificado">
          {anual ? `Certificado anual de donaciones ${certificado.ejercicio}` : 'Certificado de donación'}
        </h2>
        <p>
          Código: <strong>{certificado.codigo}</strong>
        </p>
        <p>Fecha de expedición: {formatearFechaLarga(certificado.fechaExpedicion)}</p>
      </header>

      <section aria-labelledby="cert-entidad">
        <h3 id="cert-entidad">Entidad beneficiaria</h3>
        <p>{certificado.entidad.denominacion}</p>
        <p>NIF: {certificado.entidad.nif}</p>
        <p>Domicilio fiscal: {certificado.entidad.domicilioFiscal}</p>
      </section>

      <section aria-labelledby="cert-donante">
        <h3 id="cert-donante">Donante</h3>
        <p>{certificado.donante.nombre}</p>
        <p>NIF: {certificado.donante.nif}</p>
        <p>Domicilio fiscal: {certificado.donante.domicilioFiscal}</p>
      </section>

      {anual ? (
        <section aria-labelledby="cert-donacion">
          <h3 id="cert-donacion">Donaciones del ejercicio {certificado.ejercicio}</h3>
          <TablaResponsive
            titulo={`Donaciones del ejercicio ${certificado.ejercicio}`}
            columnas={[
              { clave: 'fecha', titulo: 'Fecha', render: (l) => formatearFechaLarga(l.fecha) },
              { clave: 'importe', titulo: 'Importe', render: (l) => formatearEuros(l.importeCentimos) },
              { clave: 'medio', titulo: 'Medio de pago', render: (l) => etiquetaMedioPago(l.medioPago) },
              { clave: 'periodica', titulo: 'Periodicidad', render: (l) => marcaPeriodica(l) || 'Puntual' },
            ]}
            filas={certificado.lineas}
            idFila={(l) => l.donacionId}
          />
          <p>
            Total del ejercicio: <strong>{formatearEuros(certificado.totalCentimos)}</strong> (
            {certificado.totalEnLetra})
          </p>
          <p>Destino: {certificado.destino}</p>
        </section>
      ) : (
        <section aria-labelledby="cert-donacion">
          <h3 id="cert-donacion">Donación</h3>
          <p>Fecha de la donación: {formatearFechaLarga(linea.fecha)}</p>
          <p>
            Importe: {formatearEuros(linea.importeCentimos)} ({certificado.totalEnLetra})
          </p>
          <p>Medio de pago: {etiquetaMedioPago(linea.medioPago)}</p>
          <p>Destino: {certificado.destino}</p>
        </section>
      )}

      <section aria-labelledby="cert-clausulas">
        <h3 id="cert-clausulas">Cláusulas</h3>
        <p>{certificado.clausulaAcogimiento}</p>
        <p>{certificado.clausulaIrrevocabilidad}</p>
      </section>

      {/* Pie visual para el papel (R-F2-02.6). aria-hidden: código y fecha ya se leen en la cabecera. */}
      <footer className="certificado-pie" aria-hidden="true">
        {certificado.codigo} · Expedido el {formatearFechaLarga(certificado.fechaExpedicion)}
      </footer>
    </article>
  );
}
