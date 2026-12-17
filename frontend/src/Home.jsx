import StudyScene, {Wordmark} from "./StudyScene";
import Icon from "./Icon";
import UploadErrors from "./UploadErrors";
import ChatRow from "./ChatRow";
import {useRef, useState} from "react";
import "./Home.css";

export default function Home({folders,label,documents,owner,sessions,plans,planFiles,cards,now,enter,launch,deleteChat,accountControls,addSubject,current,loading,upload,error,uploadErrors,dismissUploadErrors}) {
    const [subject,select] = useState(current);
    const picker = useRef(null);
    const count = name => documents.filter(doc=>owner(doc)===name).length;
    const due = name => cards.filter(card=>card.folder===name && card.due<=now).length;
    const latest = name => sessions.find(chat=>chat.folder===name);
    const ready = count(subject)>0;
    return <main className="dashboard">
        <header><Wordmark/>{accountControls}</header>
        <section className={"greeting"+(!folders.length?" first-subject":"")}>
            <div>
                
                <h1>{folders.length ? "Study desk" : "Create your first subject"}</h1>
                <p>{!folders.length ? "Give your course a home for readings, lecture slides and study chats." : loading ? <span className="placeholder description" role="status" aria-label="Loading library"/> : documents.length ?
                    `${documents.length} sources · ${sessions.length} chats · ${folders.length} subjects` :
                    "Upload your first source to ask questions and practise from your notes."}</p>
                {!folders.length && <button className="add-subject" onClick={addSubject}>Add subject</button>}
            </div>
            <StudyScene/>
        </section>
        <UploadErrors failures={uploadErrors} dismiss={dismissUploadErrors}/>
        {error && <p className="error-message" role="alert">{error}</p>}
        {folders.length > 0 && <><div className="desk-heading"><h2>Quick actions</h2>
            <select aria-label="Subject for quick actions" value={subject} onChange={e=>select(e.target.value)}>
                {folders.map(name=><option key={name} value={name}>{label(name)}</option>)}
            </select>
        </div>
        <input hidden ref={picker} type="file" multiple accept=".pdf,.docx,.pptx" onChange={e=>{
            if(e.target.files.length) upload([...e.target.files],subject);
            e.target.value="";
        }}/>
        <section className="desk-actions">
            <button disabled={loading} onClick={()=>picker.current.click()}><Icon name="upload"/>Upload material<span>PDF, Word or PowerPoint</span></button>
            <button onClick={()=>enter(subject,latest(subject))}><Icon name="chat"/>{latest(subject)?"Continue studying":"Ask a question"}<span>{latest(subject)?"Resume your latest chat":"Open the tutor"}</span></button>
            <button disabled={loading || !ready} onClick={()=>launch("Quiz",subject)}><Icon name="quiz"/>Practice{loading ? <span className="placeholder description"/> : <span>{ready?"Start a topic quiz":"Add a source to start"}</span>}</button>
            <button disabled={!due(subject)} onClick={()=>launch("review",subject)}><Icon name="cards"/>Review flashcards<span>{due(subject)} due for review</span></button>
        </section>
        <div className="desk-lists">
            <section><h2>My subjects</h2>
                {folders.map(name=>{
                    const topics = planFiles[name]?.lecturePlan && Object.hasOwn(plans,name)?plans[name]:[];
                    return <button key={name} onClick={()=>enter(name,latest(name))}>{label(name)}
                        <span>{loading ? <span className="placeholder description" role="status" aria-label="Loading subject details"/> : <>{count(name)} sources · {topics.length ? Math.round(100*topics.filter(t=>t.done).length/topics.length)+"% complete":"No course plan"} · {due(name)} due</>}</span>
                    </button>
                })}
            </section>
            <section><h2>Recent chats</h2>
                {!sessions.length && <p>Your conversations will appear here.</p>}
                {sessions.slice(0,5).map(chat=><ChatRow key={chat.id} chat={chat} open={()=>enter(chat.folder,chat)} remove={deleteChat}><span>{label(chat.folder)} · {chat.messages.length} messages</span></ChatRow>)}
            </section>
        </div>
        </>}
    </main>
}
