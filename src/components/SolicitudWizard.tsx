"use client";

import { prepararImagenOCR } from "@/lib/ocr-image";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  Send,
  UploadCloud,
} from "lucide-react";
import type { DependenciaVista } from "@/lib/dependencias";
import type { OficioVista, ResultadoEnvioOficio } from "@/lib/oficios";
import {
  CAMPOS,
  analizarOCR,
  camposVacios,
  confianzasCero,
  esBajaConfianza,
  type CampoSolicitud,
  type CamposSolicitud,
  type Confianzas,
  type PalabraOCR,
} from "@/lib/ocr-parsers";

type Paso = 1 | 2 | 3 | 4;
type FaseConfirmacion = "seleccion" | "revision" | "resultado";

const PASOS = ["Documento", "Lectura OCR", "Revisión", "Confirmación"];
const TIPOS_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const TAMANO_MAXIMO = 5 * 1024 * 1024;

const ETIQUETAS_CAMPO: Record<CampoSolicitud, string> = {
  folio: "Folio del documento",
  nombreEstablecimiento: "Nombre del establecimiento",
  giro: "Giro",
  domicilio: "Domicilio",
  propietario: "Propietario",
};

function traducirEstado(estado: string): string {
  const traducciones: Record<string, string> = {
    "loading tesseract core": "Preparando el lector…",
    "initializing tesseract": "Inicializando el lector…",
    "loading language traineddata": "Cargando el idioma español…",
    "initializing api": "Listo para leer…",
    "recognizing text": "Leyendo el documento…",
  };
  return traducciones[estado] ?? "Procesando el documento…";
}

