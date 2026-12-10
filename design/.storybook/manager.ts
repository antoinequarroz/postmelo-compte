import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: '<span style="display:inline-flex;align-items:center;gap:10px;font-weight:500"><img src="/_compte/brand/postmelo/icon-light-128.png" width="28" height="28" alt="" />PostMelo · Design system</span>',
    brandUrl: "https://postmelo.ch",
    brandTarget: "_blank",
    colorPrimary: "#12805c",
    colorSecondary: "#12805c",
    appBg: "#efede8",
    appContentBg: "#fbfaf8",
    appBorderColor: "rgba(23, 22, 20, 0.09)",
    appBorderRadius: 8,
    fontBase: '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
    fontCode: '"Geist Mono Variable", ui-monospace, monospace',
    textColor: "#181715",
    textMutedColor: "#57544e",
    barBg: "#fbfaf8",
    barSelectedColor: "#12805c",
    inputBorderRadius: 8,
  }),
  sidebar: { showRoots: true },
});
