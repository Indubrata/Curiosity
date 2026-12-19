import StudyScene, {Wordmark} from "./StudyScene";
import {AccountSkeleton, DeskSkeleton} from "./Skeleton";
import Icon from "./Icon";
import {useEffect, useState} from "react";
import {distinctTitle} from "./chatTitle";
import App from "./App";
import {api} from "./api";
import {SavedContext, flushSaves} from "./useSaved";
import "./Auth.css";

function authError(err) {
    if (!err.response) return "Cannot reach the server. Check your connection and try again.";
    const {status, data} = err.response;
    const detail = data?.detail;
    if (detail === "REGISTRATION_NOT_FOUND") return "No account is registered with this learner email. Create an account first.";
    if (detail === "INCORRECT_PASSWORD") return "Incorrect password. Try again or use Forgot password.";
    if (status === 409) return "This learner email is already registered. Log in or use Forgot password.";
    if (status === 422) {
        const field = detail?.[0]?.loc?.at(-1);
        return ({
            user_id: "Enter a valid learner email address.",
            name: "Enter your name.",
            otp: "Enter the six-digit verification code.",
            password: "Enter a password between 10 and 128 characters.",
            confirm_password: "Confirm your password."
        })[field] || "Check the information you entered and try again.";
    }
    if (err.config?.url === "/auth/otp" && status === 503) {
        return detail === "Email delivery is not configured."
            ? "Email delivery is not configured. Contact support to enable verification."
            : "We couldn't send the verification code. Please try again later.";
    }
    if (status >= 500) return "The server couldn't complete your request. Please try again later.";
    if (status === 401) return "Your session has expired. Please log in again.";
    if ([400, 429].includes(status) && typeof detail === "string") return detail;
    return "We couldn't complete your request. Please try again.";
}

function PasswordField({register, reset}) {
    const [visible, setVisible] = useState(false);
    return <div className="password-field">
        <label htmlFor="password">{reset ? "New password" : "Password"}</label>
        <div className="input-wrap">
            <Icon name="lock"/>
            <input id="password" name="password" placeholder="Enter your password" type={visible ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 10 : undefined} maxLength={128}/>
            <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={()=>setVisible(!visible)}>
                <Icon name={visible ? "hidden" : "eye"}/>
            </button>
        </div>
    </div>;
}

