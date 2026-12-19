import {useEffect, useRef, useState} from "react";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {api} from "./api";
import "./AndroidDocument.css";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

// WebView does not reliably provide the browser's built-in PDF viewer.
export default function AndroidDocument({active, title, src}) {
    const [document, setDocument] = useState(null);
    const [page, setPage] = useState(() => Math.max(1, Number(src.match(/#page=(\d+)/)?.[1]) || 1));
    const [error, setError] = useState("");
    const canvas = useRef(null);
    const container = useRef(null);

    useEffect(() => {
        let cancelled = false;
        let task;
        const controller = new AbortController();
        api.get(src.replace(/^\/api/, "").split("#")[0], {responseType: "arraybuffer", signal: controller.signal})
            .then(response => {
                if (cancelled) return null;
                task = pdfjs.getDocument({data: response.data});
                return task.promise;
            })
            .then(pdf => { if (!cancelled && pdf) setDocument(pdf); })
            .catch(() => { if (!cancelled) setError("Could not open this document. Please try again."); });
        return () => { cancelled = true; controller.abort(); if (task) void task.destroy(); };
    }, [src]);

    useEffect(() => {
        if (!active || !document || !canvas.current) return;
        let cancelled = false;
        let render;
        document.getPage(Math.min(page, document.numPages)).then(pdfPage => {
            if (cancelled) return;
            const base = pdfPage.getViewport({scale: 1});
            const width = Math.max(240, container.current.clientWidth - 24);
            const viewport = pdfPage.getViewport({scale: width / base.width});
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            const element = canvas.current;
            element.width = Math.floor(viewport.width * ratio);
            element.height = Math.floor(viewport.height * ratio);
            element.style.width = `${viewport.width}px`;
            element.style.height = `${viewport.height}px`;
            render = pdfPage.render({canvasContext: element.getContext("2d"), viewport, transform: [ratio, 0, 0, ratio, 0, 0]});
            return render.promise;
        }).catch(reason => { if (!cancelled && reason?.name !== "RenderingCancelledException") setError("Could not render this page."); });
        return () => { cancelled = true; render?.cancel(); };
    }, [active, document, page]);

    return <section className="android-document" hidden={!active} aria-label={title} ref={container}>
        {error ? <p role="alert">{error}</p> : !document ? <p role="status">Loading document…</p> : <>
            <div className="android-document-controls">
                <button disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
                <span>Page {Math.min(page, document.numPages)} of {document.numPages}</span>
                <button disabled={page >= document.numPages} onClick={() => setPage(value => value + 1)}>Next</button>
            </div>
            <div className="android-document-scroll"><canvas ref={canvas} aria-label={`${title}, page ${page}`}/></div>
        </>}
    </section>;
}
