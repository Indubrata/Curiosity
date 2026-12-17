import Icon from "./Icon";
const descriptions={
    Tutor:"Get a direct explanation with supporting passages.",
    Quiz:"Answer practice questions and reveal the reasoning.",
    Flashcards:"Flip recall cards and rate how well you remembered.",
    "Mock exam":"Try a 30-minute exam with a marking guide.",
    "Revision sheet":"Summarize essentials and common mistakes.",
    "Concept map":"See how key concepts connect.",
    Socratic:"Work toward an answer with guiding questions and hints."
};

export function Modes({mode,choose,disabled}){
    return <div className="modes">
        <button type="button" disabled={disabled} popoverTarget="modeList" aria-label={"Study mode "+mode}><Icon name="spark"/>{mode}<Icon name="down"/></button>
        <div popover="auto" id="modeList">
            {Object.entries(descriptions).map(([name,description])=>
                <button key={name} aria-pressed={mode===name} type="button" onClick={e=>{
                    e.currentTarget.parentElement.hidePopover();
                    choose(name);
                }}>{name}<small>{description}</small></button>)}
        </div>
    </div>;
}
