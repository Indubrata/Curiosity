import {lazy, Suspense, useState} from "react";
import {Capacitor} from "@capacitor/core";
import "./Skeleton.css";

const AndroidDocument = lazy(() => import("./AndroidDocument.jsx"));

export function Skeleton({label, widths = ["100%", "88%", "62%"], className = ""}) {
    return <div className={"skeleton " + className} role="status" aria-label={label}>
        {widths.map((width, i) => <span aria-hidden="true" key={i} style={{width}}/>)}
    </div>;
}

export function AccountSkeleton({register, profile}) {
    const fields = profile ? 1 : register ? 4 : 2;
    return <div className="auth-card" role="status" aria-label={profile ? "Saving your name" : register ? "Creating account" : "Loading account"}>
        {!profile && <p>Connecting to the study service. Starting it can take a minute.</p>}
        {!profile && <div className="auth-heading"><span>Curiosity</span><i className="placeholder avatar"/></div>}
        <div className="placeholder heading"/>
        {!profile && <div className="placeholder description"/>}
        {Array.from({length:fields}, (_,i) => <div key={i} className="field-placeholder">
            <div className="placeholder caption"/><div className="placeholder control"/>
        </div>)}
        <div className="placeholder control primary"/>
        <div className="placeholder control"/>
    </div>;
}

export function DeskSkeleton() {
    return <div className="dashboard" role="status" aria-label="Loading study desk">
        <header><b>Curiosity</b><div className="placeholder account"/></header>
        <section className="greeting desk-placeholder">
            <div><div className="placeholder heading"/><div className="placeholder description"/></div>
            <div className="placeholder illustration"/>
        </section>
        <div className="desk-heading"><div className="placeholder subtitle"/><div className="placeholder account"/></div>
        <div className="desk-actions">
            {[1,2,3,4].map(i => <div className="action-placeholder" key={i}><div className="placeholder caption"/><div className="placeholder description"/></div>)}
        </div>
        <div className="desk-lists">
            {[1,2].map(i => <section key={i}>
                <div className="placeholder subtitle"/>
                {["48%","65%","53%"].map(width => <div key={width} className="row-placeholder">
                    <div className="placeholder" style={{width}}/><div className="placeholder description"/>
                </div>)}
            </section>)}
        </div>
    </div>;
}

export function DocumentFrame({active, title, src}) {
    const [loaded, setLoaded] = useState(false);
    if (Capacitor.isNativePlatform()) return <Suspense fallback={<p role="status">Loading document…</p>}><AndroidDocument key={src} active={active} title={title} src={src}/></Suspense>;
    return <>
        {active && !loaded && <Skeleton className="paper" label={"Loading " + title}
            widths={["56%", "92%", "100%", "95%", "72%", "100%", "89%", "97%", "50%"]}/>}
        <iframe hidden={!active || !loaded} title={title} src={src} onLoad={()=>setLoaded(true)}/>
    </>;
}
