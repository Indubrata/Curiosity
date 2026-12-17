import {useState} from "react";
export function Plan({plan, save, choose,file,read,busy}) {
    if (!file) return <div className="plan-label">Course plan</div>;
    const topics = file.lecturePlan ? plan : [];
    const done = topics.filter(t=>t.done).length;
    return <details className="study">
        <summary>Course plan{topics.length > 0 && " · "+Math.round(done*100/topics.length)+"%"}</summary>
        <button onClick={read}>{file.filename}</button>
        <p>{topics.length ? done+" of "+topics.length+" lectures completed" : "Use + to upload a plan with a numbered lecture table."}</p>
        {topics.map(t=><div className="lecture-row" key={t.name}>
            <input aria-label={"Complete "+t.name} type="checkbox" checked={t.done} onChange={()=>save(topics.map(x=>x===t?{...x,done:!x.done}:x))}/>
            <button type="button" disabled={busy} title="Explain in chat" onClick={()=>choose(t.name)}>{t.name}</button>
        </div>)}
    </details>
}

export function Activity({message:m,open,rate,cards,now}) {
    const [finished,setFinished]=useState(false);
    const exam=m.mode==="Mock exam";
    return <section className="study">
        {exam && <h3>30 minutes · 20 marks</h3>}
        {m.items.map((item,i)=>{
            const {front,back,relation,cite}=item;
            const source=m.sources.find(s=>s.id===cite);
            const link=<button title={source.filename+" · "+source.page} onClick={()=>open(source)}>{m.lecture ? `[${cite} · p. ${source.page}]` : `[${cite}]`}</button>;
            const card=m.mode==="Flashcards";
            const saved=cards.find(c=>c.id===item.id);
            const answer=<div>{back} {link}</div>;
            if(m.mode==="Concept map") return <div key={i} className="edge"><b>{front}</b><span>{relation ? "→ "+relation+" →" : "→"}</span><b>{back}</b>{link}</div>;
            return <article key={i}>
                <strong>{front}</strong>
                {(exam || m.mode==="Quiz") && <textarea aria-label={"Response "+(i+1)} placeholder="Your answer" />}
                {exam ? finished && answer : card || ["Quiz","Socratic"].includes(m.mode) ?
                    <details><summary>{card?"Flip card":m.mode==="Socratic"?"Show hint":"Check answer"}</summary>
                        {answer}
                        {card && (saved?.due>now? <p>Next review {new Date(saved.due).toLocaleString()}</p> :
                            ["Again","Hard","Good","Easy"].map((label,n)=><button key={label} onClick={()=>rate(item,source,n)}>{label}</button>))}
                    </details> : answer}
            </article>
        })}
        {exam && <button onClick={()=>setFinished(!finished)}>{finished?"Hide marking guide":"Finish and review"}</button>}
    </section>
}
