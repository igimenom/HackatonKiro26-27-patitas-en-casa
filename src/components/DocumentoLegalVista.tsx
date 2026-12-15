import type { DocumentoLegal } from '../legal/textoLegal';

interface Props {
  documento: DocumentoLegal;
  /** Versión de la política, si procede. */
  version?: string;
}

export default function DocumentoLegalVista({ documento, version }: Props) {
  return (
    <div className="documento-legal">
      <p>
        <strong>{documento.aviso}</strong>
      </p>
      {version && <p>Versión: {version}</p>}
      {documento.secciones.map((s) => (
        <section key={s.titulo}>
          <h3>{s.titulo}</h3>
          <p>{s.texto}</p>
        </section>
      ))}
    </div>
  );
}