export default function SolicitudWizard({
  dependencias,
}: {
  dependencias: DependenciaVista[];
}) {
  const [paso, setPaso] = useState<Paso>(1);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);

  const [procesandoOCR, setProcesandoOCR] = useState(false);
  const [progresoOCR, setProgresoOCR] = useState(0);
  const [estadoOCR, setEstadoOCR] = useState("");
  const [errorOCR, setErrorOCR] = useState<string | null>(null);

  const [campos, setCampos] = useState<CamposSolicitud>(camposVacios);
  const [confianzas, setConfianzas] = useState<Confianzas>(confianzasCero);
  const [editados, setEditados] = useState<Set<CampoSolicitud>>(new Set());
  const [fuente, setFuente] = useState<"ocr" | "manual">("ocr");
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);

  const [confirmado, setConfirmado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [fase, setFase] = useState<FaseConfirmacion>("seleccion");
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);
  const [solicitudId, setSolicitudId] = useState<string | undefined>(undefined);
  const [solicitudFolio, setSolicitudFolio] = useState("");
  const [oficios, setOficios] = useState<OficioVista[]>([]);
  const [resultados, setResultados] = useState<ResultadoEnvioOficio[]>([]);

  const workerRef = useRef<{ terminate: () => Promise<unknown> } | null>(null);

  useEffect(() => {
    return () => {
      if (vistaPrevia) URL.revokeObjectURL(vistaPrevia);
    };
  }, [vistaPrevia]);

  async function usarArchivo(seleccionado: File) {
    setErrorArchivo(null);

    if (!TIPOS_PERMITIDOS.includes(seleccionado.type)) {
      setErrorArchivo(
        "Usa una imagen JPG, PNG o WEBP, o un PDF de una sola página.",
      );
      return;
    }
    if (seleccionado.size > TAMANO_MAXIMO) {
      setErrorArchivo("El archivo pesa más de 5 MB. Usa uno más pequeño.");
      return;
    }

    if (seleccionado.type === "application/pdf") {
      try {
        const documento = await PDFDocument.load(
          await seleccionado.arrayBuffer(),
        );
        if (documento.getPageCount() !== 1) {
          setErrorArchivo("El PDF debe tener una sola página.");
          return;
        }
      } catch {
        setErrorArchivo(
          "No pudimos leer el PDF. Comprueba que no esté dañado.",
        );
        return;
      }
    }

    setArchivo(seleccionado);
    setVistaPrevia(URL.createObjectURL(seleccionado));
    setErrorOCR(null);
  }

  function alSeleccionar(evento: ChangeEvent<HTMLInputElement>) {
    const seleccionado = evento.target.files?.[0];
    if (seleccionado) void usarArchivo(seleccionado);
  }

  function alSoltar(evento: DragEvent<HTMLDivElement>) {
    evento.preventDefault();
    setArrastrando(false);
    const seleccionado = evento.dataTransfer.files?.[0];
    if (seleccionado) void usarArchivo(seleccionado);
  }

  async function ejecutarOCR() {
    if (!archivo) return;
    setErrorOCR(null);
    setProgresoOCR(0);
    setProcesandoOCR(true);

    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const worker = await createWorker("spa", 1, {
        workerPath: "/tesseract/worker.min.js",
        corePath: "/tesseract/core",
        langPath: "/tesseract/lang",
        gzip: false,
        logger: (mensaje) => {
          if (mensaje.status === "recognizing text") {
            setProgresoOCR(Math.round(mensaje.progress * 100));
          }
          setEstadoOCR(traducirEstado(mensaje.status));
        },
      });
      workerRef.current = worker;

      const imagenPreparada = await prepararImagenOCR(archivo);

      await worker.setParameters({
        tessedit_pageseg_mode: PSM.AUTO,
        preserve_interword_spaces: "1",
        user_defined_dpi: "300",
      });

      const resultado = await worker.recognize(imagenPreparada);

      console.info("Texto detectado por OCR:", resultado.data.text);
      const palabras: PalabraOCR[] = (resultado.data.words ?? []).map(
        (palabra) => ({
          texto: palabra.text,
          confianza: palabra.confidence,
        }),
      );
      const analisis = analizarOCR(resultado.data.text ?? "", palabras);

      setCampos(analisis.campos);
      setConfianzas(analisis.confianzas);
      setFuente("ocr");
      setEditados(new Set());
      setProgresoOCR(100);
      setPaso(3);
    } catch (error) {
      console.error("Error en OCR:", error);
      setErrorOCR(
        "No pudimos leer el documento automáticamente. Puedes capturar los datos a mano; el flujo continúa igual.",
      );
    } finally {
      if (workerRef.current) {
        await workerRef.current.terminate();
        workerRef.current = null;
      }
      setProcesandoOCR(false);
    }
  }

  function usarCapturaManual() {
    setFuente("manual");
    setCampos(camposVacios());
    setConfianzas(confianzasCero());
    setEditados(new Set(CAMPOS));
    setErrorOCR(null);
    setErrorFormulario(null);
    setPaso(3);
  }

  function actualizarCampo(campo: CampoSolicitud, valor: string) {
    setCampos((anteriores) => ({ ...anteriores, [campo]: valor }));
    setEditados((anteriores) => new Set(anteriores).add(campo));
  }

  function continuarAlaConfirmacion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const faltantes = CAMPOS.filter((campo) => !campos[campo].trim());
    if (faltantes.length > 0) {
      setErrorFormulario(
        "Completa los cinco campos para poder confirmar la solicitud.",
      );
      return;
    }
    setErrorFormulario(null);
    setFase("seleccion");
    setPaso(4);
  }

  function alternarDependencia(id: string) {
    setSeleccionadas((anteriores) =>
      anteriores.includes(id)
        ? anteriores.filter((valor) => valor !== id)
        : [...anteriores, id],
    );
  }

  async function generarOficios() {
    if (!confirmado || seleccionadas.length === 0) return;
    setGuardando(true);
    setErrorGuardado(null);

    try {
      const respuesta = await fetch("/api/oficios/generar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...campos,
          fuente,
          confianzas,
          documento: {
            nombre: archivo?.name ?? 'Captura manual (sin archivo adjunto)',
            mime: archivo?.type ?? '',
            tamano: archivo?.size ?? 0,
          },
          dependenciaIds: seleccionadas,
          solicitudId,
        }),
      });
      const datos: {
        error?: string;
        ok?: boolean;
        solicitudId?: string;
        solicitudFolio?: string;
        oficios?: OficioVista[];
      } = await respuesta.json();

      if (
        !respuesta.ok ||
        !datos.ok ||
        !datos.solicitudId ||
        !datos.solicitudFolio ||
        !datos.oficios
      ) {
        setErrorGuardado(
          datos.error ?? "No pudimos generar los oficios. Intenta de nuevo.",
        );
        return;
      }
      setSolicitudId(datos.solicitudId);
      setSolicitudFolio(datos.solicitudFolio);
      setOficios(datos.oficios);
      setFase("revision");
    } catch {
      setErrorGuardado(
        "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function enviarOficios() {
    if (oficios.length === 0) return;
    setGuardando(true);
    setErrorGuardado(null);

    try {
      const respuesta = await fetch("/api/oficios/enviar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oficioIds: oficios.map((oficio) => oficio.id) }),
      });
      const datos: {
        error?: string;
        ok?: boolean;
        resultados?: ResultadoEnvioOficio[];
      } = await respuesta.json();

      if (!respuesta.ok || !datos.ok || !datos.resultados) {
        setErrorGuardado(
          datos.error ?? "No pudimos enviar los oficios. Intenta de nuevo.",
        );
        return;
      }
      setResultados(datos.resultados);
      setFase("resultado");
    } catch {
      setErrorGuardado(
        "No pudimos conectar con el servidor. Los oficios quedaron guardados para enviarlos después.",
      );
    } finally {
      setGuardando(false);
    }
  }

  function reiniciar() {
    setPaso(1);
    setFase("seleccion");
    setArchivo(null);
    setVistaPrevia(null);
    setCampos(camposVacios());
    setConfianzas(confianzasCero());
    setEditados(new Set());
    setConfirmado(false);
    setErrorGuardado(null);
    setErrorOCR(null);
    setProgresoOCR(0);
    setSeleccionadas([]);
    setSolicitudId(undefined);
    setSolicitudFolio("");
    setOficios([]);
    setResultados([]);
  }

  if (fase === "resultado") {
    const enviados = resultados.filter(
      (resultado) => resultado.estado === "enviado",
    ).length;
    return (
      <section className="tarjeta p-6 sm:p-10" role="status" aria-live="polite">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-900">
          <Check aria-hidden="true" size={36} />
        </span>
        <h1 className="mt-6 font-serif text-3xl font-bold text-barro-900">
          Oficios procesados
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
          La solicitud <strong className="text-tinta">{solicitudFolio}</strong>{" "}
          quedó registrada. Se enviaron {enviados} de {resultados.length}{" "}
          oficios.
        </p>

        <ul className="mt-8 space-y-3">
          {resultados.map((resultado) => (
            <li
              key={resultado.folio}
              className="rounded-xl border border-barro-300 bg-white p-4"
            >
              <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-barro-900">
                {resultado.folio}
                <span
                  className={`rounded-full px-3 py-1 text-sm font-bold ${
                    resultado.estado === "enviado"
                      ? "bg-emerald-50 text-emerald-900"
                      : "bg-red-50 text-red-900"
                  }`}
                >
                  {resultado.estado === "enviado" ? "Enviado" : "Error"}
                </span>
              </p>
              <p className="mt-1 text-base text-tinta-suave">
                Destinatario: {resultado.destinatario}
              </p>
              {resultado.error && (
                <p className="mt-2 text-base font-semibold text-red-900">
                  {resultado.error}
                </p>
              )}
            </li>
          ))}
        </ul>

        <p className="mt-6 text-base text-tinta-suave">
          Aun los envíos con error quedan registrados en «Correos enviados» y en
          la bitácora.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/seguimiento" className="boton-primario">
            Ver seguimiento
          </Link>
          <Link href="/correos" className="boton-secundario">
            Ver correos enviados
          </Link>
          <button
            type="button"
            onClick={reiniciar}
            className="boton-secundario"
          >
            Capturar otra
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <nav aria-label="Progreso de la solicitud">
        <ol className="grid grid-cols-4 gap-2">
          {PASOS.map((nombre, indice) => {
            const numero = indice + 1;
            const actual = numero === paso;
            const completo = numero < paso;
            return (
              <li key={nombre}>
                <div
                  aria-current={actual ? "step" : undefined}
                  className={`flex min-h-[60px] items-center gap-2 rounded-xl border px-2 py-2 text-sm font-semibold sm:px-3 sm:text-base ${
                    actual
                      ? "border-barro-700 bg-barro-700 text-white"
                      : completo
                        ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                        : "border-barro-300 bg-white text-tinta-suave"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current font-bold"
                  >
                    {completo ? <Check size={18} /> : numero}
                  </span>
                  <span className="hidden sm:inline">{nombre}</span>
                </div>
              </li>
            );
          })}
        </ol>
        <div
          role="progressbar"
          aria-label="Avance de la solicitud"
          aria-valuenow={paso * 25}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-4 h-3 w-full overflow-hidden rounded-full bg-barro-200"
        >
          <div
            className="h-full rounded-full bg-barro-700 transition-all"
            style={{ width: `${paso * 25}%` }}
          />
        </div>
        <p className="mt-2 text-sm font-semibold text-tinta-suave">
          Paso {paso} de 4 · {PASOS[paso - 1]}
        </p>
      </nav>

      {/* Paso 1: documento */}
      {paso === 1 && (
        <section
          className="tarjeta p-6 sm:p-10"
          aria-labelledby="paso-documento"
        >
          <h1
            id="paso-documento"
            className="font-serif text-3xl font-bold text-barro-900"
          >
            1. Sube el documento
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
            Arrastra el archivo al recuadro o selecciónalo desde tu equipo. Debe
            ser una imagen o un PDF de una sola página, de hasta 5 MB.
          </p>

          <div
            onDragOver={(evento) => {
              evento.preventDefault();
              setArrastrando(true);
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={alSoltar}
            className={`mt-8 rounded-2xl border-2 border-dashed p-6 transition-colors sm:p-10 ${
              arrastrando
                ? "border-barro-700 bg-papel-200"
                : "border-barro-400 bg-papel-100"
            }`}
          >
            <UploadCloud
              aria-hidden="true"
              size={40}
              className="text-barro-700"
            />
            <label htmlFor="documento" className="etiqueta mt-4">
              Documento a revisar
            </label>
            <input
              id="documento"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={alSeleccionar}
              className="campo"
              aria-describedby="ayuda-documento"
            />
            <p id="ayuda-documento" className="mt-3 text-base text-tinta-suave">
              JPG, PNG, WEBP o PDF · máximo 5 MB · una sola página si es PDF
            </p>

            {errorArchivo && (
              <p
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
              >
                <AlertCircle
                  aria-hidden="true"
                  size={20}
                  className="mt-0.5 shrink-0"
                />
                {errorArchivo}
              </p>
            )}
          </div>

          {archivo && vistaPrevia && (
            <div className="mt-8 rounded-xl border border-barro-300 bg-white p-4">
              <p className="flex items-center gap-2 text-base font-semibold text-tinta">
                <FileText
                  aria-hidden="true"
                  size={20}
                  className="text-barro-700"
                />
                Vista previa: {archivo.name}
              </p>
              <div className="mt-4 max-h-[28rem] overflow-auto rounded-lg bg-papel-100">
                {archivo.type === "application/pdf" ? (
                  <iframe
                    src={vistaPrevia}
                    title="Vista previa del documento PDF"
                    className="h-[24rem] w-full"
                  />
                ) : (
                  <Image
                    src={vistaPrevia}
                    alt="Vista previa del documento"
                    width={900}
                    height={700}
                    unoptimized
                    className="h-auto max-h-[24rem] w-full object-contain"
                  />
                )}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              className="boton-primario"
              disabled={!archivo}
              onClick={() => setPaso(2)}
            >
              Continuar al OCR
              <ArrowRight aria-hidden="true" size={20} />
            </button>
            <button
              type="button"
              onClick={usarCapturaManual}
              className="boton-secundario"
            >
              Llenar a mano
            </button>
          </div>
        </section>
      )}

      {/* Paso 2: OCR en el navegador */}
      {paso === 2 && (
        <section className="tarjeta p-6 sm:p-10" aria-labelledby="paso-ocr">
          <h1
            id="paso-ocr"
            className="font-serif text-3xl font-bold text-barro-900"
          >
            2. Leer el documento
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
            La lectura se hace en tu navegador con Tesseract en español. Revisa
            siempre los datos después: el OCR es una ayuda, no una autoridad.
          </p>

          <div className="mt-8 rounded-xl border border-barro-300 bg-papel-100 p-5">
            <p className="text-base font-semibold text-tinta">
              {archivo?.name ?? "Documento sin nombre"}
            </p>
            <p className="mt-1 text-sm text-tinta-suave">
              {archivo ? `${(archivo.size / 1024).toFixed(0)} KB` : ""}
            </p>
          </div>

          {procesandoOCR && (
            <div className="mt-8" aria-live="polite">
              <p className="text-base font-semibold text-barro-800">
                {estadoOCR || "Preparando la lectura…"}
              </p>
              <div
                role="progressbar"
                aria-label="Progreso del OCR"
                aria-valuenow={progresoOCR}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-3 h-4 w-full overflow-hidden rounded-full bg-barro-200"
              >
                <div
                  className="h-full rounded-full bg-barro-700 transition-all"
                  style={{ width: `${progresoOCR}%` }}
                />
              </div>
              <p className="mt-2 text-base font-semibold text-tinta">
                {progresoOCR}%
              </p>
            </div>
          )}

          {errorOCR && (
            <div
              role="alert"
              className="mt-8 rounded-xl border border-amber-800 bg-amber-50 p-5"
            >
              <p className="flex items-start gap-2 text-base font-semibold text-amber-900">
                <AlertCircle
                  aria-hidden="true"
                  size={20}
                  className="mt-0.5 shrink-0"
                />
                {errorOCR}
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void ejecutarOCR()}
              disabled={procesandoOCR}
              className="boton-primario"
            >
              {procesandoOCR ? (
                <>
                  <Loader2
                    aria-hidden="true"
                    size={20}
                    className="animate-spin"
                  />
                  Leyendo…
                </>
              ) : (
                "Iniciar lectura OCR"
              )}
            </button>
            <button
              type="button"
              onClick={usarCapturaManual}
              className="boton-secundario"
            >
              Capturar a mano
            </button>
            <button
              type="button"
              onClick={() => setPaso(1)}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-xl px-4 text-base font-semibold text-barro-700 hover:underline"
            >
              <ArrowLeft aria-hidden="true" size={19} />
              Cambiar documento
            </button>
          </div>
        </section>
      )}

      {/* Paso 3: revisión editable */}
      {paso === 3 && (
        <section
          className="tarjeta p-6 sm:p-10"
          aria-labelledby="paso-revision"
        >
          <h1
            id="paso-revision"
            className="font-serif text-3xl font-bold text-barro-900"
          >
            3. Revisa los datos
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
            {fuente === "ocr"
              ? "El OCR llenó estos campos. Corrige los que tengan la marca «Requiere validación» y confirma que todo sea correcto."
              : "Captura los datos del documento. Puedes avanzar aunque el OCR haya fallado."}
          </p>

          <form
            onSubmit={continuarAlaConfirmacion}
            className="mt-8 space-y-6"
            noValidate
          >
            {CAMPOS.map((campo) => {
              const baja =
                fuente === "ocr" &&
                !editados.has(campo) &&
                esBajaConfianza(confianzas[campo]);
              const id = `campo-${campo}`;
              const aviso = `aviso-${campo}`;
              return (
                <div key={campo}>
                  <label htmlFor={id} className="etiqueta">
                    {ETIQUETAS_CAMPO[campo]}
                  </label>
                  <input
                    id={id}
                    value={campos[campo]}
                    onChange={(evento) =>
                      actualizarCampo(campo, evento.target.value)
                    }
                    className={`campo ${baja ? "border-2 border-amber-700 bg-amber-50" : ""}`}
                    aria-describedby={baja ? aviso : undefined}
                  />
                  {baja && (
                    <p
                      id={aviso}
                      className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-base font-semibold text-amber-900"
                    >
                      <AlertCircle
                        aria-hidden="true"
                        size={19}
                        className="mt-0.5 shrink-0"
                      />
                      Requiere validación · confianza {confianzas[campo]}%.
                      Revísalo y corrígelo si hace falta.
                    </p>
                  )}
                </div>
              );
            })}

            <div aria-live="polite">
              {errorFormulario && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
                >
                  {errorFormulario}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button type="submit" className="boton-primario">
                Continuar a confirmación
                <ArrowRight aria-hidden="true" size={20} />
              </button>
              <button
                type="button"
                onClick={() => setPaso(fuente === "ocr" ? 2 : 1)}
                className="boton-secundario"
              >
                <ArrowLeft aria-hidden="true" size={19} />
                Volver
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Paso 4: confirmación, selección y revisión final */}
      {paso === 4 && (
        <section
          className="tarjeta p-6 sm:p-10"
          aria-labelledby="paso-confirmacion"
        >
          <h1
            id="paso-confirmacion"
            className="font-serif text-3xl font-bold text-barro-900"
          >
            4. Confirma y envía
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
            Comprueba el resumen, elige a qué dependencias se turnará y revisa
            los oficios antes de enviarlos.
          </p>

          <dl className="mt-8 grid gap-6 border-t border-barro-300 pt-8 sm:grid-cols-2">
            {CAMPOS.map((campo) => (
              <div key={campo}>
                <dt className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">
                  {ETIQUETAS_CAMPO[campo]}
                </dt>
                <dd className="mt-1 break-words text-lg font-semibold text-tinta">
                  {campos[campo]}
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">
                Origen de los datos
              </dt>
              <dd className="mt-1 text-lg font-semibold text-tinta">
                {fuente === "ocr" ? "Lectura OCR revisada" : "Captura manual"}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">
                Documento
              </dt>
              <dd className="mt-1 break-words text-lg font-semibold text-tinta">
                {archivo?.name ?? "Captura manual (sin archivo adjunto)"}
              </dd>
            </div>
          </dl>

          {fase === "seleccion" && (
            <div className="mt-8 border-t border-barro-300 pt-8">
              <label
                htmlFor="confirmado"
                className="flex min-h-[52px] items-start gap-3 text-lg"
              >
                <input
                  id="confirmado"
                  type="checkbox"
                  checked={confirmado}
                  onChange={(evento) => setConfirmado(evento.target.checked)}
                  className="mt-1 h-6 w-6 shrink-0 accent-barro-700"
                />
                Confirmo que revisé los datos y que son correctos.
              </label>

              <fieldset className="mt-8">
                <legend className="font-serif text-2xl font-bold text-barro-900">
                  Dependencias destinatarias
                </legend>
                <p className="mt-2 text-base text-tinta-suave">
                  Elige una o varias. Se generará un oficio para cada una con un
                  folio propio.
                </p>

                {dependencias.length === 0 ? (
                  <p
                    role="alert"
                    className="mt-6 rounded-xl border border-amber-800 bg-amber-50 px-4 py-3 text-base font-semibold text-amber-900"
                  >
                    Todavía no hay dependencias registradas. Pide a
                    administración que las agregue en la pantalla
                    «Dependencias».
                  </p>
                ) : (
                  <div className="mt-6 space-y-3">
                    {dependencias.map((dependencia) => (
                      <label
                        key={dependencia.id}
                        className="flex min-h-[52px] items-start gap-3 rounded-xl border border-barro-300 bg-white p-4 text-base"
                      >
                        <input
                          type="checkbox"
                          checked={seleccionadas.includes(dependencia.id)}
                          onChange={() => alternarDependencia(dependencia.id)}
                          className="mt-1 h-6 w-6 shrink-0 accent-barro-700"
                        />
                        <span>
                          <span className="block font-bold text-barro-900">
                            {dependencia.nombre} ({dependencia.siglas})
                          </span>
                          <span className="mt-1 block break-all text-sm text-tinta-suave">
                            {dependencia.correo}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>

              {errorGuardado && (
                <p
                  role="alert"
                  className="mt-6 flex items-start gap-2 rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
                >
                  <AlertCircle
                    aria-hidden="true"
                    size={20}
                    className="mt-0.5 shrink-0"
                  />
                  {errorGuardado}
                </p>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void generarOficios()}
                  className="boton-primario"
                  disabled={
                    !confirmado || seleccionadas.length === 0 || guardando
                  }
                >
                  {guardando ? (
                    <>
                      <Loader2
                        aria-hidden="true"
                        size={20}
                        className="animate-spin"
                      />
                      Generando oficios…
                    </>
                  ) : (
                    "Generar oficios para revisión"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPaso(3)}
                  className="boton-secundario"
                >
                  <ArrowLeft aria-hidden="true" size={19} />
                  Editar datos
                </button>
              </div>
            </div>
          )}

          {fase === "revision" && (
            <div
              className="mt-8 border-t border-barro-300 pt-8"
              aria-live="polite"
            >
              <h2 className="font-serif text-2xl font-bold text-barro-900">
                Revisión final de oficios
              </h2>
              <p className="mt-2 text-base text-tinta-suave">
                Revisa el contenido de cada oficio. Nada se envía hasta que
                presiones «Enviar oficios».
              </p>

              <div className="mt-6 space-y-6">
                {oficios.map((oficio) => (
                  <article
                    key={oficio.id}
                    className="rounded-xl border border-barro-300 p-4"
                  >
                    <h3 className="text-lg font-bold text-barro-900">
                      {oficio.folio}
                    </h3>
                    <p className="mt-1 text-base text-tinta-suave">
                      {oficio.dependenciaNombre} · {oficio.destinatario}
                    </p>
                    <iframe
                      srcDoc={oficio.cuerpo}
                      title={`Vista previa del oficio ${oficio.folio}`}
                      sandbox=""
                      className="mt-4 h-64 w-full rounded-lg border border-barro-300 bg-white"
                    />
                  </article>
                ))}
              </div>

              {errorGuardado && (
                <p
                  role="alert"
                  className="mt-6 flex items-start gap-2 rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
                >
                  <AlertCircle
                    aria-hidden="true"
                    size={20}
                    className="mt-0.5 shrink-0"
                  />
                  {errorGuardado}
                </p>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void enviarOficios()}
                  className="boton-primario"
                  disabled={guardando}
                >
                  {guardando ? (
                    <>
                      <Loader2
                        aria-hidden="true"
                        size={20}
                        className="animate-spin"
                      />
                      Enviando…
                    </>
                  ) : (
                    <>
                      <Send aria-hidden="true" size={20} />
                      Enviar oficios
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFase("seleccion")}
                  className="boton-secundario"
                  disabled={guardando}
                >
                  <ArrowLeft aria-hidden="true" size={19} />
                  Cambiar dependencias
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaso(3);
                    setFase("seleccion");
                  }}
                  className="boton-secundario"
                  disabled={guardando}
                >
                  Editar datos
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
