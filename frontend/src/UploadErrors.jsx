import "./UploadErrors.css";

export default function UploadErrors({failures, dismiss}) {
    if (!failures.length) return null;
    return <section className="upload-errors" aria-labelledby="upload-errors-title" role="alert">
        <div className="upload-errors-heading">
            <h2 id="upload-errors-title">Files that could not be uploaded ({failures.length})</h2>
            <button type="button" onClick={dismiss} aria-label="Dismiss upload errors">×</button>
        </div>
        <div className="upload-errors-scroll" role="region" aria-label="Upload errors" tabIndex={0}>
            <table>
                <thead><tr><th scope="col">File</th><th scope="col">Error code</th><th scope="col">Error</th></tr></thead>
                <tbody>{failures.map((failure, index) => <tr key={index}>
                    <td>{failure.file}</td><td><code>{failure.code}</code></td><td>{failure.message}</td>
                </tr>)}</tbody>
            </table>
        </div>
    </section>;
}
