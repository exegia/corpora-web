var e=`corpora-theme`,t=`(function () {
  try {
    var stored = localStorage.getItem("${e}")
    var dark =
      stored === "dark" ||
      (stored !== "light" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    document.documentElement.classList.toggle("dark", dark)
  } catch (e) {}
})()`;function n(){if(typeof localStorage>`u`)return`system`;let t=localStorage.getItem(e);return t===`light`||t===`dark`?t:`system`}function r(e){return e===`system`?typeof window>`u`||!window.matchMedia?`light`:window.matchMedia(`(prefers-color-scheme: dark)`).matches?`dark`:`light`:e}function i(e){document.documentElement.classList.toggle(`dark`,e===`dark`)}function a(t){t===`system`?localStorage.removeItem(e):localStorage.setItem(e,t),i(r(t))}export{a,r as i,i as n,n as r,t};