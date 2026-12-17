const paths = {
    plus: "M5 12h14M12 5v14",
    left: "M3 4h18v16H3zM9 4v16",
    right: "M3 4h18v16H3zM15 4v16",
    folder: "M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
    book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14",
    file: "M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4",
    more: "M4 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
    down: "m6 9 6 6 6-6",
    depth: "m3 7 9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4",
    spark: "M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
    eye: "M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    hidden: "m3 3 18 18M9 5q7-2 13 7l-3 4M5 8l-3 4q6 9 14 6",
    upload: "M12 15V3m-5 5 5-5 5 5M4 14v6h16v-6",
    chat: "M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5",
    quiz: "M5 4h14v17H5ZM9 2h6v4H9Zm0 11 2 2 4-5",
    cards: "M6 7h15v13H6zM3 16V4h14",
    edit: "m15 5 4 4M4 20l4-1L21 6a2.83 2.83 0 0 0-4-4L4 15l-1 6Z",
    copy: "M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2ZM4 16H3a1 1 0 0 1-1-1V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1",
    moon: "M20.5 14A8.7 8.7 0 0 1 10 3.5 8.7 8.7 0 1 0 20.5 14Z",
    sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
    logout: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
    home: "m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9",
    bin: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"
};
export default function Icon({name}) {
    return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
