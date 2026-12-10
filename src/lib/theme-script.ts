export const THEME_KEY = "app-theme";
export const MOTION_KEY = "app-motion";

/** Runs before the first paint so a theme forced in Réglages never flashes the other one. */
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;var m=localStorage.getItem("${MOTION_KEY}");if(m==="reduce"||m==="full")document.documentElement.dataset.motion=m}catch(e){}`;