export default function Auth() {
    const [theme, setTheme] = useState(() => localStorage.getItem("appearance") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem("appearance", theme);
    }, [theme]);
    const themeLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    const themeSwitch = <button type="button" className="theme-switch" aria-label={themeLabel} title={themeLabel} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}><Icon name={theme === "dark" ? "sun" : "moon"}/></button>;
    const [account, setAccount] = useState(null);
    const [loading, setLoading] = useState("account");
    const [register, setRegister] = useState(false);
    const [busy, setBusy] = useState(false);
    const [reset, setReset] = useState(false);
    const [codeSent, setCodeSent] = useState(false);
    const [email, setEmail] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    async function load() {
        const {data: user} = await api.get("/auth/me");
        if (user.name) setLoading("desk");
        api.defaults.headers.common["X-User-ID"] = user.user_id;
        const {data: saved} = await api.get("/workspace", {timeout: 20000});
        // Earlier versions left the default subject implicit, even for populated accounts.
        if (!saved.subjects && (saved.sessions?.length || Object.keys(saved.planFiles || {}).length ||
            Object.keys(saved.plans || {}).length || saved.reviews?.length || (await api.get("/documents", {timeout: 20000})).data.documents.length)) {
            saved.subjects = ["General"];
        }
        if (saved.sessions?.some(chat => !chat.title)) {
            const used = new Set(saved.sessions.filter(chat => chat.title).map(chat => chat.title.toLowerCase()));
            for (const chat of [...saved.sessions].reverse()) {
                if (chat.title) continue;
                chat.title = distinctTitle(chat, used);
                used.add(chat.title.toLowerCase());
            }
        }
        setAccount({...user, saved});
    }
    useEffect(() => {
        // Loading the account synchronizes with the server, not derived render state.
        // oxlint-disable-next-line react/set-state-in-effect
        load().catch(err => {
            if(err.response?.status !== 401) setError(authError(err));
        }).finally(() => setLoading(false));
        const expired = () => {setAccount(null); setError("");};
        window.addEventListener("session-ended", expired);
        // Recheck on tab focus so a logout in another tab clears private content.
        const focus = () => api.get("/auth/me").catch(() => {});
        window.addEventListener("focus", focus);
        return () => {window.removeEventListener("session-ended", expired); window.removeEventListener("focus", focus);};
    }, []);
    async function requestCode() {
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await api.post("/auth/otp", {user_id:email, purpose:register ? "register" : "reset"});
            setCodeSent(true);
            setNotice("Check your learner email for a six-digit code. It expires in 10 minutes.");
        } catch (err) {
            setError(authError(err));
        } finally {setBusy(false);}
    }
    async function submit(event) {
        event.preventDefault();
        setError("");
        setNotice("");
        const form = new FormData(event.currentTarget);
        if (register && !form.get("name").trim()) return setError("Enter your name.");
        if ((register || (reset && codeSent)) && form.get("password") !== form.get("confirm_password")) {
            return setError("Passwords do not match.");
        }
        delete api.defaults.headers.common["X-User-ID"];
        if ((register || reset) && !codeSent) return requestCode();
        setBusy(true);
        try {
            await api.post(reset ? "/auth/reset-password" : register ? "/auth/register" : "/auth/login", Object.fromEntries(form));
            if (reset) {setReset(false); setCodeSent(false); setNotice("Password updated. Please log in.");}
            else {
                setRegister(false);
                setCodeSent(false);
                await load();
            }
        } catch(err) {
            setError(authError(err));
        } finally {setLoading(false); setBusy(false);}
    }
    async function logout() {
        setBusy(true);
        try {await flushSaves(); await api.post("/auth/logout"); setAccount(null); setRegister(false); setError(""); delete api.defaults.headers.common["X-User-ID"];}
        catch {setError("Logout failed. Please try again.");}
        finally {setBusy(false);}
    }
    if(loading === "desk" && !busy) return <main><DeskSkeleton/></main>;
    const nameField = <label>Your name<input name="name" autoComplete="name" required maxLength={80} aria-describedby="name-help"/><small id="name-help">This name will appear on your workspace page.</small></label>;
    if(account && !account.name) return <main className="auth-screen">
        {busy && <AccountSkeleton profile/>}
        <form className="auth-card" hidden={busy} onSubmit={async event => {
        event.preventDefault();
        const name = new FormData(event.currentTarget).get("name");
        setBusy(true);
        try {
            const {data} = await api.put("/auth/profile", {name});
            setAccount(previous => ({...previous, name:data.name}));
            setError("");
        } catch {setError("Could not save your name. Please try again.");}
        finally {setBusy(false);}
    }}><h1>What’s your name?</h1>{nameField}{error && <p role="alert">{error}</p>}<button disabled={busy}>Continue</button><button type="button" onClick={logout}>Log out</button></form></main>;
    if(account) return <SavedContext.Provider key={account.user_id} value={account.saved}>
        <App accountControls={<div className="account-bar">{themeSwitch}<span title={account.name}>{account.name}</span>{error && <span role="alert">{error}</span>}<button className="icon-action" aria-label="Log out" title="Log out" disabled={busy} onClick={logout}><Icon name="logout"/></button></div>} />
    </SavedContext.Provider>;
    return <main className="auth-screen sign-in">
        <div className="auth-art"><Wordmark/><StudyScene/></div>
        <section className="auth-panel">
        {themeSwitch}
        {(busy || loading === "account") && <AccountSkeleton register={register}/>}
        <form className="auth-card" hidden={busy || loading === "account"} onInput={()=>setError("")} onSubmit={submit}>
        <div key={String(register)} className="form-intro">
            <h1>{reset ? "Reset your password" : register ? "Create your account" : "Welcome back"}</h1>
            <p>{reset ? "Verify your email to choose a new password." : register ? "Set up your private study space." : "Log in to continue to your study desk."}</p>
        </div>
        {register && nameField}
        <label>Learner email<span className="input-wrap"><Icon name="user"/><input name="user_id" type="email" placeholder="Enter your learner email" autoComplete="email" required maxLength={254} value={email} onChange={e=>{setEmail(e.target.value); setCodeSent(false); setNotice("");}} /></span></label>
        {(!reset || codeSent) && <PasswordField key={"password-"+register+reset} register={register || reset} reset={reset}/>}
        {(register || (reset && codeSent)) && <label>Confirm password<input name="confirm_password" type="password" autoComplete="new-password" required minLength={10} maxLength={128}/></label>}
        {(register || (reset && codeSent)) && <small>Use at least 10 characters for your password.</small>}
        {codeSent && <label>Verification code<input name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="Enter the six-digit verification code" maxLength={6} required /></label>}
        {codeSent && <div className="auth-alternate"><button type="button" disabled={busy} onClick={requestCode}>Resend code</button></div>}
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{(register || reset) && !codeSent ? "Send verification code" : reset ? "Update password" : register ? "Create account" : "Log in"}<Icon name="arrow"/></button>
        {!register && !reset && <div className="auth-alternate"><button type="button" onClick={()=>{setReset(true); setError(""); setNotice("");}}>Forgot password?</button></div>}
        <div className="auth-alternate">{register || reset ? "Already have an account?" : "New here?"} <button type="button" disabled={busy} onClick={() => {setRegister(!(register || reset)); setReset(false); setCodeSent(false); setError(""); setNotice("");}}>{register || reset ? "Log in" : "Create an account"}</button></div>
    </form>
    </section></main>;
}
