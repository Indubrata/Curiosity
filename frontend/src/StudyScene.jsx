import "./StudyScene.css";

export function Wordmark() {
    return <b className="wordmark">
        <svg width="35" height="34" viewBox="0 0 36 34" fill="currentColor" aria-hidden="true">
            <path d="M2 9q8 0 14 6v15Q10 25 2 25zm32 0q-8 0-14 6v15q6-5 14-5Z"/>
            <path fill="#efb452" d="M18 0q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7"/>
        </svg>Curiosity
    </b>;
}

export function Book() {
    return <div className="floating-book">
        <svg viewBox="0 0 500 280">
            <defs>
                <linearGradient id="paper">
                    <stop stopColor="#e8d4ab"/><stop offset=".17" stopColor="#fff3d4"/>
                    <stop offset=".56" stopColor="#fffdf0"/><stop offset=".88" stopColor="#f5e7c7"/>
                    <stop offset="1" stopColor="#c2a57b"/>
                </linearGradient>
                <linearGradient id="binding" x2="0" y2="1">
                    <stop stopColor="#48bab2"/><stop offset="1" stopColor="#116366"/>
                </linearGradient>
                <g id="volume">
                    <path d="M250 231Q147 192 9 206L55 63Q182 51 250 102" fill="#052a32" stroke="#062930" strokeWidth="8" strokeLinejoin="round"/>
                    <path d="M250 225Q150 185 9 200L55 57Q182 45 250 108" fill="url(#binding)" stroke="#70c7b7" strokeWidth="2"/>
                    <path d="M250 213Q152 177 24 191L67 55Q177 33 250 94" fill="#caa774"/>
                    {Array.from({length:8},(_,i)=><path key={i}
                        d={`M250 ${211-i*1.6} Q157 ${171-i*5} ${25+i*4} ${188-i*4} L${68+i*3} ${51-i*4} Q175 24 250 91`}
                        fill="url(#paper)" stroke="#aa8855" strokeWidth=".8"/>)}
                    <path d="M250 199Q192 117 59 150L98 21Q209 8 250 89" fill="url(#paper)" stroke="#fffae5" strokeWidth="2"/>
                    {Array.from({length:9},(_,i)=><path key={i} d={`M${110-i*3} ${44+i*10} q76 -6 ${115+i} 33`} fill="none" stroke="#8b816b" strokeWidth="1.4" opacity=".32"/>)}
                </g>
            </defs>
            <path fill="#063940" stroke="#6ab6ac" strokeWidth="3" d="M221 214q26 44 58 0"/>
            <use href="#volume"/><use href="#volume" transform="translate(500 0) scale(-1 1)"/>
            <path fill="#e99c38" d="M343 172q9-3 27-4l18 85-17-9-11 16Z"/>
            <path fill="#ffcd67" d="M343 172q9-3 27-4l16 77-16-8-10 15Z"/>
        </svg>
    </div>;
}

export default function StudyScene() {
    function tilt(event) {
        if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const scene = event.currentTarget;
        const rect = scene.getBoundingClientRect();
        scene.style.setProperty("--yaw", (event.clientX - rect.left) / rect.width * 20 - 10 + "deg");
        scene.style.setProperty("--pitch", 8 - (event.clientY - rect.top) / rect.height * 16 + "deg");
    }
    return <div className="study-scene" onPointerMove={tilt}
        onPointerLeave={({currentTarget}) => {
            currentTarget.style.removeProperty("--yaw");
            currentTarget.style.removeProperty("--pitch");
        }}>
        <svg aria-hidden="true" className="currents" viewBox="0 0 800 450" preserveAspectRatio="none">
            {Array.from({length:30},(_,i)=><path key={i}
                d={`M-10 ${50+i*10} C240 ${450+i*7} 535 ${-100+i*18} 810 ${192+i*4}`}/>)}
        </svg>
        <div className="cosmos" aria-hidden="true">
            <svg className="sky" viewBox="0 0 600 540">
                <defs>
                    <path id="spark" d="M0-23Q2-2 17 0 2 2 0 23-2 2-17 0-2-2 0-23"/>
                </defs>
                <g fill="none" stroke="#9be1d3" opacity=".36">
                    <circle cx="300" cy="270" r="204" strokeDasharray="2 6"/>
                    <circle cx="300" cy="270" r="177"/>
                    <ellipse cx="300" cy="270" rx="284" ry="106" transform="rotate(-25 300 270)"/>
                </g>
                <g className="orbit"><circle cx="300" cy="66" r="5" fill="#ffca72"/><circle cx="300" cy="474" r="7" fill="#81decd"/></g>
                {[[302,134,1.55],[246,169,.5],[358,95,.58],[83,240,.72],[485,185,.85],[454,403,.55],[166,439,.45]].map(([x,y,s],i)=>
                    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><use href="#spark" className="spark" style={{animationDelay:-i*.7+"s"}} fill={i%2?"#aefff0":"#ffcd73"}/></g>)}
                {Array.from({length:55},(_,i)=><circle key={i} cx={20+i*137%560} cy={20+i*i*31%500} r={.7+i%3*.5} fill="#fff3cc" opacity=".65"/>)}
            </svg>
            <div className="book-angle"><Book/></div>
        </div>
    </div>;
}
